(function () {
  'use strict';
  /* Scheduled reminders, client side only. The switch is off by default and
     nothing is registered until the person taps. When a sender is configured
     the page asks the function for the public key and subscribes; when it is
     not, the card says so instead of pretending. A denied permission cannot be
     prompted again, so the card keeps a notice with the way back through
     browser settings, and the rest of the app is untouched either way. */
  var KEY = 'fitstreak_push_optin_v1';

  function read(k, fb) { try { var r = localStorage.getItem(k); return r === null ? fb : JSON.parse(r); } catch (e) { return fb; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  function state() {
    if (!supported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission === 'granted' && read(KEY, false)) return 'on';
    return 'off';
  }

  function text(s) {
    if (s === 'unsupported') return 'This browser cannot receive scheduled reminders. The in-page alerts and the local notifications in the automations card still work.';
    if (s === 'denied') return 'Notifications are blocked for this site. A page cannot ask again. To turn them back on, open this site in your browser, tap the padlock or site settings next to the address, allow notifications, then reload this page. Until then the in-page alerts and the automations card still work.';
    if (s === 'on') return 'Scheduled reminders are on. The app will not send anything itself: reminders arrive only when the small sender function is configured.';
    return 'Off. Scheduled reminders would arrive even when the app is closed, which needs the small sender function. Nothing is registered until you turn this on.';
  }

  function paint() {
    var s = state();
    var host = document.getElementById('fs-push-state');
    if (host) { host.textContent = text(s); host.setAttribute('data-state', s); }
    var btn = document.getElementById('fs-push-btn');
    if (btn) {
      btn.hidden = s === 'on' || s === 'unsupported';
      btn.textContent = s === 'denied' ? 'Notifications blocked' : 'Turn on scheduled reminders';
      btn.disabled = s === 'denied';
    }
    var off = document.getElementById('fs-push-off');
    if (off) off.hidden = s !== 'on';
  }

  async function askKey() {
    try {
      var res = await fetch('/api/push-key', { headers: { accept: 'application/json' } });
      if (!res.ok) return '';
      var body = await res.json();
      return typeof body.key === 'string' ? body.key : '';
    } catch (e) { return ''; }
  }

  function b64ToBytes(base64) {
    var pad = '='.repeat((4 - (base64.length % 4)) % 4);
    var raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function turnOn() {
    if (!supported()) { paint(); return; }
    var perm = Notification.permission;
    if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
    if (perm !== 'granted') { paint(); return; }
    var key = await askKey();
    if (!key) {
      var host = document.getElementById('fs-push-state');
      if (host) host.textContent = 'Notifications are allowed, but the sender is not configured yet, so no reminder can be delivered. Nothing was registered. The in-page alerts and the automations card keep working.';
      return;
    }
    try {
      var reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
      write(KEY, true);
      write('fitstreak_push_sub_v1', sub.endpoint);
    } catch (e) { /* stay silent: nothing is registered, the rest of the app is fine */ }
    paint();
  }

  async function turnOff() {
    try {
      var reg = await navigator.serviceWorker.getRegistration();
      if (reg) { var sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); }
    } catch (e) {}
    write(KEY, false);
    try { localStorage.removeItem('fitstreak_push_sub_v1'); } catch (e) {}
    paint();
  }

  function card() {
    var s = document.createElement('section');
    s.id = 'fs-push';
    s.className = 'fs-card';
    s.innerHTML = '<div class="fs-card-head"><div class="fs-card-head-main">'
      + '<span class="material-symbols-outlined fs-card-icon" aria-hidden="true">notifications_active</span>'
      + '<div><h2 class="fs-card-title">Scheduled reminders</h2>'
      + '<p class="fs-card-sub">A reminder that arrives while the app is closed needs a sender outside the page. This switch only sets up the browser side, and it is off until you turn it on.</p></div></div></div>'
      + '<p class="fs-sensor-readout" id="fs-push-state" data-state="off"></p>'
      + '<div class="fs-sensor-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" id="fs-push-btn">Turn on scheduled reminders</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" id="fs-push-off" hidden>Turn off</button>'
      + '</div>';
    return s;
  }

  function place() {
    if (document.getElementById('fs-push')) return;
    var anchor = document.getElementById('fs-automations') || document.getElementById('esports-panel');
    var node = card();
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(node, anchor.nextSibling);
    else { var main = document.querySelector('main'); if (main) main.appendChild(node); }
    document.getElementById('fs-push-btn').addEventListener('click', turnOn);
    document.getElementById('fs-push-off').addEventListener('click', turnOff);
    paint();
  }

  window.FS_PUSH = { state: state, paint: paint };
  function init() { place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
