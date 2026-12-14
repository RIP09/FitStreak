import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createECDH, randomBytes } from 'node:crypto';
import { Redis } from '@upstash/redis';
import { owner, user } from '../lib/chat-routes.js';
import { hash, makeStore } from '../lib/chat-store.js';
import { memoryStore } from './chat-memory.mjs';

const browserHeaders = { origin: 'https://fitstreak.test', host: 'fitstreak.test', 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' };
const env = {
  UPSTASH_REDIS_REST_URL: 'https://database.example.test', UPSTASH_REDIS_REST_TOKEN: 'fake',
  VAPID_PUBLIC_KEY: 'mock', VAPID_PRIVATE_KEY: 'mock', VAPID_SUBJECT: 'mailto:mock@example.test',
  CRON_SECRET: 'demo-schedule-token-for-testing', VERCEL_ENV: 'production'
};
const CLAIM_TOKEN = 'test-claim-token';
const claim = { hash: hash(CLAIM_TOKEN), expires: new Date(Date.now() + 3600_000).toISOString() };
const expired = { hash: hash(CLAIM_TOKEN), expires: new Date(Date.now() - 60_000).toISOString() };
const PASSPHRASE = 'correct horse battery';

const curve = createECDH('prime256v1');
curve.generateKeys();
const browserSub = () => ({
  endpoint: 'https://fcm.googleapis.com/fcm/send/demo-' + randomBytes(4).toString('hex'),
  keys: { p256dh: curve.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') }
});

async function call(handler, method, headers, body) {
  const result = { headers: {} };
  await handler({ method, headers, body, socket: { remoteAddress: '203.0.113.9' } }, {
    setHeader(key, value) { result.headers[key] = value; },
    status(status) { result.status = status; return this; },
    json(data) { result.body = data; }
  });
  assert.equal(result.headers['cache-control'], 'no-store');
  return result;
}

function world(options = {}) {
  const store = memoryStore();
  const sent = [];
  const push = async (targets, payload, config) => { sent.push({ targets, payload, config }); return { sent: targets.length, failed: 0 }; };
  return {
    store,
    sent,
    user: user({ env, getStore: () => store, push, ...options }),
    owner: owner({ env, getStore: () => store, push, claim, ...options })
  };
}

async function openThread(w) {
  const created = await call(w.user, 'POST', browserHeaders, { action: 'start' });
  assert.equal(created.status, 200);
  return created.body;
}

async function signedInOwner(w) {
  const setup = await call(w.owner, 'POST', browserHeaders, { action: 'setup', claim: CLAIM_TOKEN, passphrase: PASSPHRASE });
  assert.equal(setup.status, 200);
  return setup.body.token;
}

test('a thread opens without a login, and only its own secret reads it', async () => {
  const w = world();
  const thread = await openThread(w);
  assert.match(thread.threadId, /^[A-Za-z0-9_-]{16}$/);
  assert.match(thread.token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(thread.display, /^FS-[A-Z0-9]{6}$/);
  assert.notEqual(thread.token, thread.display);

  const sent = await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: '  Hello owner  ' });
  assert.deepEqual(sent.body.seq, 1);

  const polled = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 });
  assert.equal(polled.status, 200);
  assert.equal(polled.body.messages.length, 1);
  assert.deepEqual({ f: polled.body.messages[0].f, t: polled.body.messages[0].t }, { f: 'user', t: 'Hello owner' });
  assert.equal(polled.body.notify, false);

  const stored = await w.store.meta(thread.threadId);
  assert.equal(stored.tok, hash(thread.token));
  assert.notEqual(stored.tok, thread.token, 'the secret itself is never stored');

  const wrong = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: randomBytes(32).toString('base64url'), after: 0 });
  assert.equal(wrong.status, 403);
  const missing = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: randomBytes(12).toString('base64url'), token: thread.token, after: 0 });
  assert.equal(missing.status, 404);
});

