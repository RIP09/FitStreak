import { Redis } from '@upstash/redis';
import { createHash, ECDH } from 'node:crypto';

const KEY = 'fitstreak:push:v1:subscriptions';
const CAPACITY = 120;
export const WINDOW = 'daily-20-21-Asia/Kolkata';
const registerScript = `
  local previous = redis.call('HGET',KEYS[1],ARGV[1]);
  if previous and cjson.decode(previous).subscription.keys.auth ~= ARGV[4] then return -1 end
  if not previous and redis.call('HLEN',KEYS[1]) >= tonumber(ARGV[3]) then
    return 0
  end
  redis.call('HSET',KEYS[1],ARGV[1],ARGV[2]); return 1`;
const unsubscribeScript = `
  local record = redis.call('HGET',KEYS[1],ARGV[1]); if not record then return 1 end
  local d = cjson.decode(record)
  if d.subscription.keys.auth ~= ARGV[2] then return 0 end
  redis.call('HDEL',KEYS[1],ARGV[1]); return 1`;

function allowedService(host) {
  return ['android.googleapis.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(host)
    || host.endsWith('.push.apple.com') || host.endsWith('.notify.windows.com');
}
function decode(value, bytes) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,90}$/.test(value)) return null;
  const decoded = Buffer.from(value, 'base64url');
  return decoded.length === bytes && decoded.toString('base64url') === value ? decoded : null;
}
export function destination(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\x00-\x20\x7f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash || !allowedService(url.hostname)
        || url.pathname.length <= 1) return null;
    return url.href;
  } catch { return null; }
}
export function subscription(value) {
  const endpoint = destination(value?.endpoint);
  const { p256dh, auth } = value?.keys || {};
  const pub = decode(p256dh, 65);
  if (!endpoint || !pub || pub[0] !== 4 || !decode(auth, 16)) return null;
  try { ECDH.convertKey(pub, 'prime256v1'); } catch { return null; }
  return { endpoint, keys: { p256dh, auth } };
}
export function removal(value) {
  const endpoint = destination(value?.endpoint);
  return endpoint && decode(value?.auth, 16) ? { endpoint, auth: value.auth } : null;
}
export function idFor(endpoint) {
  return createHash('sha256').update(endpoint).digest('hex');
}
export function makeStore(redis = Redis.fromEnv({ signal: () => AbortSignal.timeout(4000), retry: false, enableTelemetry: false })) {
  return {
    async register(sub) {
      return await redis.eval(registerScript, [KEY], [idFor(sub.endpoint), JSON.stringify({ subscription: sub, window: WINDOW }), CAPACITY, sub.keys.auth]);
    },
    async remove(endpoint, auth) {
      return Boolean(await redis.eval(unsubscribeScript, [KEY], [idFor(endpoint), auth]));
    },
    async list() {
      const records = await redis.hgetall(KEY) || {};
      return Object.entries(records).map(([id, record]) => ({ id, ...(typeof record === 'string' ? JSON.parse(record) : record) }));
    },
    async current(ids) {
      const records = await redis.hmget(KEY, ...ids) || {};
      return ids.map(id => records[id]).map(record => typeof record === 'string' ? JSON.parse(record) : record);
    },
    async claim(date) {
      return (await redis.set('fitstreak:push:v1:run:' + date, '1', { nx: true, ex: 129600 })) === 'OK';
    }
  };
}
