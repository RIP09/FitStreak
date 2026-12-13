(function () {
  'use strict';
  var KEY = 'fitstreak_push_registration_v2';
  var OLD_KEYS = ['fitstreak_push_optin_v1', 'fitstreak_push_sub_v1'];
  var pending = false;
  var notice = '';

  function registration() {
    try {
      var value = JSON.parse(localStorage.getItem(KEY));
      return value && typeof value.endpoint === 'string' && typeof value.auth === 'string' ? value : null;
    } catch (e) { return null; }
  }
  function forget() {
    try { localStorage.removeItem(KEY); OLD_KEYS.forEach(function (key) { localStorage.removeItem(key); }); } catch (e) {}
  }
  function supported() {
    return window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function state() {
    var registered = registration();
    if (!supported()) return registered ? 'paused' : 'unsupported';
    if (Notification.permission === 'denied') return registered ? 'paused' : 'denied';
    if (registered) return Notification.permission === 'granted' && registered.confirmed ? 'on' : 'paused';
    return 'off';
  }
  var messages = {
    unsupported: 'This browser cannot receive scheduled reminders. Manual logging and in-page alerts still work.',
    unsupportedIos: 'On iPhone and iPad, reminders need FitStreak added to your Home Screen first. Until then, manual logging and in-page alerts still work.',
    denied: 'Notifications are blocked. Use your browser site settings to allow them, then reload. Manual logging and in-page alerts still work.',
    paused: 'This browser is registered, but notifications are unavailable or blocked here. You can turn off scheduled reminders to remove the registration.',
    on: 'On. The daily notification is scheduled between 8 and 9 PM India time. Your browser or device may still delay or block it.',
    off: 'Off. If you turn it on, FitStreak will schedule one reminder a day between 8 and 9 PM India time, even when this page is closed.'
  };
  function isIos() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }
  function paint() {
    var s = state();
    var text = s === 'unsupported' && isIos() ? messages.unsupportedIos : messages[s];
    var host = document.getElementById('fs-push-state');
    if (host) { host.textContent = notice || text; host.setAttribute('data-state', s); }
    var btn = document.getElementById('fs-push-btn');
    var off = document.getElementById('fs-push-off');
    if (btn) {
      btn.hidden = s === 'on' || s === 'paused' || s === 'unsupported';
      btn.textContent = s === 'denied' ? 'Notifications blocked' : 'Turn on evening reminder';
      btn.disabled = pending || s === 'denied';
    }
    if (off) { off.hidden = s !== 'on' && s !== 'paused'; off.disabled = pending; }
  }
  async function request(path, method, body) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;
    var options = { method: method, headers: { accept: 'application/json' }, cache: 'no-store' };
    if (controller) options.signal = controller.signal;
    if (body) { options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(body); }
    try {
      var res = await fetch(path, options);
      var result = await res.json();
      if (!res.ok) throw new Error(result.error || 'request_failed');
      return result;
    } finally { if (timeout !== null) clearTimeout(timeout); }
  }
  function b64ToBytes(base64) {
    var pad = '='.repeat((4 - (base64.length % 4)) % 4);
    var raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function activeWorker() {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('worker_unavailable')); }, 9000);
      navigator.serviceWorker.ready.then(function (reg) { clearTimeout(timer); resolve(reg); }, function (e) { clearTimeout(timer); reject(e); });
    });
  }
  async function turnOn() {
    if (pending || !supported() || registration()) return;
    pending = true; notice = 'Turning on the evening reminder…'; paint();
    var sub;
    var posted = false;
    try {
      // Do this first, still within the click that prompted it.
      var perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm !== 'granted') { notice = ''; return; }
      var config = await request('/api/push-key', 'GET');
      if (typeof config.key !== 'string' || !config.key) throw new Error('push_not_configured');
      await navigator.serviceWorker.register('/sw.js');
      var reg = await activeWorker();
      sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(config.key) });
      var details = sub.toJSON();
      var record = { endpoint: details.endpoint, auth: details.keys.auth, confirmed: false };
      // Confirm local storage before registration so the user can remove it from this browser.
      localStorage.setItem(KEY, JSON.stringify(record));
      posted = true;
      var result = await request('/api/push-subscription', 'POST', { endpoint: details.endpoint, keys: details.keys });
      if (result.enabled !== true) throw new Error('registration_unconfirmed');
      record.confirmed = true;
      localStorage.setItem(KEY, JSON.stringify(record));
      OLD_KEYS.forEach(function (key) { try { localStorage.removeItem(key); } catch (e) {} });
      notice = '';
    } catch (e) {
      if (sub) {
        // If the request reached the server but its response was lost, try to remove it.
        var info = registration();
        var cleared = !posted || ['invalid_or_unsupported_subscription', 'reminder_capacity_reached', 'subscription_mismatch'].includes(e.message);
        if (!cleared && info) try { cleared = (await request('/api/push-subscription', 'DELETE', info)).enabled === false; } catch (error) {}
        try { await sub.unsubscribe(); } catch (error) {}
        if (cleared) forget();
      }
      notice = registration() ? 'FitStreak could not confirm the registration status. Choose Turn off to remove any record, then try again.'
        : e.message === 'invalid_or_unsupported_subscription'
        ? 'This browser’s notification service is not supported. Nothing was turned on.'
        : e.message === 'reminder_capacity_reached' ? 'Scheduled reminders are full right now. Try again later.'
        : 'FitStreak could not confirm the reminder was turned on. Try again later. Manual logging and in-page alerts still work.';
    } finally { pending = false; paint(); }
  }
  async function turnOff() {
    var info = registration();
    if (pending || !info) return;
    pending = true; notice = 'Turning reminders off…'; paint();
    try {
      var result = await request('/api/push-subscription', 'DELETE', info);
      if (result.enabled !== false) throw new Error('deletion_unconfirmed');
      forget();
      notice = 'Off. Your browser registration was removed from FitStreak’s reminder server.';
    } catch (e) {
      notice = 'FitStreak could not confirm removal from the reminder server. Try Turn off again; you can also block notifications in your browser settings.';
    } finally {
      if ('serviceWorker' in navigator) {
        try {
          var reg = await navigator.serviceWorker.getRegistration();
          var sub = reg && await reg.pushManager.getSubscription();
          if (sub) await sub.unsubscribe();
        } catch (e) {}
      }
      pending = false; paint();
    }
  }
  function place() {
    if (document.getElementById('fs-push')) return;
    var main = document.querySelector('main');
    if (!main) return;
    var s = document.createElement('section');
    s.id = 'fs-push';
    s.className = 'fs-card';
    s.innerHTML = '<div class="fs-card-head"><div class="fs-card-head-main">'
      + '<span class="fs-card-icon" aria-hidden="true">' + window.FS_ICON('bell-alert') + '</span>'
      + '<div><h2 class="fs-card-title">Scheduled reminders</h2><p class="fs-card-sub">One optional evening reminder, between 8 and 9 PM India time. Your activities, goals and history stay in this browser.</p></div></div></div>'
      + '<p class="fs-sensor-readout" id="fs-push-state" aria-live="polite" data-state="off"></p>'
      + '<div class="fs-sensor-actions"><button type="button" class="fs-btn fs-btn-primary" id="fs-push-btn">Turn on evening reminder</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" id="fs-push-off" hidden>Turn off</button></div>';
    var anchor = document.getElementById('fs-automations') || document.getElementById('esports-panel');
    if (anchor) anchor.after(s); else main.appendChild(s);
    document.getElementById('fs-push-btn').addEventListener('click', turnOn);
    document.getElementById('fs-push-off').addEventListener('click', turnOff);
    window.addEventListener('storage', function (e) { if (e.key === KEY && !pending) { notice = ''; paint(); } });
    window.addEventListener('focus', paint);
    paint();
  }
  window.FS_PUSH = { state: state, paint: paint };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
  else place();
})();