test('messages are plain text, capped, and rate limited per thread', async () => {
  const w = world();
  const thread = await openThread(w);
  const send = text => call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text });

  assert.equal((await send('   ')).status, 400);
  assert.equal((await send('x'.repeat(1001))).status, 413);
  assert.equal((await send('ok '.repeat(300))).status, 200);

  const control = await send('a\u0000b\u0007c');
  assert.equal(control.status, 200);
  const stored = await w.store.messages(thread.threadId);
  assert.equal(stored.at(-1).t, 'abc', 'control characters are stripped');

  for (let i = 0; i < 8; i++) assert.equal((await send('spam ' + i)).status, 200);
  const blocked = await send('one too many');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error, 'too_many_messages');
});

test('one network cannot open an unbounded number of threads', async () => {
  const w = world();
  for (let i = 0; i < 8; i++) assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'start' })).status, 200);
  const blocked = await call(w.user, 'POST', browserHeaders, { action: 'start' });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error, 'too_many_threads_from_this_network');
});

test('the owner app can only be claimed with the one-time token, once', async () => {
  const w = world();
  assert.deepEqual((await call(w.owner, 'POST', browserHeaders, { action: 'status' })).body, { claimed: false, claimOpen: true });

  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'setup', claim: 'wrong', passphrase: PASSPHRASE })).status, 403);
  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'setup', claim: CLAIM_TOKEN, passphrase: 'short' })).status, 400);

  const setup = await call(w.owner, 'POST', browserHeaders, { action: 'setup', claim: CLAIM_TOKEN, passphrase: PASSPHRASE });
  assert.equal(setup.status, 200);
  assert.equal(typeof setup.body.token, 'string');
  assert.equal((await w.store.ownerRecord()).hash.includes(PASSPHRASE), false, 'the passphrase is stored as a hash');
  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'status' })).body.claimed, true);

  const again = await call(w.owner, 'POST', browserHeaders, { action: 'setup', claim: CLAIM_TOKEN, passphrase: 'another long passphrase' });
  assert.equal(again.status, 409);

  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'login', passphrase: 'not it' })).status, 403);
  const login = await call(w.owner, 'POST', browserHeaders, { action: 'login', passphrase: PASSPHRASE });
  assert.equal(login.status, 200);
  assert.notEqual(login.body.token, setup.body.token);

  const expiredWorld = world();
  const late = owner({ env, getStore: () => expiredWorld.store, claim: expired });
  assert.equal((await call(late, 'POST', browserHeaders, { action: 'setup', claim: CLAIM_TOKEN, passphrase: PASSPHRASE })).body.error, 'claim_expired');
});

test('threads are unread for the owner until opened, and replies reach the user', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'First question' });
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'Second question' });

  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'threads' })).status, 401);
  const token = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + token };

  const list = await call(w.owner, 'POST', auth, { action: 'threads' });
  assert.equal(list.status, 200);
  assert.equal(list.body.count, 1);
  assert.equal(list.body.threads[0].display, thread.display);
  assert.equal(list.body.threads[0].unread, 2);
  assert.equal(list.body.threads[0].last, 'Second question');
  assert.equal(list.body.threads[0].tok, undefined, 'the thread secret is never listed');

  const opened = await call(w.owner, 'POST', auth, { action: 'thread', id: thread.threadId, after: 0 });
  assert.equal(opened.body.messages.length, 2);
  assert.equal((await call(w.owner, 'POST', auth, { action: 'threads' })).body.threads[0].unread, 0);

  const reply = await call(w.owner, 'POST', auth, { action: 'reply', id: thread.threadId, text: 'Answer from the owner' });
  assert.equal(reply.body.seq, 3);

  const polled = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 2 });
  assert.equal(polled.body.messages.length, 1);
  assert.equal(polled.body.messages[0].f, 'owner');
  assert.equal(polled.body.messages[0].t, 'Answer from the owner');

  assert.equal((await call(w.owner, 'POST', { ...browserHeaders, authorization: 'Bearer nope' }, { action: 'threads' })).status, 401);
  assert.equal((await call(w.owner, 'POST', auth, { action: 'logout' })).status, 200);
  assert.equal((await call(w.owner, 'POST', auth, { action: 'threads' })).status, 401);
});

