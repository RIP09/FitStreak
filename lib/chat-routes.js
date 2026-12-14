import { scryptSync, timingSafeEqual } from 'node:crypto';
import { CLAIM } from './chat-claim.js';
import { pushConfigured, sendChatPush } from './chat-push.js';
import { clean, hash, label, makeStore, MAX_TEXT, newThreadId, newToken, ONLINE_MS, PREFIX, preview, REACTIONS, SESSION_TTL, threadId, token } from './chat-store.js';
import { subscription } from './push-store.js';

/* Request handlers for the owner chat. Both sides are plain JSON over POST:
   a token never travels in a URL, so it stays out of logs and referrers. */

const USER_LIMIT = { minute: 10, day: 150 };
const OWNER_LIMIT = { minute: 40, day: 2000 };
const BODY_LIMIT = 8192;
const LOGIN_PER_HOUR = 20;

export function json(res, status, body) {
  res.setHeader('cache-control', 'no-store');
  return res.status(status).json(body);
}

function originAllowed(req) {
  try {
    const origin = new URL(req.headers.origin);
    /* https everywhere in production. A plain-http loopback origin is accepted
       so the browser tests can drive the real handlers from a local server. */
    const loopback = origin.protocol === 'http:' && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin.host);
    return (origin.protocol === 'https:' || loopback)
      && origin.host === req.headers.host
      && req.headers['sec-fetch-site'] !== 'cross-site';
  } catch { return false; }
}
function sameText(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
function storageReady(env) {
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}
function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || String(req.socket?.remoteAddress || 'unknown');
}
function bearer(req) {
  const value = String(req.headers.authorization || '');
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
}
function stamp(now) {
  return now().toISOString();
}
function passphraseHash(passphrase, salt) {
  return scryptSync(passphrase, salt, 32).toString('base64url');
}

async function readBody(req, res) {
  if (Number(req.headers['content-length']) > BODY_LIMIT) {
    json(res, 413, { error: 'body_too_large' });
    return null;
  }
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > BODY_LIMIT) {
      json(res, 413, { error: 'body_too_large' });
      return null;
    }
    try { body = JSON.parse(body); } catch { json(res, 400, { error: 'invalid_json' }); return null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    json(res, 400, { error: 'invalid_body' });
    return null;
  }
  return body;
}

function openGate(req, res, env) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    json(res, 405, { error: 'method_not_allowed' });
    return false;
  }
  if (!originAllowed(req)) { json(res, 403, { error: 'origin_not_allowed' }); return false; }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) { json(res, 415, { error: 'json_required' }); return false; }
  if (!storageReady(env)) { json(res, 503, { error: 'chat_unavailable' }); return false; }
  return true;
}

/* A stamp counts as online while it is younger than the online window. A clock
   that disagrees by more than that is treated as offline rather than as a
   person who has been active for a week. */
function onlineSince(iso, nowMs) {
  const at = Date.parse(iso);
  return Number.isFinite(at) && nowMs - at < ONLINE_MS && at - nowMs < ONLINE_MS;
}
function ownerOnline(at, nowMs) {
  return Boolean(at) && nowMs - at < ONLINE_MS && at - nowMs < ONLINE_MS;
}

function threadView(meta, id, nowMs) {
  return {
    id,
    display: label(id),
    at: meta.at || '',
    last: meta.last || '',
    from: meta.from || '',
    count: meta.n || 0,
    rev: meta.rev || 0,
    online: onlineSince(meta.su, nowMs)
  };
}

const REACTION_SET = new Set(REACTIONS);
const PATCH_LIMIT = 40;   // edits, deletes and reactions per thread per minute

function patchFailure(code) {
  if (code === -1) return { status: 404, body: { error: 'thread_not_found' } };
  if (code === -2) return { status: 403, body: { error: 'thread_mismatch' } };
  if (code === -3) return { status: 429, body: { error: 'too_many_changes' } };
  if (code === -4) return { status: 409, body: { error: 'message_deleted' } };
  if (code === -5) return { status: 403, body: { error: 'not_your_message' } };
  if (code === -6) return { status: 404, body: { error: 'message_not_found' } };
  return { status: 400, body: { error: 'unknown_action' } };
}

