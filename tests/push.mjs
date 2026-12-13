import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { Redis } from '@upstash/redis';
import { registration, scheduled } from '../lib/push-routes.js';
import { idFor, makeStore, WINDOW } from '../lib/push-store.js';

const browserHeaders = { origin: 'https://fitstreak.test', host: 'fitstreak.test', 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' };
const cronHeaders = { authorization: 'Bearer demo-schedule-token-for-testing' };
const env = {
  VAPID_PUBLIC_KEY: 'mock', VAPID_PRIVATE_KEY: 'mock', VAPID_SUBJECT: 'mailto:mock@example.test',
  UPSTASH_REDIS_REST_URL: 'https://database.example.test', UPSTASH_REDIS_REST_TOKEN: 'fake',
  CRON_SECRET: 'demo-schedule-token-for-testing', VERCEL_ENV: 'production'
};
const curve = createECDH('prime256v1');
curve.generateKeys();
const sub = (name = 'a') => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/demo-' + name, keys: { p256dh: curve.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') } });
const del = s => ({ endpoint: s.endpoint, auth: s.keys.auth });
const evening = () => new Date('2026-12-13T14:45:00.000Z');
async function call(handler, method, headers = {}, body) {
  const result = {};
  await handler({ method, headers, body }, {
    setHeader(key, value) { result[key] = value; },
    status(status) { result.status = status; return this; },
    json(data) { result.body = data; }
  });
  assert.equal(result['cache-control'], 'no-store');
  return result;
}