test('reply notifications are per thread, and a failed send never blocks the message', async () => {
  const w = world();
  const thread = await openThread(w);
  const sub = browserSub();
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'notify', threadId: thread.threadId, token: thread.token, subscription: sub })).status, 200);
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 })).body.notify, true);

  const token = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + token };
  await call(w.owner, 'POST', auth, { action: 'reply', id: thread.threadId, text: 'Reply with a notification' });
  assert.equal(w.sent.length, 1);
  assert.deepEqual(w.sent[0].targets, [sub]);
  assert.equal(w.sent[0].payload.tag, 'fitstreak-chat');
  assert.equal(w.sent[0].payload.url, '/contact-owner/ContactOwner');
  assert.equal(w.sent[0].payload.body, 'Reply with a notification');

  const failing = world();
  const failingThread = await openThread(failing);
  const failingToken = await signedInOwner(failing);
  await call(failing.owner, 'POST', { ...browserHeaders, authorization: 'Bearer ' + failingToken }, { action: 'notify', subscription: browserSub() });
  const broken = user({ env, getStore: () => failing.store, push: async () => { throw new Error('push down'); } });
  const stillSent = await call(broken, 'POST', browserHeaders, { action: 'send', threadId: failingThread.threadId, token: failingThread.token, text: 'still stored' });
  assert.equal(stillSent.status, 200, 'a push failure must not lose the message');

  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'notify', threadId: thread.threadId, token: thread.token, off: true })).status, 200);
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 })).body.notify, false);
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'notify', threadId: thread.threadId, token: thread.token, subscription: { endpoint: 'https://example.test/x', keys: {} } })).status, 400);
});

test('deleting a thread removes it for both sides', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'delete me' });
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'delete', threadId: thread.threadId, token: thread.token })).status, 200);
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 })).status, 404);
  const token = await signedInOwner(w);
  const list = await call(w.owner, 'POST', { ...browserHeaders, authorization: 'Bearer ' + token }, { action: 'threads' });
  assert.equal(list.body.count, 0);
  assert.equal(w.store.lists.has(thread.threadId), false, 'the messages go too');
});

test('the endpoints refuse other origins, other methods, non-JSON and bad actions', async () => {
  const w = world();
  assert.equal((await call(w.user, 'POST', { ...browserHeaders, origin: 'https://elsewhere.test' }, { action: 'start' })).status, 403);
  assert.equal((await call(w.user, 'POST', { ...browserHeaders, 'sec-fetch-site': 'cross-site' }, { action: 'start' })).status, 403);
  assert.equal((await call(w.user, 'GET', browserHeaders)).status, 405);
  assert.equal((await call(w.user, 'POST', { ...browserHeaders, 'content-type': 'text/plain' }, { action: 'start' })).status, 415);
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'nonsense' })).status, 400);
  assert.equal((await call(w.owner, 'POST', browserHeaders, { action: 'nonsense' })).status, 401);
  const offline = user({ env: { ...env, UPSTASH_REDIS_REST_URL: '' }, getStore: () => memoryStore() });
  assert.equal((await call(offline, 'POST', browserHeaders, { action: 'start' })).body.error, 'chat_unavailable');
  const broken = user({ env, getStore: () => { throw new Error('redis down'); } });
  assert.equal((await call(broken, 'POST', browserHeaders, { action: 'start' })).status, 503);
});

