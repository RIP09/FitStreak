(function () {
  'use strict';
  /* Contact the owner: one thread per browser, no login. The thread id and its
     secret live in localStorage; the server only ever sees the secret hashed.
     Messages are rendered with textContent, so nothing typed here is markup. */

  var KEY = 'fitstreak_chat_thread_v1';
  var THEME_KEY = 'fitstreak_theme_v1';
  var POLL_MS = 5000;

  var log = document.getElementById('fs-chat-log');
  var empty = document.getElementById('fs-chat-empty');
  var form = document.getElementById('fs-chat-form');
  var input = document.getElementById('fs-chat-input');
  var sendBtn = document.getElementById('fs-chat-send');
  var note = document.getElementById('fs-chat-note');
  var countLine = document.getElementById('fs-chat-count');
  var idLine = document.getElementById('fs-chat-id');
  var stateLine = document.getElementById('fs-chat-state');
  var notifyBtn = document.getElementById('fs-chat-notify');
  var forgetBtn = document.getElementById('fs-chat-forget');

  var thread = read();
  var lastSeq = 0;
  var timer = null;
  var busy = false;
  var unseen = 0;

  function read() {
    try {
      var value = JSON.parse(localStorage.getItem(KEY));
      return value && typeof value.id === 'string' && typeof value.token === 'string' ? value : null;
    } catch (e) { return null; }
  }
  function write(value) {
    try {
      if (value) localStorage.setItem(KEY, JSON.stringify(value));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function setState(text, state) {
    if (!stateLine) return;
    stateLine.textContent = text;
    stateLine.setAttribute('data-state', state || 'idle');
  }
  function setNote(text, tone) {
    if (!note) return;
    note.hidden = !text;
    note.textContent = text || '';
    note.setAttribute('data-tone', tone || '');
  }
  function preview(text) {
    return String(text).replace(/\s+/g, ' ').trim().slice(0, 90);
  }
  function when(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var today = new Date();
    var sameDay = date.toDateString() === today.toDateString();
    try {
      return sameDay
        ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  async function api(body) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;
    var options = { method: 'POST', headers: { 'Content-Type': 'application/json', accept: 'application/json' }, cache: 'no-store' };
    if (controller) options.signal = controller.signal;
    options.body = JSON.stringify(body);
    try {
      var res = await fetch('/api/chat', options);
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
    if (code === 'too_many_messages') return 'That is a lot of messages in a minute. Wait a moment, then send again.';
    if (code === 'message_too_long') return 'Messages are limited to 1000 characters. Shorten it and send again.';
    if (code === 'empty_message') return 'Type something first.';
    if (code === 'chat_unavailable' || code === 'request_failed') return 'The chat server is not reachable right now. Nothing was sent. Try again in a minute.';
    if (code === 'too_many_threads_from_this_network') return 'Too many threads were opened from this network in the last hour. Try again later.';
    if (code === 'chat_full') return 'The chat is full at the moment. Try again later.';
    if (code === 'thread_not_found' || code === 'thread_mismatch') return 'This browser no longer matches the thread. Delete the thread to start a new one.';
    if (code === 'invalid_subscription') return 'This browser could not register for notifications.';
    return 'Something went wrong. Try again.';
  }

  function bubble(message) {
    var item = document.createElement('li');
    item.className = 'fs-chat-msg ' + (message.f === 'owner' ? 'fs-chat-msg--theirs' : 'fs-chat-msg--mine');
    var body = document.createElement('p');
    body.className = 'fs-chat-bubble';
    body.textContent = message.t;
    var meta = document.createElement('span');
    meta.className = 'fs-chat-meta';
    meta.textContent = (message.f === 'owner' ? 'Owner · ' : 'You · ') + when(message.at);
    item.appendChild(body);
    item.appendChild(meta);
    return item;
  }

  function nearBottom() {
    return log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  }

  function append(messages) {
    var stick = nearBottom();
    var added = 0;
    messages.forEach(function (message) {
      if (!message || typeof message.seq !== 'number' || message.seq <= lastSeq) return;
      lastSeq = message.seq;
      log.appendChild(bubble(message));
      added++;
    });
    if (!added) return;
    if (empty && empty.parentNode) empty.remove();
    if (stick) log.scrollTop = log.scrollHeight;
    var replies = messages.filter(function (m) { return m.f === 'owner'; }).length;
    if (replies && (document.hidden || !document.hasFocus())) ring(replies);
  }

  function ring(count) {
    unseen += count;
    document.title = '(' + unseen + ') FitStreak — Contact the owner';
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        var last = log.querySelector('.fs-chat-msg--theirs .fs-chat-bubble');
        new Notification('FitStreak owner replied', {
          body: last ? preview(last.textContent) : 'Open the thread to read the reply.',
          icon: '/assets/logo.png',
          tag: 'fitstreak-chat'
        });
      }
    } catch (e) {}
  }

  function clearUnseen() {
    unseen = 0;
    document.title = 'FitStreak — Contact the Owner | Live Chat';
  }

  function showThread() {
    if (!thread) {
      idLine.textContent = 'No thread yet';
      if (notifyBtn) notifyBtn.disabled = true;
      if (forgetBtn) forgetBtn.disabled = true;
      setState('Ready', 'idle');
      return;
    }
    idLine.textContent = 'Thread ' + (thread.display || 'FS-' + thread.id.slice(0, 6).toUpperCase());
    if (notifyBtn) notifyBtn.disabled = false;
    if (forgetBtn) forgetBtn.disabled = false;
  }

  function paintNotify(on) {
    if (!notifyBtn) return;
    notifyBtn.textContent = on ? 'Reply notifications on' : 'Notify me about replies';
    notifyBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  async function ensureThread() {
    if (thread) return thread;
    var created = await api({ action: 'start' });
    thread = { id: created.threadId, token: created.token, display: created.display };
    write(thread);
    showThread();
    return thread;
  }

  async function poll() {
    if (!thread || busy) return;
    try {
      var data = await api({ action: 'poll', threadId: thread.id, token: thread.token, after: lastSeq });
      setState('Live', 'live');
      setNote('');
      append(data.messages || []);
      if (typeof data.display === 'string') {
        thread.display = data.display;
        idLine.textContent = 'Thread ' + data.display;
      }
      paintNotify(Boolean(data.notify));
      if (countLine) {
        var count = data.count || 0;
        countLine.hidden = count < 1;
        countLine.textContent = count + (count === 1 ? ' message' : ' messages') + ' · the last 300 are kept';
      }
    } catch (error) {
      setState('Offline', 'offline');
      setNote(explain(error));
    }
  }

  function loop() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (!document.hidden) poll();
    }, POLL_MS);
  }

  async function send(event) {
    event.preventDefault();
    if (busy) return;
    var text = input.value.trim();
    if (!text) { setNote('Type something first.'); return; }
    if (text.length > 1000) { setNote('Messages are limited to 1000 characters.'); return; }
    busy = true;
    sendBtn.disabled = true;
    setNote('Sending…');
    try {
      await ensureThread();
      await api({ action: 'send', threadId: thread.id, token: thread.token, text: text });
      input.value = '';
      setNote('');
      await poll();
    } catch (error) {
      setNote(explain(error));
    } finally {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  function b64(value) {
    var pad = '='.repeat((4 - (value.length % 4)) % 4);
    var raw = atob((value + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function notifyOn() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setNote('This browser cannot show notifications. Replies still appear in this thread.');
      return;
    }
    if (Notification.permission === 'default') await Notification.requestPermission();
    if (Notification.permission !== 'granted') {
      setNote('Notifications are blocked in this browser. Replies still appear in this thread.');
      return;
    }
    var config = await fetch('/api/push-key', { headers: { accept: 'application/json' }, cache: 'no-store' }).then(function (r) { return r.json(); });
    if (!config || typeof config.key !== 'string' || !config.key) throw new Error('push_not_configured');
    await navigator.serviceWorker.register('/sw.js');
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(config.key) });
    await api({ action: 'notify', threadId: thread.id, token: thread.token, subscription: sub.toJSON() });
    paintNotify(true);
    setNote('Reply notifications are on for this browser.', 'ok');
  }

  async function toggleNotify() {
    if (!thread || busy) return;
    busy = true;
    notifyBtn.disabled = true;
    try {
      if (notifyBtn.getAttribute('aria-pressed') === 'true') {
        await api({ action: 'notify', threadId: thread.id, token: thread.token, off: true });
        paintNotify(false);
        setNote('Reply notifications are off.', 'ok');
      } else {
        await notifyOn();
      }
    } catch (error) {
      setNote(explain(error));
    } finally {
      busy = false;
      notifyBtn.disabled = false;
    }
  }

  async function forget() {
    if (!thread || busy) return;
    if (!window.confirm('Delete this thread and its messages? The owner will no longer see it, and a new thread ID starts next time.')) return;
    busy = true;
    try {
      await api({ action: 'delete', threadId: thread.id, token: thread.token });
    } catch (error) {
      setNote(explain(error));
    } finally {
      thread = null;
      lastSeq = 0;
      write(null);
      log.innerHTML = '';
      var fresh = document.createElement('li');
      fresh.className = 'fs-chat-empty';
      fresh.id = 'fs-chat-empty';
      fresh.textContent = 'Thread deleted. Send a message to start a new one.';
      log.appendChild(fresh);
      empty = fresh;
      if (countLine) countLine.hidden = true;
      paintNotify(false);
      showThread();
      busy = false;
    }
  }

  /* ---- theme, same key and behaviour as the rest of the site ---- */
  function theme() {
    var btn = document.getElementById('theme-toggle-btn');
    var icon = document.getElementById('theme-icon');
    function apply(mode) {
      var dark = mode === 'dark';
      document.documentElement.classList.toggle('dark', dark);
      if (icon && window.FS_THEME_ICON) window.FS_THEME_ICON(icon, dark);
    }
    var stored = 'light';
    try { stored = JSON.parse(localStorage.getItem(THEME_KEY) || '"light"'); } catch (e) { stored = 'light'; }
    apply(stored);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, JSON.stringify(next)); } catch (e) {}
      apply(next);
    });
  }

  function start() {
    theme();
    showThread();
    if (form) form.addEventListener('submit', send);
    if (input) input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(event); }
    });
    if (notifyBtn) notifyBtn.addEventListener('click', toggleNotify);
    if (forgetBtn) forgetBtn.addEventListener('click', forget);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { clearUnseen(); poll(); }
    });
    window.addEventListener('focus', clearUnseen);
    if (thread) poll();
    else setState('Ready', 'idle');
    loop();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