/* One path for edit, delete and react on both sides. The actor decides what the
   store allows: an author may edit or delete their own message, and the owner
   may delete any message in any thread. */
async function applyPatch(db, id, meta, input, actor, at) {
  const seq = Number(input.seq);
  if (!Number.isInteger(seq) || seq < 1) return { status: 400, body: { error: 'invalid_message' } };
  let op = '';
  let text = '';
  let emoji = '';
  if (input.action === 'edit') {
    op = 'edit';
    text = clean(input.text);
    if (!text) return { status: 400, body: { error: 'empty_message' } };
    if (text.length > MAX_TEXT) return { status: 413, body: { error: 'message_too_long', limit: MAX_TEXT } };
  } else if (input.action === 'remove') {
    op = 'delete';
  } else if (input.action === 'react') {
    op = 'react';
    emoji = typeof input.emoji === 'string' && REACTION_SET.has(input.emoji) ? input.emoji : '';
    if (!emoji) return { status: 400, body: { error: 'invalid_reaction', allowed: REACTIONS } };
  } else {
    return { status: 400, body: { error: 'unknown_action' } };
  }
  const result = await db.patch(id, meta.tok, op, seq, actor, at, text, emoji, PATCH_LIMIT);
  /* The Upstash client hands a JSON reply back already decoded; a bare number is
     one of the failure codes the script returns. */
  let message = null;
  if (result && typeof result === 'object') message = result;
  else if (typeof result === 'string') {
    try { message = JSON.parse(result); } catch { message = null; }
  }
  if (!message || typeof message.seq !== 'number') return patchFailure(typeof result === 'number' ? result : -6);
  return { status: 200, body: { message, rev: message.u } };
}

/* What a poll sends back: messages newer than `after`, plus any older message
   that changed since the caller's last revision. Nothing is read when neither
   has moved, which keeps an idle page at one Redis command per poll. */
function pollView(list, after, rev) {
  return {
    messages: list.filter(message => message.seq > after),
    updates: list.filter(message => message.seq <= after && (message.u || 0) > rev)
  };
}

export function user({ env = process.env, getStore = makeStore, push = sendChatPush, now = () => new Date() } = {}) {
  return async (req, res) => {
    if (!openGate(req, res, env)) return;
    const input = await readBody(req, res);
    if (!input) return;
    try {
      const db = getStore();
      if (input.action === 'start') {
        const guard = PREFIX + 'rl:start:' + hash(clientIp(req)).slice(0, 16);
        const id = newThreadId();
        const secret = newToken();
        const at = stamp(now);
        const meta = { tok: hash(secret), created: at, at, n: 0, last: '', from: '', uo: 0, ur: 0 };
        const result = await db.create(id, meta, guard, 8);
        if (result === -1) return json(res, 429, { error: 'too_many_threads_from_this_network' });
        if (result !== 1) return json(res, 503, { error: 'chat_full' });
        return json(res, 200, { threadId: id, token: secret, display: label(id), at });
      }

      const id = threadId(input.threadId);
      const secret = token(input.token);
      if (!id || !secret) return json(res, 400, { error: 'invalid_thread' });
      const meta = await db.meta(id);
      if (!meta) return json(res, 404, { error: 'thread_not_found' });
      if (!sameText(meta.tok, hash(secret))) return json(res, 403, { error: 'thread_mismatch' });

      /* Every authenticated visitor request is activity, so the owner's thread
         list can show a green dot while this page is open. */
      const nowDate = now();
      const nowMs = nowDate.getTime();
      const at = nowDate.toISOString();
      try { await db.touchUserSeen(id, meta.tok, nowMs, at); } catch {}

      if (input.action === 'poll') {
        const after = Number.isInteger(input.after) && input.after > 0 ? input.after : 0;
        const rev = Number.isInteger(input.rev) && input.rev > 0 ? input.rev : 0;
        const current = meta.rev || 0;
        let view = { messages: [], updates: [] };
        if ((meta.n || 0) > after || current !== rev) view = pollView(await db.messages(id), after, rev);
        if (meta.ur) {
          meta.ur = 0;
          await db.save(id, meta);
        }
        let owner = 0;
        try { owner = await db.ownerSeenAt(); } catch {}
        return json(res, 200, { display: label(id), count: meta.n || 0, at: meta.at || '', notify: Boolean(meta.sub), rev: current, online: ownerOnline(owner, nowMs), messages: view.messages, updates: view.updates });
      }

      if (input.action === 'edit' || input.action === 'remove' || input.action === 'react') {
        const result = await applyPatch(db, id, meta, input, 'user', at);
        return json(res, result.status, result.body);
      }

      if (input.action === 'send') {
        const text = clean(input.text);
        if (!text) return json(res, 400, { error: 'empty_message' });
        if (text.length > MAX_TEXT) return json(res, 413, { error: 'message_too_long', limit: MAX_TEXT });
        const seq = await db.send(id, meta.tok, 'user', text, at, preview(text), USER_LIMIT);
        if (seq === -2) return json(res, 403, { error: 'thread_mismatch' });
        if (seq === -3 || seq === -4) return json(res, 429, { error: 'too_many_messages' });
        if (typeof seq !== 'number' || seq < 1) return json(res, 404, { error: 'thread_not_found' });
        if (pushConfigured(env)) {
          /* A notification is a courtesy: a push provider having a bad day must
             never lose the message that was already stored. */
          try {
            const targets = await db.ownerSubs();
            if (targets.length) {
              await push(targets, { title: 'New FitStreak message', body: preview(text), tag: 'fitstreak-owner-chat', url: '/owner/OwnerChat' }, env);
            }
          } catch {}
        }
        return json(res, 200, { seq, at });
      }

      if (input.action === 'notify') {
        if (input.off === true) {
          delete meta.sub;
          await db.save(id, meta);
          return json(res, 200, { notify: false });
        }
        const sub = subscription(input.subscription);
        if (!sub) return json(res, 400, { error: 'invalid_subscription' });
        meta.sub = sub;
        await db.save(id, meta);
        return json(res, 200, { notify: true });
      }

      if (input.action === 'delete') {
        await db.drop(id);
        return json(res, 200, { deleted: true });
      }

      return json(res, 400, { error: 'unknown_action' });
    } catch {
      return json(res, 503, { error: 'chat_unavailable' });
    }
  };
}