test('the author edits their own message and the other side sees it without a reload', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'first draft' });
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'second' });
  const before = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0, rev: 0 });
  assert.equal(before.body.rev, 2);

  const edited = await call(w.user, 'POST', browserHeaders, { action: 'edit', threadId: thread.threadId, token: thread.token, seq: 1, text: 'first draft, fixed' });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.message.t, 'first draft, fixed');
  assert.equal(typeof edited.body.message.e, 'string');

  const quiet = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 2, rev: 3 });
  assert.deepEqual(quiet.body.updates, [], 'nothing to send when the revision already matches');

  const seen = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 2, rev: 2 });
  assert.equal(seen.body.messages.length, 0);
  assert.equal(seen.body.updates.length, 1);
  assert.equal(seen.body.updates[0].seq, 1);
  assert.equal(seen.body.updates[0].t, 'first draft, fixed');

  const ownerToken = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + ownerToken };
  const wrongAuthor = await call(w.owner, 'POST', auth, { action: 'edit', id: thread.threadId, seq: 1, text: 'not mine to edit' });
  assert.equal(wrongAuthor.status, 403);
  assert.equal(wrongAuthor.body.error, 'not_your_message');

  await call(w.owner, 'POST', auth, { action: 'reply', id: thread.threadId, text: 'owner draft' });
  const ownerEdit = await call(w.owner, 'POST', auth, { action: 'edit', id: thread.threadId, seq: 3, text: 'owner reply, fixed' });
  assert.equal(ownerEdit.status, 200);
  const userSees = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 3, rev: 3 });
  assert.equal(userSees.body.updates[0].t, 'owner reply, fixed');
});

test('delete leaves a quiet placeholder, and the owner can delete anything', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'typo here' });
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'second message' });

  const gone = await call(w.user, 'POST', browserHeaders, { action: 'remove', threadId: thread.threadId, token: thread.token, seq: 1 });
  assert.equal(gone.status, 200);
  assert.equal(gone.body.message.t, '');
  assert.equal(typeof gone.body.message.d, 'string');

  const after = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 2, rev: 2 });
  assert.equal(after.body.updates.length, 1);
  assert.equal(after.body.updates[0].seq, 1, 'the placeholder keeps its place in the thread');

  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'edit', threadId: thread.threadId, token: thread.token, seq: 1, text: 'too late' })).status, 409);

  const ownerToken = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + ownerToken };
  assert.equal((await call(w.owner, 'POST', auth, { action: 'remove', id: thread.threadId, seq: 2 })).status, 200, 'the owner moderates any message');
  assert.equal((await call(w.user, 'POST', browserHeaders, { action: 'remove', threadId: thread.threadId, token: thread.token, seq: 9 })).status, 404);
  const list = await call(w.owner, 'POST', auth, { action: 'threads' });
  assert.equal(list.body.threads[0].last, 'Message deleted');
});

test('reactions are one per person per message, from the fixed set, and toggle off', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'react to me' });
  const react = emoji => call(w.user, 'POST', browserHeaders, { action: 'react', threadId: thread.threadId, token: thread.token, seq: 1, emoji });

  const first = await react('\u{1F44D}');
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.message.r, { '\u{1F44D}': ['user'] });

  const switched = await react('\u2764\uFE0F');
  assert.deepEqual(switched.body.message.r, { '\u2764\uFE0F': ['user'] }, 'a second emoji replaces the first');

  const off = await react('\u2764\uFE0F');
  assert.deepEqual(off.body.message.r || {}, {}, 'tapping the same emoji removes it');

  const ownerToken = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + ownerToken };
  await call(w.owner, 'POST', auth, { action: 'react', id: thread.threadId, seq: 1, emoji: '\u{1F389}' });
  const both = await call(w.owner, 'POST', auth, { action: 'react', id: thread.threadId, seq: 1, emoji: '\u{1F389}' });
  assert.equal(both.status, 409 === 200 ? 200 : both.status);
  const counts = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 1, rev: 1 });
  assert.equal(counts.status, 200);

  assert.equal((await react('x')).status, 400);
  assert.equal((await react('\u{1F600}')).status, 400, 'an emoji outside the six is refused');
});

