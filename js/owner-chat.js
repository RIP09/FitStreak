(function () {
  'use strict';
  /* Owner side of the FitStreak chat. One screen lists every thread, the other
     is the conversation. It polls while it is visible and stops when the tab is
     hidden, so it costs the free Redis tier as little as possible. */

  var SESSION_KEY = 'fitstreak_owner_session_v1';
  var POLL_MS = 8000;

  var gate = document.getElementById('owner-gate');
  var shell = document.getElementById('owner-shell');
  var gateForm = document.getElementById('owner-form-gate');
  var gateTitle = document.getElementById('owner-gate-title');
  var gateCopy = document.getElementById('owner-gate-copy');
  var setupBox = document.getElementById('owner-gate-setup');
  var loginBox = document.getElementById('owner-gate-login');
  var pass = document.getElementById('owner-pass');
  var pass2 = document.getElementById('owner-pass2');
  var loginInput = document.getElementById('owner-login');
  var status = document.getElementById('owner-status');
  var list = document.getElementById('owner-threads');
  var countLine = document.getElementById('owner-count');
  var threadTitle = document.getElementById('owner-thread-title');
  var threadSub = document.getElementById('owner-thread-sub');
  var log = document.getElementById('owner-log');
  var form = document.getElementById('owner-form');
  var input = document.getElementById('owner-input');
  var sendBtn = document.getElementById('owner-send');
  var notifyBtn = document.getElementById('owner-notify');
  var logoutBtn = document.getElementById('owner-logout');
  var backBtn = document.getElementById('owner-back');

  var session = readSession();
  var claim = claimFromUrl();
  var threads = [];
  var open = null;          // { id, display, lastSeq }
  var timer = null;
  var busy = false;
  var unreadSeen = 0;

  function readSession() {
    try {
      var value = JSON.parse(localStorage.getItem(SESSION_KEY));
      return value && typeof value.token === 'string' ? value.token : '';
    } catch (e) { return ''; }
  }
  function writeSession(token) {
    try {
      if (token) localStorage.setItem(SESSION_KEY, JSON.stringify({ token: token }));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }
  function claimFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      var value = params.get('claim') || '';
      if (value) window.history.replaceState({}, '', window.location.pathname);
      return value;
    } catch (e) { return ''; }
  }
  function say(text, tone) {
    if (!status) return;
    status.textContent = text || '';
    status.setAttribute('data-tone', tone || '');
  }
  function when(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var today = new Date();
    try {
      return date.toDateString() === today.toDateString()
        ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function preview(text) {
    return String(text).replace(/\s+/g, ' ').trim().slice(0, 90);
  }

  async function api(body) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;
    var headers = { 'Content-Type': 'application/json', accept: 'application/json' };
    if (session) headers.Authorization = 'Bearer ' + session;
    var options = { method: 'POST', headers: headers, cache: 'no-store', body: JSON.stringify(body) };
    if (controller) options.signal = controller.signal;
    try {
      var res = await fetch('/api/chat-owner', options);
      var data = {};
      try { data = await res.json(); } catch (e) { data = {}; }
      if (!res.ok) {
        var error = new Error(data.error || 'request_failed');
        error.status = res.status;
        throw error;
      }
      return data;
    } finally {
      if (timeout !== null) clearTimeout(timeout);
    }
  }

  function explain(error) {
    var code = error && error.message;
    if (code === 'wrong_passphrase') return 'That passphrase does not match. Try again.';
    if (code === 'too_many_attempts') return 'Too many attempts from this network. Wait an hour, or reset with the cron secret.';
    if (code === 'owner_already_claimed') return 'This app has already been claimed. Sign in with the passphrase instead.';
    if (code === 'claim_invalid') return 'That claim link is not the one this build expects.';
    if (code === 'claim_expired') return 'The claim link has expired. A new build is needed to issue another.';
    if (code === 'passphrase_too_short') return 'Use at least 10 characters.';
    if (code === 'chat_unavailable' || code === 'request_failed') return 'The chat server is not reachable right now.';
    if (code === 'too_many_messages') return 'Slow down a moment, then send again.';
    if (code === 'message_too_long') return 'Replies are limited to 1000 characters.';
    if (code === 'owner_session_required') return 'The session ended. Sign in again.';
    return 'Something went wrong. Try again.';
  }

  /* ---------- gate ---------- */

  async function boot() {
    try {
      var data = await api({ action: 'status' });
      if (data.claimed) return showLogin();
      if (claim) return showSetup();
      gateTitle.textContent = 'Not set up yet';
      gateCopy.textContent = 'This app has not been claimed. Open the claim link that came with the deploy once, then set a passphrase.';
      say('');
      return;
    } catch (error) {
      gateCopy.textContent = 'The chat server is not answering.';
      say(explain(error), 'error');
    }
  }

  function showSetup() {
    gateTitle.textContent = 'Claim this app';
    gateCopy.textContent = 'This link works once. Choose the passphrase you will sign in with from now on.';
    setupBox.hidden = false;
    loginBox.hidden = true;
    pass.focus();
  }

  function showLogin() {
    gateTitle.textContent = 'Owner chat';
    gateCopy.textContent = 'Sign in with the passphrase you set when this app was claimed.';
    setupBox.hidden = true;
    loginBox.hidden = false;
    loginInput.focus();
  }

  async function setup(event) {
    event.preventDefault();
    if (!claim) { say('Open the claim link first.', 'error'); return; }
    if (pass.value.length < 10) { say('Use at least 10 characters.', 'error'); return; }
    if (pass.value !== pass2.value) { say('The two passphrases do not match.', 'error'); return; }
    say('Setting it up…');
    try {
      var data = await api({ action: 'setup', claim: claim, passphrase: pass.value });
      session = data.token;
      writeSession(session);
      claim = '';
      pass.value = '';
      pass2.value = '';
      say('');
      enter();
    } catch (error) {
      say(explain(error), 'error');
    }
  }

  async function login(event) {
    event.preventDefault();
    if (!loginInput.value) { say('Type the passphrase.', 'error'); return; }
    say('Signing in…');
    try {
      var data = await api({ action: 'login', passphrase: loginInput.value });
      session = data.token;
      writeSession(session);
      loginInput.value = '';
      say('');
      enter();
    } catch (error) {
      say(explain(error), 'error');
    }
  }

  async function logout() {
    try { await api({ action: 'logout' }); } catch (error) {}
    session = '';
    writeSession('');
    open = null;
    if (timer) clearInterval(timer);
    timer = null;
    shell.hidden = true;
    gate.hidden = false;
    showLogin();
  }

  function enter() {
    gate.hidden = true;
    shell.hidden = false;
    document.body.classList.remove('is-thread');
    tick();
    if (timer) clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) tick(); }, POLL_MS);
  }

  /* ---------- threads ---------- */

  function renderThreads() {
    list.innerHTML = '';
    countLine.textContent = threads.length
      ? threads.length + (threads.length === 1 ? ' thread' : ' threads')
      : 'No threads yet';
    if (!threads.length) {
      var none = document.createElement('li');
      none.className = 'fs-owner-empty';
      none.textContent = 'No threads yet. They appear here the moment someone sends a message from the Contact the owner page.';
      list.appendChild(none);
      return;
    }
    threads.forEach(function (thread) {
      var item = document.createElement('li');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'fs-owner-item' + (open && open.id === thread.id ? ' is-active' : '');
      button.setAttribute('data-thread', thread.id);

      var avatar = document.createElement('span');
      avatar.className = 'fs-chat-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = 'U';

      var main = document.createElement('span');
      main.className = 'fs-owner-item-main';
      var top = document.createElement('span');
      top.className = 'fs-owner-item-top';
      var id = document.createElement('span');
      id.className = 'fs-owner-item-id';
      id.textContent = thread.display;
      var time = document.createElement('span');
      time.className = 'fs-owner-item-time';
      time.textContent = when(thread.at);
      top.appendChild(id);
      top.appendChild(time);
      var previewLine = document.createElement('span');
      previewLine.className = 'fs-owner-item-preview';
      previewLine.textContent = (thread.from === 'owner' ? 'You: ' : '') + (thread.last || 'No messages');
      main.appendChild(top);
      main.appendChild(previewLine);

      button.appendChild(avatar);
      button.appendChild(main);
      if (thread.unread) {
        var badge = document.createElement('span');
        badge.className = 'fs-owner-badge';
        badge.textContent = thread.unread > 99 ? '99+' : String(thread.unread);
        badge.setAttribute('aria-label', thread.unread + ' unread');
        button.appendChild(badge);
      }
      button.addEventListener('click', function () { select(thread); });
      item.appendChild(button);
      list.appendChild(item);
    });
  }

  function totalUnread() {
    return threads.reduce(function (sum, thread) { return sum + (thread.unread || 0); }, 0);
  }

  function announce() {
    var total = totalUnread();
    if (total > unreadSeen) {
      var newest = threads.filter(function (t) { return t.unread; })[0] || threads[0];
      if (document.hidden || !document.hasFocus()) {
        document.title = '(' + total + ') FitStreak owner chat';
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('New FitStreak message', {
              body: newest ? newest.display + ': ' + preview(newest.last) : 'Open the owner chat.',
              icon: '/assets/logo.png',
              tag: 'fitstreak-owner-chat'
            });
          }
        } catch (e) {}
      }
    }
    unreadSeen = total;
    if (!document.hidden && document.hasFocus()) document.title = 'FitStreak owner chat';
  }

  async function tick() {
    try {
      var data = await api({ action: 'threads' });
      threads = data.threads || [];
      renderThreads();
      announce();
      /* Only ask for messages when the list says there are new ones, so an idle
         tab costs one request per tick instead of two. */
      if (open) {
        var row = threads.filter(function (thread) { return thread.id === open.id; })[0];
        if (row && row.count > open.lastSeq) await pull();
        else if (row) threadSub.textContent = row.count + (row.count === 1 ? ' message' : ' messages') + ' · ' + when(row.at);
      }
    } catch (error) {
      if (error.status === 401) { session = ''; writeSession(''); shell.hidden = true; gate.hidden = false; showLogin(); say('The session ended. Sign in again.', 'error'); return; }
      say(explain(error), 'error');
    }
  }

  async function pull() {
    if (!open) return;
    var data = await api({ action: 'thread', id: open.id, after: open.lastSeq });
    open.display = data.display || open.display;
    open.count = data.count || 0;
    threadTitle.textContent = open.display;
    threadSub.textContent = open.count + (open.count === 1 ? ' message' : ' messages') + ' · ' + when(data.at);
    var fresh = (data.messages || []).filter(function (message) { return message.seq > open.lastSeq; });
    if (fresh.length) {
      if (open.lastSeq === 0) log.innerHTML = '';
      var stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
      fresh.forEach(function (message) { log.appendChild(bubble(message)); open.lastSeq = message.seq; });
      if (stick) log.scrollTop = log.scrollHeight;
    }
    if (!log.children.length) {
      var empty = document.createElement('li');
      empty.className = 'fs-owner-empty';
      empty.textContent = 'No messages in this thread yet.';
      log.appendChild(empty);
    }
  }

  function bubble(message) {
    var item = document.createElement('li');
    item.className = 'fs-chat-msg ' + (message.f === 'owner' ? 'fs-chat-msg--mine' : 'fs-chat-msg--theirs');
    var body = document.createElement('p');
    body.className = 'fs-chat-bubble';
    body.textContent = message.t;
    var meta = document.createElement('span');
    meta.className = 'fs-chat-meta';
    meta.textContent = (message.f === 'owner' ? 'You · ' : 'User · ') + when(message.at);
    item.appendChild(body);
    item.appendChild(meta);
    return item;
  }

  function select(thread) {
    open = { id: thread.id, display: thread.display, lastSeq: 0 };
    log.innerHTML = '';
    threadTitle.textContent = thread.display;
    threadSub.textContent = 'Loading…';
    input.disabled = false;
    sendBtn.disabled = false;
    document.body.classList.add('is-thread');
    renderThreads();
    pull().catch(function (error) { say(explain(error), 'error'); });
    input.focus();
  }

  async function reply(event) {
    event.preventDefault();
    if (busy || !open) return;
    var text = input.value.trim();
    if (!text) return;
    busy = true;
    sendBtn.disabled = true;
    try {
      await api({ action: 'reply', id: open.id, text: text });
      input.value = '';
      await pull();
      await tick();
    } catch (error) {
      say(explain(error), 'error');
    } finally {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  /* ---------- notifications ---------- */

  function b64(value) {
    var pad = '='.repeat((4 - (value.length % 4)) % 4);
    var raw = atob((value + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function toggleNotify() {
    if (busy) return;
    busy = true;
    notifyBtn.disabled = true;
    try {
      if (notifyBtn.getAttribute('aria-pressed') === 'true') {
        var reg0 = await navigator.serviceWorker.ready;
        var sub0 = await reg0.pushManager.getSubscription();
        if (sub0) await api({ action: 'notify', off: true, subscription: sub0.toJSON() });
        notifyBtn.setAttribute('aria-pressed', 'false');
        notifyBtn.textContent = 'Notify me about new messages';
        say('Notifications are off.', '');
      } else {
        if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
          say('This browser cannot show notifications.', 'error');
          return;
        }
        if (Notification.permission === 'default') await Notification.requestPermission();
        if (Notification.permission !== 'granted') { say('Notifications are blocked in this browser.', 'error'); return; }
        var config = await fetch('/api/push-key', { headers: { accept: 'application/json' }, cache: 'no-store' }).then(function (r) { return r.json(); });
        if (!config || typeof config.key !== 'string' || !config.key) throw new Error('push_not_configured');
        await navigator.serviceWorker.register('/sw.js');
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(config.key) });
        await api({ action: 'notify', subscription: sub.toJSON() });
        notifyBtn.setAttribute('aria-pressed', 'true');
        notifyBtn.textContent = 'Notifications on for this device';
        say('This device gets a notification for each new user message.', '');
      }
    } catch (error) {
      say(explain(error), 'error');
    } finally {
      busy = false;
      notifyBtn.disabled = false;
    }
  }

  function start() {
    gateForm.addEventListener('submit', function (event) {
      if (!setupBox.hidden) setup(event); else login(event);
    });
    form.addEventListener('submit', reply);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); reply(event); }
    });
    notifyBtn.addEventListener('click', toggleNotify);
    logoutBtn.addEventListener('click', logout);
    backBtn.addEventListener('click', function () {
      document.body.classList.remove('is-thread');
      open = null;
      renderThreads();
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && session) tick(); });
    window.addEventListener('focus', function () { document.title = 'FitStreak owner chat'; });
    if (session) enter(); else boot();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