export function owner({ env = process.env, getStore = makeStore, push = sendChatPush, now = () => new Date(), claim = CLAIM } = {}) {
  return async (req, res) => {
    if (!openGate(req, res, env)) return;
    const input = await readBody(req, res);
    if (!input) return;
    try {
      const db = getStore();
      if (input.action === 'status') {
        const record = await db.ownerRecord();
        return json(res, 200, { claimed: Boolean(record), claimOpen: !record && claimUsable(Date.now(), claim) });
      }

      if (input.action === 'reset') {
        if (!env.CRON_SECRET || !sameText(bearer(req), env.CRON_SECRET)) return json(res, 401, { error: 'unauthorized' });
        await db.clearOwner();
        return json(res, 200, { reset: true });
      }

      if (input.action === 'setup') {
        const passphrase = typeof input.passphrase === 'string' ? input.passphrase : '';
        if (passphrase.length < 10 || passphrase.length > 200) return json(res, 400, { error: 'passphrase_too_short', min: 10 });
        if (!claimUsable(Date.now(), claim)) return json(res, 410, { error: 'claim_expired' });
        if (!sameText(hash(String(input.claim || '')), claim.hash)) return json(res, 403, { error: 'claim_invalid' });
        if (await db.ownerRecord()) return json(res, 409, { error: 'owner_already_claimed' });
        const salt = newToken().slice(0, 22);
        const record = { salt, hash: passphraseHash(passphrase, salt), created: stamp(now) };
        if (!await db.claimOwner(record)) return json(res, 409, { error: 'owner_already_claimed' });
        const session = newToken();
        await db.openSession(hash(session));
        return json(res, 200, { token: session, expires: SESSION_TTL });
      }

      if (input.action === 'login') {
        const passphrase = typeof input.passphrase === 'string' ? input.passphrase : '';
        const guard = PREFIX + 'rl:login:' + hash(clientIp(req)).slice(0, 16);
        if (!await db.bump(guard, 3600, LOGIN_PER_HOUR)) return json(res, 429, { error: 'too_many_attempts' });
        const record = await db.ownerRecord();
        if (!record || !record.hash || !record.salt) return json(res, 409, { error: 'owner_not_claimed' });
        if (!sameText(passphraseHash(passphrase, record.salt), record.hash)) return json(res, 403, { error: 'wrong_passphrase' });
        const session = newToken();
        await db.openSession(hash(session));
        return json(res, 200, { token: session, expires: SESSION_TTL });
      }

      const session = bearer(req);
      if (!session || !await db.session(hash(session))) return json(res, 401, { error: 'owner_session_required' });

      /* The owner app being open is his activity, across every thread at once. */
      const nowMs = now().getTime();
      try { await db.touchOwnerSeen(nowMs); } catch {}

      if (input.action === 'logout') {
        await db.closeSession(hash(session));
        return json(res, 200, { signedOut: true });
      }

      if (input.action === 'threads') {
        const all = await db.all();
        all.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
        return json(res, 200, {
          threads: all.map(meta => ({ ...threadView(meta, meta.id, nowMs), unread: meta.uo || 0 })),
          count: all.length
        });
      }

      if (input.action === 'thread') {
        const id = threadId(input.id);
        if (!id) return json(res, 400, { error: 'invalid_thread' });
        const meta = await db.meta(id);
        if (!meta) return json(res, 404, { error: 'thread_not_found' });
        const after = Number.isInteger(input.after) && input.after > 0 ? input.after : 0;
        const rev = Number.isInteger(input.rev) && input.rev > 0 ? input.rev : 0;
        const current = meta.rev || 0;
        let view = { messages: [], updates: [] };
        if ((meta.n || 0) > after || current !== rev) view = pollView(await db.messages(id), after, rev);
        if (meta.uo) {
          meta.uo = 0;
          await db.save(id, meta);
        }
        return json(res, 200, { ...threadView(meta, id, nowMs), rev: current, messages: view.messages, updates: view.updates });
      }

      if (input.action === 'edit' || input.action === 'remove' || input.action === 'react') {
        const id = threadId(input.id);
        if (!id) return json(res, 400, { error: 'invalid_thread' });
        const meta = await db.meta(id);
        if (!meta) return json(res, 404, { error: 'thread_not_found' });
        const result = await applyPatch(db, id, meta, input, 'owner', stamp(now));
        return json(res, result.status, result.body);
      }

      if (input.action === 'reply') {
        const id = threadId(input.id);
        if (!id) return json(res, 400, { error: 'invalid_thread' });
        const text = clean(input.text);
        if (!text) return json(res, 400, { error: 'empty_message' });
        if (text.length > MAX_TEXT) return json(res, 413, { error: 'message_too_long', limit: MAX_TEXT });
        const meta = await db.meta(id);
        if (!meta) return json(res, 404, { error: 'thread_not_found' });
        const at = stamp(now);
        const seq = await db.send(id, meta.tok, 'owner', text, at, preview(text), OWNER_LIMIT);
        if (seq === -3 || seq === -4) return json(res, 429, { error: 'too_many_messages' });
        if (typeof seq !== 'number' || seq < 1) return json(res, 404, { error: 'thread_not_found' });
        if (meta.sub && pushConfigured(env)) {
          try {
            await push([meta.sub], { title: 'FitStreak owner replied', body: preview(text), tag: 'fitstreak-chat', url: '/contact-owner/ContactOwner' }, env);
          } catch {}
        }
        return json(res, 200, { seq, at });
      }

      if (input.action === 'notify') {
        if (input.off === true) {
          const sub = subscription(input.subscription);
          if (sub) await db.dropOwnerSub(hash(sub.endpoint).slice(0, 32));
          return json(res, 200, { notify: false });
        }
        const sub = subscription(input.subscription);
        if (!sub) return json(res, 400, { error: 'invalid_subscription' });
        await db.addOwnerSub(hash(sub.endpoint).slice(0, 32), sub);
        return json(res, 200, { notify: true });
      }

      return json(res, 400, { error: 'unknown_action' });
    } catch {
      return json(res, 503, { error: 'chat_unavailable' });
    }
  };
}

export function claimUsable(now = Date.now(), claim = CLAIM) {
  return Boolean(claim.hash) && Number.isFinite(Date.parse(claim.expires)) && now < Date.parse(claim.expires);
}