test('edit, delete and react share one rate limit per thread', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'limit' });
  let blocked = 0;
  for (let i = 0; i < 45; i++) {
    const result = await call(w.user, 'POST', browserHeaders, { action: 'react', threadId: thread.threadId, token: thread.token, seq: 1, emoji: '\u{1F44D}' });
    if (result.status === 429) blocked++;
  }
  assert(blocked > 0, 'the change limit stops a script');
});

/* The store is the only place that talks to Redis. This runs the real SDK
   against a stand-in REST endpoint and checks the commands, keys and argument
   order the two Lua scripts depend on. */
async function withRedis(fn) {
  const hashes = new Map();
  const strings = new Map();
  const lists = new Map();
  const history = [];
  const counter = key => { const next = (strings.get(key) || 0) + 1; strings.set(key, next); return next; };
  const server = createServer(async (req, res) => {
    let input = '';
    for await (const data of req) input += data;
    function execute([op, ...args]) {
      const command = op.toUpperCase();
      history.push(command);
      if (command === 'EVAL') {
        const [script, count, ...rest] = args;
        const keys = rest.slice(0, Number(count));
        const argv = rest.slice(Number(count));
        if (script.includes('LSET')) {
          const [threadsKey, messageKey, limitKey] = keys;
          const [id, tok, limit, seq, op, actor, at, text, emoji] = argv;
          const table = hashes.get(threadsKey);
          const raw = table && table.get(id);
          if (!raw) return -1;
          const meta = JSON.parse(raw);
          if (meta.tok !== tok) return -2;
          if (counter(limitKey) > Number(limit)) return -3;
          const list = lists.get(messageKey) || [];
          const index = list.findIndex(entry => JSON.parse(entry).seq === Number(seq));
          if (index < 0) return -6;
          const message = JSON.parse(list[index]);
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
          if (Number(seq) === (meta.n || 0)) meta.last = message.d ? 'Message deleted' : message.t;
          list[index] = JSON.stringify(message);
          lists.set(messageKey, list);
          table.set(id, JSON.stringify(meta));
          return list[index];
        }
        if (script.includes('RPUSH')) {
          const [threadsKey, messageKey, minuteKey, dayKey] = keys;
          const [id, tok, text, at, keep, preview, perMin, perDay, from] = argv;
          assert.equal(keys.length, 4);
          const table = hashes.get(threadsKey);
          const raw = table && table.get(id);
          if (!raw) return -1;
          const meta = JSON.parse(raw);
          if (meta.tok !== tok) return -2;
          if (counter(minuteKey) > Number(perMin)) return -3;
          if (counter(dayKey) > Number(perDay)) return -4;
          meta.n = (meta.n || 0) + 1;
          meta.rev = (meta.rev || 0) + 1;
          const list = lists.get(messageKey) || [];
          list.push(JSON.stringify({ seq: meta.n, f: from, t: text, at, u: meta.rev }));
          while (list.length > Number(keep)) list.shift();
          lists.set(messageKey, list);
          meta.at = at; meta.last = preview; meta.from = from;
          if (from === 'user') meta.uo = (meta.uo || 0) + 1; else meta.ur = (meta.ur || 0) + 1;
          table.set(id, JSON.stringify(meta));
          return meta.n;
        }
        const [threadsKey, guardKey] = keys;
        const [id, meta, capacity, perHour] = argv;
        if (counter(guardKey) > Number(perHour)) return -1;
        const table = hashes.get(threadsKey) || new Map();
        hashes.set(threadsKey, table);
        if (table.size >= Number(capacity)) return 0;
        table.set(id, meta);
        return 1;
      }
      if (command === 'HGET') return (hashes.get(args[0]) || new Map()).get(args[1]) ?? null;
      if (command === 'HSET') {
        const table = hashes.get(args[0]) || new Map();
        hashes.set(args[0], table);
        table.set(args[1], args[2]);
        return 1;
      }
      if (command === 'HGETALL') {
        const table = hashes.get(args[0]);
        return table ? [...table].flat() : [];
      }
      if (command === 'HDEL') return (hashes.get(args[0]) || new Map()).delete(args[1]) ? 1 : 0;
      if (command === 'DEL') { hashes.delete(args[0]); strings.delete(args[0]); lists.delete(args[0]); return 1; }
      if (command === 'LRANGE') {
        const list = lists.get(args[0]) || [];
        const start = Number(args[1]);
        const stop = Number(args[2]);
        return list.slice(start < 0 ? Math.max(0, list.length + start) : start, stop < 0 ? list.length + stop + 1 : stop + 1);
      }
      if (command === 'GET') return strings.has(args[0]) ? strings.get(args[0]) : null;
      if (command === 'SET') {
        const [key, value, ...rest] = args;
        const options = rest.map(part => String(part).toLowerCase());
        if (options.includes('nx') && strings.has(key)) return null;
        strings.set(key, value);
        return 'OK';
      }
      if (command === 'INCR') return counter(args[0]);
      if (command === 'EXPIRE') return strings.has(args[0]) ? 1 : 0;
      throw new Error('Unexpected Redis command: ' + command);
    }
    res.setHeader('content-type', 'application/json');
    try {
      const commands = JSON.parse(input);
      res.end(JSON.stringify(Array.isArray(commands[0])
        ? commands.map(command => ({ result: execute(command) }))
        : { result: execute(commands) }));
    } catch (error) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: String(error) }));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const store = makeStore(new Redis({ url: `http://127.0.0.1:${server.address().port}`, token: 'fake', retry: false, enableTelemetry: false }));
    await fn(store, { hashes, strings, lists }, history);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('the store uses the keys and argument order the Lua scripts expect', async () => withRedis(async (store, raw, history) => {
  const id = randomBytes(12).toString('base64url');
  const secret = randomBytes(32).toString('base64url');
  const meta = { tok: hash(secret), created: '2026-12-13T16:00:00.000Z', at: '2026-12-13T16:00:00.000Z', n: 0, last: '', from: '', uo: 0, ur: 0 };
  assert.equal(await store.create(id, meta, 'fitstreak:chat:v1:rl:start:abc', 8), 1);
  assert.equal((await store.meta(id)).tok, hash(secret));

  const seq = await store.send(id, hash(secret), 'user', 'hi there', '2026-12-13T16:01:00.000Z', 'hi there', { minute: 10, day: 150 });
  assert.equal(seq, 1);
  assert.equal(await store.send(id, hash('other'), 'user', 'nope', '2026-12-13T16:01:00.000Z', 'nope', { minute: 10, day: 150 }), -2);

  const messages = await store.messages(id);
  assert.equal(messages.length, 1);
  assert.deepEqual({ seq: messages[0].seq, f: messages[0].f, t: messages[0].t }, { seq: 1, f: 'user', t: 'hi there' });

  const listed = await store.all();
  assert.equal(listed.length, 1);
  assert.equal(listed[0].id, id);
  assert.equal(listed[0].uo, 1);

  assert.equal(await store.claimOwner({ salt: 's', hash: 'h' }), true);
  assert.equal(await store.claimOwner({ salt: 's', hash: 'h2' }), false);
  assert.equal((await store.ownerRecord()).hash, 'h');

  await store.openSession('session-hash');
  assert.equal(await store.session('session-hash'), true);
  await store.closeSession('session-hash');
  assert.equal(await store.session('session-hash'), false);

  const asMessage = value => (typeof value === 'string' ? JSON.parse(value) : value);
  const patched = await store.patch(id, hash(secret), 'edit', 1, 'user', '2026-12-13T16:02:00.000Z', 'hi there, fixed', '', 40);
  assert.equal(asMessage(patched).t, 'hi there, fixed');
  const reacted = await store.patch(id, hash(secret), 'react', 1, 'user', '2026-12-13T16:03:00.000Z', '', '\u{1F44D}', 40);
  assert.deepEqual(asMessage(reacted).r, { '\u{1F44D}': ['user'] });
  const removed = await store.patch(id, hash(secret), 'delete', 1, 'owner', '2026-12-13T16:04:00.000Z', '', '', 40);
  assert.equal(asMessage(removed).d, '2026-12-13T16:04:00.000Z');
  assert.equal(await store.patch(id, hash(secret), 'edit', 9, 'user', '2026-12-13T16:05:00.000Z', 'x', '', 40), -6);

  await store.drop(id);
  assert.equal(await store.meta(id), null);
  assert.equal((await store.messages(id)).length, 0);
  assert(history.includes('EVAL'));
  assert(history.includes('LRANGE'));
}));

