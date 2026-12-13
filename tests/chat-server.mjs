import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { owner, user } from '../lib/chat-routes.js';
import { hash } from '../lib/chat-store.js';
import { memoryStore } from './chat-memory.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};

/* Static files plus the two chat handlers, backed by the in-memory store, so the
   browser test drives the real pages against the real routes without a network
   round trip to Upstash. */
export function startChatServer(root, { claimToken = 'ui-claim-token' } = {}) {
  const store = memoryStore();
  const env = { UPSTASH_REDIS_REST_URL: 'http://memory.invalid', UPSTASH_REDIS_REST_TOKEN: 'memory' };
  const routes = {
    '/api/chat': user({ env, getStore: () => store }),
    '/api/chat-owner': owner({
      env,
      getStore: () => store,
      claim: { hash: hash(claimToken), expires: new Date(Date.now() + 3600_000).toISOString() }
    })
  };

  async function serveApi(handler, req, res, body) {
    const request = { method: req.method, headers: req.headers, body, socket: req.socket };
    const reply = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) { this.headers[key] = value; },
      status(code) { this.statusCode = code; return this; },
      json(data) {
        res.writeHead(this.statusCode, { ...this.headers, 'content-type': 'application/json' });
        res.end(JSON.stringify(data));
      }
    };
    await handler(request, reply);
  }

  const server = http.createServer(async (req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const handler = routes[url];
    if (handler) {
      let body = '';
      for await (const chunk of req) body += chunk;
      try { await serveApi(handler, req, res, body); }
      catch (error) { res.writeHead(500).end(String(error)); }
      return;
    }
    const file = path.join(root, url === '/' ? 'index.html' : url);
    if (!file.startsWith(root)) { res.writeHead(403).end('no'); return; }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    });
  });

  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port, store, claimToken }));
  });
}
