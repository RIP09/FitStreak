import { Redis } from '@upstash/redis';
import { createHash, randomBytes } from 'node:crypto';

/* Owner chat storage. Threads and messages live in the same Upstash Redis the
   scheduled reminder already uses, under their own keys, so the activity log in
   the browser is untouched. Nothing here reads or writes an activity entry. */

export const PREFIX = 'fitstreak:chat:v1:';
export const THREADS = PREFIX + 'threads';
export const OWNER = PREFIX + 'owner';
export const OWNER_SUBS = PREFIX + 'owner:subs';

export const CAPACITY = 400;        // threads kept at once
export const KEEP = 300;            // messages kept per thread
export const MAX_TEXT = 1000;       // characters per message
export const SESSION_TTL = 60 * 60 * 24 * 30;   // owner session, 30 days

/* Presence. Each side stamps a last-seen time, written at most once every
   SEEN_WRITE_MS so an open page polling every few seconds does not turn into a
   write on every poll. A stamp older than ONLINE_MS reads as offline, so a tab
   that closes fades to grey on its own without anything having to be cleared. */
export const SEEN_WRITE_MS = 15 * 1000;
export const ONLINE_MS = 30 * 1000;
export const OWNER_SEEN = PREFIX + 'seen:owner';

/* The only reactions either side can leave. The two page scripts carry the
   same list; a reaction outside it is refused by the server. */
export const REACTIONS = ['\u{1F44D}', '\u2764\uFE0F', '\u{1F602}', '\u{1F389}', '\u{1F64C}', '\u{1F440}'];

/* One round trip for the whole "append a message" job: token check, both rate
   limits, the append, the trim, and the thread's summary fields. */
const sendScript = `
  local meta = redis.call('HGET', KEYS[1], ARGV[1])
  if not meta then return -1 end
  local d = cjson.decode(meta)
  if d.tok ~= ARGV[2] then return -2 end
  local minute = redis.call('INCR', KEYS[3])
  if minute == 1 then redis.call('EXPIRE', KEYS[3], 120) end
  if minute > tonumber(ARGV[7]) then return -3 end
  local day = redis.call('INCR', KEYS[4])
  if day == 1 then redis.call('EXPIRE', KEYS[4], 90000) end
  if day > tonumber(ARGV[8]) then return -4 end
  d.n = (d.n or 0) + 1
  d.rev = (d.rev or 0) + 1
  redis.call('RPUSH', KEYS[2], cjson.encode({ seq = d.n, f = ARGV[9], t = ARGV[3], at = ARGV[4], u = d.rev }))
  redis.call('LTRIM', KEYS[2], -tonumber(ARGV[5]), -1)
  d.at = ARGV[4]
  d.last = ARGV[6]
  d.from = ARGV[9]
  if ARGV[9] == 'user' then d.uo = (d.uo or 0) + 1 else d.ur = (d.ur or 0) + 1 end
  redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(d))
  return d.n`;

/* Edit, delete and react all rewrite one message in place, so the list keeps
   its order and every side sees the change on its next poll. `u` records the
   thread revision that touched the message, which is how a poll knows to send
   it again. A deleted message keeps its place with the text removed. */
const patchScript = `
  local meta = redis.call('HGET', KEYS[1], ARGV[1])
  if not meta then return -1 end
  local d = cjson.decode(meta)
  if d.tok ~= ARGV[2] then return -2 end
  local count = redis.call('INCR', KEYS[3])
  if count == 1 then redis.call('EXPIRE', KEYS[3], 120) end
  if count > tonumber(ARGV[3]) then return -3 end
  local target = tonumber(ARGV[4])
  local op = ARGV[5]
  local actor = ARGV[6]
  local at = ARGV[7]
  local list = redis.call('LRANGE', KEYS[2], 0, -1)
  for i = 1, #list do
    local m = cjson.decode(list[i])
    if tonumber(m.seq) == target then
      if m.d then return -4 end
      if op == 'edit' then
        if m.f ~= actor then return -5 end
        m.t = ARGV[8]
        m.e = at
      elseif op == 'delete' then
        if actor ~= 'owner' and m.f ~= actor then return -5 end
        m.d = at
        m.t = ''
        m.r = nil
      elseif op == 'react' then
        local emoji = ARGV[9]
        local r = m.r or {}
        local had = false
        local existing = r[emoji]
        if existing then
          for _, p in ipairs(existing) do if p == actor then had = true end end
        end
        for key, people in pairs(r) do
          local kept = {}
          for _, p in ipairs(people) do if p ~= actor then table.insert(kept, p) end end
          if #kept == 0 then r[key] = nil else r[key] = kept end
        end
        if not had then
          local mine = r[emoji] or {}
          table.insert(mine, actor)
          r[emoji] = mine
        end
        m.r = r
      else
        return -7
      end
      d.rev = (d.rev or 0) + 1
      m.u = d.rev
      local encoded = cjson.encode(m)
      redis.call('LSET', KEYS[2], i - 1, encoded)
      if target == tonumber(d.n or 0) then
        if m.d then d.last = 'Message deleted' else d.last = m.t end
      end
      redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(d))
      return encoded
    end
  end
  return -6`;

/* Opening a thread also carries the per-network rate limit, so a stranger
   cannot fill the store with empty threads in one go. */