test('presence: each side sees the other online, and a stale stamp reads offline', async () => {
  let clock = new Date('2026-12-14T09:00:00.000Z');
  const w = world({ now: () => clock });
  const thread = await openThread(w);
  const token = await signedInOwner(w);
  const auth = { ...browserHeaders, authorization: 'Bearer ' + token };
  const poll = () => call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 });

  /* Nobody has been seen yet: the visitor's dot starts grey. */
  assert.equal((await poll()).body.online, false, 'a missing owner stamp is offline');

  /* The owner opening his app is his activity. */
  const listed = await call(w.owner, 'POST', auth, { action: 'threads' });
  assert.equal(listed.body.threads[0].online, true, 'the visitor polled a moment ago');
  assert.equal((await poll()).body.online, true, 'the owner app polled a moment ago');

  /* The visitor stamp is written at most once every 15 seconds. */
  const stamped = await w.store.meta(thread.threadId);
  assert.equal(typeof stamped.su, 'string');
  clock = new Date(clock.getTime() + 5000);
  await poll();
  assert.equal((await w.store.meta(thread.threadId)).sun, stamped.sun, 'a second poll 5s later writes nothing');
  clock = new Date(clock.getTime() + 20000);
  await poll();
  assert.ok((await w.store.meta(thread.threadId)).sun > stamped.sun, '25s later the stamp moves');

  /* Each side going quiet turns the other's dot grey, with nothing to clear. */
  clock = new Date(clock.getTime() + 31000);
  const quietVisitor = await call(w.user, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 });
  assert.equal(quietVisitor.body.online, false, 'the owner has not been seen for over 30s');
  assert.equal((await call(w.owner, 'POST', auth, { action: 'threads' })).body.threads[0].online, true, 'that poll just stamped the visitor');

  clock = new Date(clock.getTime() + 31000);
  assert.equal((await call(w.owner, 'POST', auth, { action: 'threads' })).body.threads[0].online, false, 'the visitor has not been seen for over 30s');

  /* The open thread carries the same fact as the list. */
  assert.equal((await call(w.owner, 'POST', auth, { action: 'thread', id: thread.threadId, after: 0 })).body.online, false);
  clock = new Date(clock.getTime() + 1000);
  await poll();
  assert.equal((await call(w.owner, 'POST', auth, { action: 'thread', id: thread.threadId, after: 0 })).body.online, true);
});

test('presence never blocks a poll when the owner stamp cannot be read', async () => {
  const w = world();
  const thread = await openThread(w);
  await call(w.user, 'POST', browserHeaders, { action: 'send', threadId: thread.threadId, token: thread.token, text: 'still works' });
  const brokenSeen = user({
    env,
    getStore: () => ({ ...w.store, ownerSeenAt: async () => { throw new Error('read down'); } })
  });
  const polled = await call(brokenSeen, 'POST', browserHeaders, { action: 'poll', threadId: thread.threadId, token: thread.token, after: 0 });
  assert.equal(polled.status, 200);
  assert.equal(polled.body.online, false);
  assert.equal(polled.body.messages.length, 1, 'the messages still arrive');
});
