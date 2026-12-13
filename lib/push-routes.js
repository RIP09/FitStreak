import { timingSafeEqual } from 'node:crypto';
import webpush from 'web-push';
import { idFor, makeStore, removal, subscription, WINDOW } from './push-store.js';

const format = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const payload = JSON.stringify({ title: 'FitStreak reminder', body: 'Take a moment to move or log what you did today.', tag: 'fitstreak-daily-reminder', url: '/' });

export function json(res, status, body) {
  res.setHeader('cache-control', 'no-store');
  return res.status(status).json(body);
}
function configured(env) {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT && env.CRON_SECRET);
}
function originAllowed(req) {
  try {
    const origin = new URL(req.headers.origin);
    return origin.protocol === 'https:' && origin.host === req.headers.host && req.headers['sec-fetch-site'] !== 'cross-site';
  } catch { return false; }
}
function same(a, b) {
  if (typeof a !== 'string') return false;
  const aa = Buffer.from(a), bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export function configCheck(req, res, env = process.env, sends = true) {
  if (env.VERCEL_ENV === 'preview' || env.VERCEL_ENV === 'development') {
    json(res, 503, { error: 'reminders_production_only' }); return false;
  }
  if (sends && !configured(env)) { json(res, 503, { error: 'push_not_configured' }); return false; }
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    json(res, 503, { error: 'reminder_storage_unavailable' }); return false;
  }
  return true;
}
export function registration({ env = process.env, getStore = makeStore } = {}) {
  return async (req, res) => {
    if (!['POST', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'POST, DELETE'); return json(res, 405, { error: 'method_not_allowed' });
    }
    if (!originAllowed(req)) return json(res, 403, { error: 'origin_not_allowed' });
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'json_required' });
    if (Number(req.headers['content-length']) > 4096) return json(res, 413, { error: 'body_too_large' });
    let body = req.body;
    if (typeof body === 'string') {
      if (Buffer.byteLength(body) > 4096) return json(res, 413, { error: 'body_too_large' });
      try { body = JSON.parse(body); } catch { return json(res, 400, { error: 'invalid_json' }); }
    }
    const adding = req.method === 'POST';
    if (!configCheck(req, res, env, adding)) return;
    const value = adding ? subscription(body) : removal(body);
    if (!value) return json(res, 400, { error: 'invalid_or_unsupported_subscription' });
    try {
      const db = getStore();
      if (adding) {
        const result = await db.register(value);
        if (result === -1) return json(res, 403, { error: 'subscription_mismatch' });
        if (result !== 1) return json(res, 429, { error: 'reminder_capacity_reached' });
        return json(res, 200, { enabled: true, window: WINDOW });
      }
      if (!await db.remove(value.endpoint, value.auth)) return json(res, 403, { error: 'subscription_mismatch' });
      return json(res, 200, { enabled: false });
    } catch { return json(res, 503, { error: 'reminder_storage_unavailable' }); }
  };
}
export function scheduled({ env = process.env, getStore = makeStore, now = () => new Date(), send = webpush.sendNotification } = {}) {
  return async (req, res) => {
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return json(res, 405, { error: 'method_not_allowed' }); }
    if (!env.CRON_SECRET) return json(res, 503, { error: 'schedule_not_configured' });
    if (!same(req.headers.authorization, 'Bearer ' + env.CRON_SECRET)) return json(res, 401, { error: 'unauthorized' });
    if (!configCheck(req, res, env)) return;
    const time = () => Object.fromEntries(format.formatToParts(now()).map(p => [p.type, p.value]));
    const { year, month, day, hour } = time();
    if (hour !== '20') return json(res, 200, { skipped: 'outside_evening_window' });
    let sent = 0, expired = 0, failed = 0;
    try {
      const db = getStore();
      const records = (await db.list()).filter(record => record.window === WINDOW && record.id === idFor(record.subscription?.endpoint || ''));
      if (!await db.claim(`${year}-${month}-${day}`)) return json(res, 200, { skipped: 'already_started' });
      for (let offset = 0; offset < records.length; offset += 20) {
        const ids = records.slice(offset, offset + 20).map(record => record.id);
        const current = await db.current(ids);
        const parts = time();
        if (parts.hour !== '20' || parts.day !== day) break;
        const ttl = Math.max(0, Math.min(900, 3599 - Number(parts.minute) * 60 - Number(parts.second)));
        await Promise.all(current.map(async (record, index) => {
          const sub = record?.window === WINDOW && subscription(record.subscription);
          if (!sub || ids[index] !== idFor(sub.endpoint)) return;
          try {
            await send(sub, payload, { TTL: ttl, timeout: 3500, vapidDetails: { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY } });
            sent++;
          } catch (err) {
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              await db.remove(sub.endpoint, sub.keys.auth); expired++;
            } else failed++;
          }
        }));
      }
      return json(res, 200, { sent, expired, failed });
    } catch { return json(res, 503, { error: 'reminder_storage_unavailable', sent, expired, failed }); }
  };
}
