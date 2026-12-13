import { CAPACITY, KEEP } from '../lib/chat-store.js';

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
      const list = lists.get(id) || [];
      list.push({ seq: meta.n, f: from, t: text, at });
      while (list.length > KEEP) list.shift();
      lists.set(id, list);
      meta.at = at;
      meta.last = summary;
      meta.from = from;
      if (from === 'user') meta.uo = (meta.uo || 0) + 1;
      else meta.ur = (meta.ur || 0) + 1;
      return meta.n;
    },
    async save(id, meta) {
      threads.set(id, { ...meta });
    },
    async drop(id) {
      threads.delete(id);
      lists.delete(id);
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