// Local stand-in for Upstash's REST JSON transport. Exercises the actual SDK
// argument encoding, response decoding, Redis key names and command sequence.
async function withRedis(fn) {
  const map = new Map();
  const claims = new Set();
  const history = [];
  const server = createServer(async (req, res) => {
    let input = '';
    for await (const data of req) input += data;
    function execute([op, ...args]) {
      const cmd = op.toUpperCase(); history.push(cmd);
      if (cmd === 'EVAL') {
        const [script, count, key, id, value, limit, auth] = args;
        assert.equal(count, 1); assert.equal(key, 'fitstreak:push:v1:subscriptions');
        if (script.includes('HSET')) {
          if (map.has(id) && JSON.parse(map.get(id)).subscription.keys.auth !== auth) return -1;
          if (!map.has(id) && map.size >= +limit) return 0;
          map.set(id, value); return 1;
        }
        if (map.has(id) && JSON.parse(map.get(id)).subscription.keys.auth !== value) return 0;
        map.delete(id); return 1;
      }
      if (cmd === 'HGETALL') return [...map].flat();
      if (cmd === 'HMGET') return args.slice(1).map(id => map.get(id) ?? null);
      if (cmd === 'SET') {
        assert.match(args[0], /^fitstreak:push:v1:run:\d{4}-\d\d-\d\d$/);
        assert(args.some(a => a === 'nx')); assert(args.some(a => a === 'ex'));
        if (claims.has(args[0])) return null;
        claims.add(args[0]); return 'OK';
      }
      throw new Error('Unexpected Redis command: ' + cmd);
    }
    res.setHeader('content-type', 'application/json');
    try {
      const commands = JSON.parse(input);
      res.end(JSON.stringify(Array.isArray(commands[0]) ? commands.map(command => ({ result: execute(command) })) : { result: execute(commands) }));
    } catch (err) { res.statusCode = 500; res.end(JSON.stringify({ error: String(err) })); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const store = makeStore(new Redis({ url: `http://127.0.0.1:${server.address().port}`, token: 'fake', retry: false, enableTelemetry: false }));
    await fn(store, map, history);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}

test('registers only push fields, rejects real-key mismatch, removes idempotently', async () => withRedis(async (store, records) => {
  const handle = registration({ env, getStore: () => store });
  const input = sub();
  const result = await call(handle, 'POST', browserHeaders, { ...input, activity: 'must not persist' });
  assert.equal(result.status, 200);
  assert.equal(result.body.window, WINDOW);
  assert.deepEqual(JSON.parse(records.get(idFor(input.endpoint))), { subscription: input, window: WINDOW });
  assert.equal((await call(handle, 'POST', browserHeaders, input)).status, 200);
  assert.equal((await call(handle, 'POST', browserHeaders, sub())).status, 403);
  assert.equal((await call(handle, 'DELETE', browserHeaders, del(sub()))).status, 403);
  assert.equal((await call(handle, 'DELETE', browserHeaders, del(input))).status, 200);
  assert.equal((await call(handle, 'DELETE', browserHeaders, del(input))).status, 200);
  assert.equal(records.size, 0);
}));

test('rejects unknown destination, bad key, other origins and preview, with no write', async () => {
  const handle = registration({ env, getStore: () => assert.fail('unexpected store call') });
  for (const endpoint of ['http://fcm.googleapis.com/fcm/send/test', 'https://localhost/push', 'https://fcm.googleapis.com.example.test/a', 'https://fcm.googleapis.com@localhost/a', 'https://fcm.googleapis.com:444/a']) {
    assert.equal((await call(handle, 'POST', browserHeaders, { ...sub(), endpoint })).status, 400);
  }
  assert.equal((await call(handle, 'POST', browserHeaders, { ...sub(), keys: { auth: 'bad', p256dh: 'bad' } })).status, 400);
  assert.equal((await call(handle, 'POST', { ...browserHeaders, origin: 'https://other.test' }, sub())).status, 403);
  const preview = registration({ env: { ...env, VERCEL_ENV:'preview' }, getStore: () => assert.fail('preview must not access store') });
  assert.equal((await call(preview, 'POST', browserHeaders, sub())).body.error, 'reminders_production_only');
});

test('returns unavailable if Redis fails, including unsubscribe and cron', async () => {
  const getStore = () => { throw new Error('offline'); };
  const handle = registration({ env, getStore });
  assert.equal((await call(handle, 'POST', browserHeaders, sub())).status, 503);
  assert.equal((await call(handle, 'DELETE', browserHeaders, del(sub()))).status, 503);
  const run = scheduled({ env, getStore, now: evening, send: () => assert.fail('must not send') });
  assert.equal((await call(run, 'GET', cronHeaders)).status, 503);
});

test('cron is secret-gated and skips before and after the IST evening window', async () => {
  const bad = () => assert.fail('must not read store');
  assert.equal((await call(scheduled({ env: { ...env, CRON_SECRET: '' }, getStore: bad }), 'GET', cronHeaders)).status, 503);
  assert.equal((await call(scheduled({ env, getStore: bad }), 'GET', {})).status, 401);
  assert.equal((await call(scheduled({ env, getStore: bad }), 'POST', cronHeaders)).status, 405);
  for (const iso of ['2026-12-13T14:29:59.999Z','2026-12-13T15:30:00.000Z']) {
    const run = scheduled({ env, getStore: bad, now: () => new Date(iso) });
    assert.equal((await call(run, 'GET', cronHeaders)).body.skipped, 'outside_evening_window');
  }
});

test('cron sends generic reminders once, prunes expired subscriptions, and limits TTL', async () => withRedis(async (store, records, history) => {
  const healthy = sub('healthy'), expired = sub('expired'), removed = sub('removed');
  await store.register(healthy); await store.register(expired); await store.register(removed);
  await store.remove(removed.endpoint, removed.keys.auth);
  const seen = [];
  const send = async (s, payload, options) => {
    seen.push(s.endpoint);
    assert.equal(JSON.parse(payload).tag, 'fitstreak-daily-reminder');
    assert.equal(options.TTL, 59);
    assert.equal(options.vapidDetails.privateKey, env.VAPID_PRIVATE_KEY);
    if (s.endpoint === expired.endpoint) throw Object.assign(new Error('gone'), { statusCode: 410 });
  };
  const run = scheduled({ env, getStore: () => store, now: () => new Date('2026-12-13T15:29Z'), send });
  assert.deepEqual((await call(run, 'GET', cronHeaders)).body, { sent: 1, expired: 1, failed: 0 });
  assert.deepEqual(seen, [healthy.endpoint, expired.endpoint]);
  assert.equal(records.size, 1);
  assert.equal((await call(run, 'GET', cronHeaders)).body.skipped, 'already_started');
  assert(history.includes('HMGET'));
}));
