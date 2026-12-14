import { CAPACITY, KEEP, ONLINE_MS, SEEN_WRITE_MS } from '../lib/chat-store.js';

/* In-memory stand-in for lib/chat-store.js, used by the route tests and by the
   local server the browser test drives. Same method names, same return codes,
   no network. */
export function memoryStore() {
  const threads = new Map();
  const lists = new Map();
  const sessions = new Set();
  const ownerSubs = new Map();
  const counters = new Map();
  let owner = null;
  let ownerSeen = 0;

  const bump = key => {
    const next = (counters.get(key) || 0) + 1;
    counters.set(key, next);
    return next;
  };

  return {
    threads,
    lists,
    async create(id, meta, networkKey, perHour) {
      if (bump(networkKey) > perHour) return -1;
      if (threads.size >= CAPACITY) return 0;
      threads.set(id, { ...meta });
      lists.set(id, []);
      return 1;
    },
    async meta(id) {
      const record = threads.get(id);
      return record ? { ...record } : null;
    },
    async all() {
      return [...threads.entries()].map(([id, record]) => ({ id, ...record }));
    },
    async messages(id) {
      return (lists.get(id) || []).map(entry => ({ ...entry }));
    },
    async send(id, tokHash, from, text, at, summary, limits) {
      const meta = threads.get(id);
      if (!meta) return -1;
      if (meta.tok !== tokHash) return -2;
      if (bump('m:' + id) > limits.minute) return -3;
      if (bump('d:' + id) > limits.day) return -4;
      meta.n = (meta.n || 0) + 1;
      meta.rev = (meta.rev || 0) + 1;
      const list = lists.get(id) || [];
      list.push({ seq: meta.n, f: from, t: text, at, u: meta.rev });
      while (list.length > KEEP) list.shift();
      lists.set(id, list);
      meta.at = at;
      meta.last = summary;
      meta.from = from;
      if (from === 'user') meta.uo = (meta.uo || 0) + 1;
      else meta.ur = (meta.ur || 0) + 1;
      return meta.n;
    },
    async patch(id, tokHash, op, seq, actor, at, text, emoji, limit) {
      const meta = threads.get(id);
      if (!meta) return -1;
      if (meta.tok !== tokHash) return -2;
      if (bump('p:' + id) > limit) return -3;
      const list = lists.get(id) || [];
      const message = list.find(entry => entry.seq === seq);
      if (!message) return -6;
      if (message.d) return -4;
      if (op === 'edit') {
        if (message.f !== actor) return -5;
        message.t = text;
        message.e = at;
      } else if (op === 'delete') {
        if (actor !== 'owner' && message.f !== actor) return -5;
        message.d = at;
        message.t = '';
        delete message.r;
      } else if (op === 'react') {
        const reactions = message.r || {};
        const had = Array.isArray(reactions[emoji]) && reactions[emoji].indexOf(actor) >= 0;
        Object.keys(reactions).forEach(key => {
          reactions[key] = reactions[key].filter(person => person !== actor);
          if (!reactions[key].length) delete reactions[key];
        });
        if (!had) reactions[emoji] = (reactions[emoji] || []).concat(actor);
        message.r = reactions;
      } else {
        return -7;
      }
      meta.rev = (meta.rev || 0) + 1;
      message.u = meta.rev;
      if (seq === (meta.n || 0)) meta.last = message.d ? 'Message deleted' : message.t;
      return JSON.stringify(message);
    },
    async save(id, meta) {
      threads.set(id, { ...meta });
    },
    async drop(id) {
      threads.delete(id);
      lists.delete(id);
    },
    async touchUserSeen(id, tokHash, nowMs, at) {
      const meta = threads.get(id);
      if (!meta) return -1;
      if (meta.tok !== tokHash) return -2;
      if (nowMs - (meta.sun || 0) < SEEN_WRITE_MS) return 0;
      meta.sun = nowMs;
      meta.su = at;
      return 1;
    },
    async touchOwnerSeen(nowMs) {
      if (ownerSeen && nowMs - ownerSeen < ONLINE_MS) return 0;
      ownerSeen = nowMs;
      return 1;
    },
    async ownerSeenAt() {
      return ownerSeen;
    },
    async ownerRecord() {
      return owner ? { ...owner } : null;
    },
    async claimOwner(record) {
      if (owner) return false;
      owner = { ...record };
      return true;
    },
    async clearOwner() {
      owner = null;
    },
    async openSession(value) {
      sessions.add(value);
    },
    async session(value) {
      return sessions.has(value);
    },
    async closeSession(value) {
      sessions.delete(value);
    },
    async addOwnerSub(key, sub) {
      ownerSubs.set(key, sub);
    },
    async dropOwnerSub(key) {
      ownerSubs.delete(key);
    },
    async ownerSubs() {
      return [...ownerSubs.values()];
    },
    async bump(key, ttl, max) {
      return bump(key) <= max;
    }
  };
}
