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

  /* ---- presence, before the owner app has ever been opened ---- */
  await phone.waitFor('!document.getElementById("fs-chat-presence").hidden', 12000);
  check('the visitor header shows a grey dot while the owner is away',
    (await phone.evaluate('document.getElementById("fs-chat-presence").getAttribute("data-state")')) === 'offline');
  check('the grey dot says Offline', (await phone.text('#fs-chat-presence .fs-presence-text')) === 'Offline');
  await phone.screenshot(shot('presence-user-390-offline.png'));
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

  /* ---- presence, both sides open ---- */
  await laptop.waitFor('document.querySelector(\'.fs-owner-item .fs-dot[data-state="online"]\')', 15000);
  check('the owner list shows a green dot for the open visitor page',
    await laptop.evaluate('!!document.querySelector(\'.fs-owner-item .fs-dot[data-state="online"]\')'));
  check('the row dot is labelled for a screen reader',
    (await laptop.evaluate('document.querySelector(".fs-owner-item .fs-dot").getAttribute("aria-label")')) === 'User online');
  await laptop.screenshot(shot('presence-owner-1280.png'));

  await phone.waitFor('document.getElementById("fs-chat-presence").getAttribute("data-state") === "online"', 15000);
  check('the visitor header turns green once the owner is in the app', true);
  check('the green dot says Online', (await phone.text('#fs-chat-presence .fs-presence-text')) === 'Online');
  await phone.screenshot(shot('presence-user-390.png'));

  await laptop.click('.fs-owner-item');
  await laptop.waitFor('document.getElementById("owner-presence").getAttribute("data-state") === "online"', 15000);
  check('the open thread header shows the visitor online',
    (await laptop.evaluate('document.getElementById("owner-presence").getAttribute("data-state")')) === 'online');
  await laptop.screenshot(shot('presence-owner-thread-1280.png'));

  /* ---- the reply reaches the visitor by polling ---- */
  await phone.waitFor('document.querySelectorAll(".fs-chat-msg--theirs").length > 0', 12000);
  check('the reply reaches the visitor thread', (await phone.evaluate('document.querySelector(".fs-chat-msg--theirs .fs-chat-bubble").textContent')).includes('goal dashboard'));
  await phone.screenshot(shot('user-chat-390-reply.png'));

  /* ---- reactions and edits on the visitor side ---- */
  await phone.click('[data-seq="1"] .fs-chat-tool');
  await phone.waitFor('document.querySelector(\'[data-seq="1"] .fs-chat-picker:not([hidden])\')');
  await phone.click('[data-seq="1"] .fs-chat-emoji');
  await phone.waitFor('document.querySelector(\'[data-seq="1"] .fs-chat-react\')', 8000);
  check('the visitor can react to its own message', (await phone.text('[data-seq="1"] .fs-chat-react')).indexOf('\u{1F44D}') === 0);

  await phone.click('[data-seq="1"] .fs-chat-action');
  await phone.waitFor('document.querySelector(\'[data-seq="1"] .fs-chat-edit textarea\')');
  await phone.setValue('[data-seq="1"] .fs-chat-edit textarea', 'Namaste, mera weekly goal 300 minutes hai (edit kiya).');
  await phone.click('[data-seq="1"] .fs-chat-edit button[type="submit"]');
  await phone.waitFor('(document.querySelector(\'[data-seq="1"] .fs-chat-bubble\')||{}).textContent.indexOf("edit kiya") > 0', 8000);
  check('the edit is on screen with an edited marker', (await phone.text('[data-seq="1"] .fs-chat-meta')).includes('edited'));

  /* ---- the owner sees both without a reload, and reacts back ---- */
  await laptop.waitFor('document.querySelector(\'[data-seq="1"] .fs-chat-react\')', 20000);
  check('the owner sees the visitor reaction without a reload', (await laptop.text('[data-seq="1"] .fs-chat-react')).indexOf('\u{1F44D}') === 0);
  check('the owner sees the edited text without a reload', (await laptop.text('[data-seq="1"] .fs-chat-bubble')).includes('edit kiya'));
  check('the owner sees the edited marker', (await laptop.text('[data-seq="1"] .fs-chat-meta')).includes('edited'));

  await laptop.click('[data-seq="1"] .fs-chat-tool');
  await laptop.waitFor('document.querySelector(\'[data-seq="1"] .fs-chat-picker:not([hidden])\')');
  await laptop.click('[data-seq="1"] .fs-chat-emoji:nth-of-type(2)');
  await laptop.waitFor('document.querySelectorAll(\'[data-seq="1"] .fs-chat-react\').length === 2', 8000);
  check('the owner can add a second reaction', (await laptop.evaluate('document.querySelectorAll(\'[data-seq="1"] .fs-chat-react\').length')) === 2);
  await phone.waitFor('document.querySelectorAll(\'[data-seq="1"] .fs-chat-react\').length === 2', 15000);
  check('both reactions reach the visitor', (await phone.evaluate('document.querySelectorAll(\'[data-seq="1"] .fs-chat-react\').length')) === 2);

  await phone.screenshot(shot('user-chat-390-actions.png'));
  await phone.setViewport(1280, 900);
  await sleep(350);
  await phone.screenshot(shot('user-chat-1280-actions.png'));
  await phone.setViewport(390, 844);
  await sleep(350);
  await laptop.screenshot(shot('owner-thread-1280-actions.png'));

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
  await laptop.click('[data-seq="1"] .fs-chat-tool');
  await sleep(350);
  await laptop.screenshot(shot('owner-thread-390-actions.png'));
  await laptop.click('[data-seq="1"] .fs-chat-tool');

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

  /* ---- the owner moderates: delete a visitor message, the visitor keeps the place ---- */
  await phone.setViewport(390, 844);
  await sleep(300);
  await laptop.waitFor('document.querySelector(\'[data-seq="3"]\')', 20000);
  await laptop.evaluate('window.confirm = function () { return true; };');
  await laptop.click('[data-seq="3"] .fs-chat-tool');
  await laptop.waitFor('document.querySelector(\'[data-seq="3"] .fs-chat-picker:not([hidden])\')');
  await laptop.click('[data-seq="3"] .fs-chat-action--danger');
  await laptop.waitFor('(document.querySelector(\'[data-seq="3"] .fs-chat-bubble\')||{}).textContent === "Message deleted"', 8000);
  check('the owner can delete a visitor message', (await laptop.text('[data-seq="3"] .fs-chat-bubble')) === 'Message deleted');
  await phone.waitFor('(document.querySelector(\'[data-seq="3"] .fs-chat-bubble\')||{}).textContent === "Message deleted"', 20000);
  check('the visitor sees the placeholder, not a gap', (await phone.text('[data-seq="3"] .fs-chat-bubble')) === 'Message deleted');
  check('the deleted message keeps its order', (await phone.evaluate('Array.from(document.querySelectorAll(".fs-chat-msg")).map(function (n) { return n.getAttribute("data-seq"); }).join(",")')) === '1,2,3');
  await phone.screenshot(shot('user-chat-390-deleted.png'));

  /* ---- presence: a page that stops polling fades to grey on its own ---- */
  await phone.goto('about:blank');
  const only = [...store.threads.values()][0];
  only.sun = 0;
  only.su = new Date(Date.now() - 120000).toISOString();
  await laptop.waitFor('document.querySelector(\'.fs-owner-item .fs-dot[data-state="offline"]\')', 20000);
  check('the owner row goes grey once the visitor stops polling',
    await laptop.evaluate('!!document.querySelector(\'.fs-owner-item .fs-dot[data-state="offline"]\')'));
  await laptop.setViewport(1280, 900);
  await sleep(400);
  await laptop.screenshot(shot('presence-owner-1280-offline.png'));
  await laptop.setViewport(390, 844);
  await sleep(400);
  await laptop.screenshot(shot('presence-owner-390-offline.png'));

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
