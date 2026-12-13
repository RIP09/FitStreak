import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

export async function launch({ width = 1440, height = 900, chrome = '/usr/bin/google-chrome' } = {}) {
  const port = 9200 + Math.floor(Math.random() * 600);
  const dir = `/tmp/cdp-profile-${port}`;
  const args = [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
    `--window-size=${width},${height}`, '--force-device-scale-factor=1',
    '--font-render-hinting=none', 'about:blank'
  ];
  const proc = spawn(chrome, args, { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch { /* not up yet */ }
    await sleep(100);
  }
  if (!wsUrl) throw new Error('chrome did not start');
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const listeners = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method && listeners.has(msg.method)) {
      listeners.get(msg.method).forEach((fn) => fn(msg.params));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('console.error: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const api = {
    send,
    errors,
    on(method, fn) {
      if (!listeners.has(method)) listeners.set(method, []);
      listeners.get(method).push(fn);
    },
    async goto(url) {
      await send('Page.navigate', { url });
      await api.waitFor('document.readyState === "complete"');
      await sleep(250);
    },
    async reload() {
      await send('Page.reload', {});
      await sleep(400);
      await api.waitFor('document.readyState === "complete"');
      await sleep(250);
    },
    async evaluate(expression) {
      const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || 'eval failed');
      return res.result.value;
    },
    async waitFor(expression, timeout = 5000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        if (await api.evaluate(`(function(){try{return !!(${expression})}catch(e){return false}})()`)) return true;
        await sleep(50);
      }
      throw new Error('timeout waiting for: ' + expression);
    },
    async setViewport(w, h) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
      await sleep(250);
    },
    async screenshot(file, { fullPage = false, clip } = {}) {
      const params = { format: 'png' };
      if (clip) params.clip = { ...clip, scale: 1 };
      if (fullPage) params.captureBeyondViewport = true;
      const res = await send('Page.captureScreenshot', params);
      const fs = await import('node:fs');
      fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
      return file;
    },
    async click(selector) {
      const ok = await api.evaluate(`(function(){var n=document.querySelector(${JSON.stringify(selector)}); if(!n) return false; n.click(); return true;})()`);
      if (!ok) throw new Error('no element: ' + selector);
      await sleep(120);
    },
    async setValue(selector, value) {
      await api.evaluate(`(function(){var n=document.querySelector(${JSON.stringify(selector)}); if(!n) throw new Error('missing '+${JSON.stringify(selector)}); n.value=${JSON.stringify(String(value))}; n.dispatchEvent(new Event('input',{bubbles:true})); n.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);
      await sleep(80);
    },
    async text(selector) {
      return api.evaluate(`(function(){var n=document.querySelector(${JSON.stringify(selector)}); return n?n.textContent.trim():null;})()`);
    },
    async close() {
      try { ws.close(); } catch {}
      proc.kill('SIGKILL');
    }
  };
  return api;
}
