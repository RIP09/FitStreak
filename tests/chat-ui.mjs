/**
 * Browser test for the owner chat: a visitor opens a thread and sends a
 * message, the owner app is claimed, the thread appears with an unread badge,
 * the owner replies, and the reply lands back in the visitor's thread. Screens
 * are captured at 390 and 1280 px for both sides.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startChatServer } from './chat-server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = process.env.CHAT_SHOTS || '/tmp/chat-shots';
const PASSPHRASE = 'fitstreak owner passphrase';
fs.mkdirSync(SHOTS, { recursive: true });

const { server, port, claimToken, store } = await startChatServer(ROOT);
const base = `http://127.0.0.1:${port}/`;
const shot = name => path.join(SHOTS, name);

let failures = 0;
function check(label, condition) {
  if (condition) {
    console.log('ok   ' + label);
  } else {
    failures++;
    console.log('FAIL ' + label);
  }
}

const phone = await launch({ width: 390, height: 844 });
const laptop = await launch({ width: 1280, height: 900 });

try {
  /* ---- visitor, phone ---- */
  await phone.goto(base + 'contact-owner/ContactOwner.html');
  await phone.waitFor('document.getElementById("fs-chat-input")');
  check('the chat page loads with the composer', await phone.evaluate('!!document.getElementById("fs-chat-input")'));
  check('no thread id before the first message', (await phone.text('#fs-chat-id')) === 'No thread yet');

  await phone.setValue('#fs-chat-input', 'Namaste, mera weekly goal 300 minutes hai aur streak 4 din ka hai.');
  await phone.click('#fs-chat-send');
  await phone.waitFor('document.querySelectorAll(".fs-chat-msg--mine").length > 0', 8000);
  check('the visitor message is on screen', (await phone.evaluate('document.querySelector(".fs-chat-msg--mine .fs-chat-bubble").textContent')).includes('weekly goal'));

  const threadLine = await phone.text('#fs-chat-id');
  check('a thread id is shown: ' + threadLine, /^Thread FS-[A-Z0-9]{6}$/.test(threadLine));
  check('the state line says Live', (await phone.text('#fs-chat-state')) === 'Live');
  await phone.screenshot(shot('user-chat-390.png'));

  /* ---- owner, laptop: claim, see the thread, reply ---- */
  await laptop.goto(base + 'owner/OwnerChat.html?claim=' + claimToken);
  await laptop.waitFor('!document.getElementById("owner-gate-setup").hidden', 8000);
  check('the claim screen opens from the claim link', await laptop.evaluate('!document.getElementById("owner-gate-setup").hidden'));
  await laptop.screenshot(shot('owner-claim-1280.png'));

  await laptop.setValue('#owner-pass', PASSPHRASE);
  await laptop.setValue('#owner-pass2', PASSPHRASE);
  await laptop.click('#owner-setup-btn');
  await laptop.waitFor('!document.getElementById("owner-shell").hidden', 8000);
  await laptop.waitFor('document.querySelectorAll(".fs-owner-item").length > 0', 8000);
  check('the owner app lists the thread', (await laptop.evaluate('document.querySelectorAll(".fs-owner-item").length')) === 1);
  check('the thread shows an unread badge', (await laptop.text('.fs-owner-badge')) === '1');
  check('the claim token is out of the address bar', !(await laptop.evaluate('location.search')).includes('claim'));
  await laptop.screenshot(shot('owner-threads-1280.png'));

  await laptop.click('.fs-owner-item');
  await laptop.waitFor('document.querySelectorAll(".fs-chat-msg--theirs").length > 0', 8000);
  check('opening the thread shows the user message', (await laptop.evaluate('document.querySelector(".fs-chat-msg--theirs .fs-chat-bubble").textContent')).includes('weekly goal'));

  await laptop.setValue('#owner-input', 'Bilkul, goal dashboard pe set hota hai. Streak reset nahi hoga.');
  await laptop.click('#owner-send');
  await laptop.waitFor('document.querySelectorAll(".fs-chat-msg--mine").length > 0', 8000);
  check('the reply is in the owner thread', (await laptop.evaluate('document.querySelector(".fs-chat-msg--mine .fs-chat-bubble").textContent')).includes('goal dashboard'));
  await laptop.screenshot(shot('owner-thread-1280.png'));

  /* ---- the reply reaches the visitor by polling ---- */
  await phone.waitFor('document.querySelectorAll(".fs-chat-msg--theirs").length > 0', 12000);
  check('the reply reaches the visitor thread', (await phone.evaluate('document.querySelector(".fs-chat-msg--theirs .fs-chat-bubble").textContent')).includes('goal dashboard'));
  await phone.screenshot(shot('user-chat-390-reply.png'));

  /* ---- nothing interactive sits under the accessibility button at 390 ---- */
  async function underButton(browser) {
    return browser.evaluate(`(function () {
      var btn = document.getElementById('fs-a11y-btn');
      if (!btn) return { skip: true };
      var b = btn.getBoundingClientRect();
      var hits = [];
      document.querySelectorAll('#fs-chat button, #fs-chat textarea, #fs-chat a').forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) {
          hits.push((n.id || n.textContent.trim().slice(0, 24)) + ' @' + Math.round(r.left) + ',' + Math.round(r.top));
        }
      });
      return { hits: hits, button: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] };
    })()`);
  }

  const lines = await phone.evaluate(`(function () {
    var el = document.querySelector('header h1');
    var lh = parseFloat(getComputedStyle(el).lineHeight) || 24;
    return Math.round(el.getBoundingClientRect().height / lh);
  })()`);
  check('the header title fits on one line at 390 (' + lines + ')', lines === 1);

  for (const [label, script] of [
    ['top', 'window.scrollTo(0, 0)'],
    ['composer', 'document.getElementById("fs-chat-form").scrollIntoView({ block: "center" })'],
    ['bottom', 'window.scrollTo(0, document.documentElement.scrollHeight)']
  ]) {
    await phone.evaluate(script);
    await sleep(350);
    const result = await underButton(phone);
    check('no control under the accessibility button, scrolled to the ' + label + ': ' + JSON.stringify(result.hits), !result.skip && result.hits.length === 0);
    if (label !== 'composer') await phone.screenshot(shot('user-chat-390-' + label + '.png'));
  }
  await phone.evaluate('window.scrollTo(0, 0)');
  await sleep(300);

  /* ---- both sides at 1280 and 390 ---- */
  await phone.setViewport(1280, 900);
  await sleep(400);
  await phone.screenshot(shot('user-chat-1280.png'));

  await laptop.setViewport(390, 844);
  await sleep(500);
  await laptop.reload();
  await laptop.waitFor('!document.getElementById("owner-shell").hidden', 8000);
  check('the owner session survives a reload at 390', await laptop.evaluate('!document.getElementById("owner-shell").hidden'));
  await laptop.screenshot(shot('owner-list-390.png'));
  await laptop.waitFor('document.querySelectorAll(".fs-owner-item").length > 0', 8000);
  await laptop.click('.fs-owner-item');
  await laptop.waitFor('document.querySelectorAll(".fs-chat-msg").length > 0', 8000);
  await laptop.screenshot(shot('owner-thread-390.png'));
  check('the phone layout shows one pane at a time', await laptop.evaluate('document.body.classList.contains("is-thread")'));

  /* ---- the thread is guarded ---- */
  const tampered = await phone.evaluate(`(async function () {
    var res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'poll', threadId: 'aaaaaaaaaaaaaaaa', token: 'x'.repeat(43), after: 0 }) });
    return res.status;
  })()`);
  check('an unknown thread is refused (got ' + tampered + ')', tampered === 404 || tampered === 400);

  const injected = await phone.evaluate(`(async function () {
    var stored = JSON.parse(localStorage.getItem('fitstreak_chat_thread_v1'));
    var res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'send', threadId: stored.id, token: stored.token, text: '<img src=x onerror=alert(1)>plain' }) });
    return res.status;
  })()`);
  check('markup is accepted as text and stored as text (' + injected + ')', injected === 200);
  await phone.waitFor('document.querySelectorAll(".fs-chat-msg--mine").length > 1', 8000);
  check('markup renders as text, not as an element', await phone.evaluate('!document.querySelector(".fs-chat-bubble img")'));

  check('no console errors on the visitor page: ' + JSON.stringify(phone.errors), phone.errors.length === 0);
  check('no console errors on the owner page: ' + JSON.stringify(laptop.errors), laptop.errors.length === 0);
  check('threads and messages are in the store', store.threads.size === 1);
} finally {
  await phone.close();
  await laptop.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}

console.log(failures ? failures + ' check(s) failed' : 'all chat UI checks passed');
if (failures) process.exitCode = 1;