const startScript = `
  local attempt = redis.call('INCR', KEYS[2])
  if attempt == 1 then redis.call('EXPIRE', KEYS[2], 3600) end
  if attempt > tonumber(ARGV[4]) then return -1 end
  if redis.call('HLEN', KEYS[1]) >= tonumber(ARGV[3]) then return 0 end
  redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
  return 1`;

/* Stamping the visitor's last-seen time inside one script keeps it atomic: a
   poll can never write back a copy of the thread record it read a moment ago
   and undo a message the send path stored in between. */
const seenScript = `
  local meta = redis.call('HGET', KEYS[1], ARGV[1])
  if not meta then return -1 end
  local d = cjson.decode(meta)
  if d.tok ~= ARGV[2] then return -2 end
  local now = tonumber(ARGV[3])
  if now - tonumber(d.sun or 0) < tonumber(ARGV[4]) then return 0 end
  d.sun = now
  d.su = ARGV[5]
  redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(d))
  return 1`;

/* The owner is one person across every thread, so his stamp is a single short
   lived key: SET ... EX ONLINE NX writes it only once per window, and the
   visitor's question is just whether the key is still there. */
const ownerSeenScript = `
  local wrote = redis.call('SET', KEYS[1], ARGV[1], 'EX', tonumber(ARGV[2]), 'NX')
  if wrote then return 1 end
  return 0`;

export function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}
/* Lower-case base32, so a thread's short label is always plain letters and
   digits. 16 characters carry 80 bits, which is not guessable. */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz234567';
export function newThreadId() {
  return Array.from(randomBytes(16), byte => ALPHABET[byte % 32]).join('');
}
export function newToken() {
  return randomBytes(32).toString('base64url');
}
export function threadId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{16,24}$/.test(value) ? value : null;
}
export function token(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{40,64}$/.test(value) ? value : null;
}
/* Thread ids are long and unguessable; the short form is what the person sees. */
export function label(id) {
  return 'FS-' + String(id).slice(0, 6).toUpperCase();
}
export function clean(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
export function preview(text) {
  return String(text).replace(/\s+/g, ' ').trim().slice(0, 90);
}
export function parse(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return null; }
}

const messageKey = id => PREFIX + 'msgs:' + id;
const sessionKey = value => PREFIX + 'session:' + value;
const limitKey = (id, window) => PREFIX + 'rl:' + window + ':' + id;

export function makeStore(redis = Redis.fromEnv({ signal: () => AbortSignal.timeout(4000), retry: false, enableTelemetry: false })) {
  return {
    async create(id, meta, networkKey, perHour) {
      return await redis.eval(startScript, [THREADS, networkKey], [id, JSON.stringify(meta), CAPACITY, perHour]);
    },
    async meta(id) {
      return parse(await redis.hget(THREADS, id));
    },
    async all() {
      const records = await redis.hgetall(THREADS) || {};
      return Object.entries(records)
        .map(([id, value]) => ({ id, ...(parse(value) || {}) }))
        .filter(record => record.tok);
    },
    async messages(id) {
      const list = await redis.lrange(messageKey(id), 0, -1) || [];
      return list.map(parse).filter(Boolean);
    },
    async send(id, tokHash, from, text, at, summary, limits) {
      return await redis.eval(sendScript,
        [THREADS, messageKey(id), limitKey(id, 'm'), limitKey(id, 'd')],
        [id, tokHash, text, at, KEEP, summary, limits.minute, limits.day, from]);
    },
    async patch(id, tokHash, op, seq, actor, at, text, emoji, limit) {
      return await redis.eval(patchScript,
        [THREADS, messageKey(id), limitKey(id, 'p')],
        [id, tokHash, limit, seq, op, actor, at, text, emoji]);
    },
    async save(id, meta) {
      await redis.hset(THREADS, { [id]: JSON.stringify(meta) });
    },
    async drop(id) {
      await redis.hdel(THREADS, id);
      await redis.del(messageKey(id));
    },
    async touchUserSeen(id, tokHash, nowMs, at) {
      return await redis.eval(seenScript, [THREADS], [id, tokHash, nowMs, SEEN_WRITE_MS, at]);
    },
    async touchOwnerSeen(nowMs) {
      return await redis.eval(ownerSeenScript, [OWNER_SEEN], [nowMs, Math.ceil(ONLINE_MS / 1000)]);
    },
    async ownerSeenAt() {
      return Number(await redis.get(OWNER_SEEN)) || 0;
    },
    async ownerRecord() {
      return parse(await redis.get(OWNER));
    },
    async claimOwner(record) {
      return (await redis.set(OWNER, JSON.stringify(record), { nx: true })) === 'OK';
    },
    async clearOwner() {
      await redis.del(OWNER);
    },
    async openSession(value) {
      await redis.set(sessionKey(value), '1', { ex: SESSION_TTL });
    },
    async session(value) {
      return (await redis.get(sessionKey(value))) !== null;
    },
    async closeSession(value) {
      await redis.del(sessionKey(value));
    },
    async addOwnerSub(key, sub) {
      await redis.hset(OWNER_SUBS, { [key]: JSON.stringify(sub) });
    },
    async dropOwnerSub(key) {
      await redis.hdel(OWNER_SUBS, key);
    },
    async ownerSubs() {
      const records = await redis.hgetall(OWNER_SUBS) || {};
      return Object.values(records).map(parse).filter(Boolean);
    },
    /* Coarse guard for attempts that must not be scripted, such as passphrase
       guesses. Two commands, and only on the paths that call it. */
    async bump(key, ttl, max) {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, ttl);
      return count <= max;
    }
  };
}
