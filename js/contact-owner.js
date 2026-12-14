(function () {
  'use strict';
  /* Contact the owner: one thread per browser, no login. The thread id and its
     secret live in localStorage; the server only ever sees the secret hashed.
     Messages, edits, deletes and reactions all go through js/chat-ui.js, which
     renders text with textContent so nothing typed here becomes markup. */

  var KEY = 'fitstreak_chat_thread_v1';
  var THEME_KEY = 'fitstreak_theme_v1';
  var POLL_MS = 5000;

  var log = document.getElementById('fs-chat-log');
  var form = document.getElementById('fs-chat-form');
  var input = document.getElementById('fs-chat-input');
  var sendBtn = document.getElementById('fs-chat-send');
  var note = document.getElementById('fs-chat-note');
  var countLine = document.getElementById('fs-chat-count');
  var idLine = document.getElementById('fs-chat-id');
  var stateLine = document.getElementById('fs-chat-state');
  var notifyBtn = document.getElementById('fs-chat-notify');
  var forgetBtn = document.getElementById('fs-chat-forget');
  var presenceLine = document.getElementById('fs-chat-presence');

  var thread = read();
  var timer = null;
  var busy = false;
  var unseen = 0;
  var ui = null;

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

  /* The dot only appears once the server has answered, so it never claims
     "offline" before anything has been checked. */
  function paintPresence(online) {
    if (!presenceLine) return;
    presenceLine.hidden = false;
    presenceLine.setAttribute('data-state', online ? 'online' : 'offline');
    presenceLine.setAttribute('aria-label', online ? 'Owner is online' : 'Owner is offline');
    presenceLine.setAttribute('title', online ? 'Owner is online' : 'Owner is offline');
    var label = presenceLine.querySelector('.fs-presence-text');
    if (label) label.textContent = online ? 'Online' : 'Offline';
  }

  function clearPresence() {
    if (!presenceLine) return;
    presenceLine.hidden = true;
    presenceLine.setAttribute('data-state', 'unknown');
    presenceLine.removeAttribute('aria-label');
    presenceLine.removeAttribute('title');
    var label = presenceLine.querySelector('.fs-presence-text');
    if (label) label.textContent = '';
  }
  function when(iso) {
    return window.FS_CHAT_UI ? window.FS_CHAT_UI.when(iso) : '';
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
    if (code === 'too_many_changes') return 'That is a lot of changes at once. Wait a minute and try again.';
    if (code === 'message_deleted') return 'That message was already deleted.';
    if (code === 'not_your_message') return 'You can only change your own messages.';
    if (code === 'message_not_found') return 'That message is no longer in the thread.';
    if (code === 'invalid_reaction') return 'That reaction is not one of the six FitStreak allows.';
    if (code === 'message_too_long') return 'Messages are limited to 1000 characters. Shorten it and send again.';
    if (code === 'empty_message') return 'Type something first.';
    if (code === 'chat_unavailable' || code === 'request_failed') return 'The chat server is not reachable right now. Nothing was sent. Try again in a minute.';
    if (code === 'too_many_threads_from_this_network') return 'Too many threads were opened from this network in the last hour. Try again later.';
    if (code === 'chat_full') return 'The chat is full at the moment. Try again later.';
    if (code === 'thread_not_found' || code === 'thread_mismatch') return 'This browser no longer matches the thread. Delete the thread to start a new one.';
    if (code === 'invalid_subscription') return 'This browser could not register for notifications.';
    return 'Something went wrong. Try again.';
  }

  function ring(count) {
    unseen += count;
    document.title = '(' + unseen + ') FitStreak — Contact the owner';
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('FitStreak owner replied', {
          body: 'Open the thread to read the reply.',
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

  function messageUI() {
    if (ui) return ui;
    ui = window.FS_CHAT_UI.create({
      log: log,
      side: 'user',
      act: function (action, payload) {
        return api(Object.assign({ action: action, threadId: thread.id, token: thread.token }, payload));
      },
      onError: function (error) { setNote(explain(error)); },
      onCount: function (count) {
        if (!countLine) return;
        countLine.hidden = count < 1;
        countLine.textContent = count + (count === 1 ? ' message' : ' messages') + ' · the last 300 are kept';
      }
    });
    return ui;
  }

  async function poll() {
    if (!thread || busy) return;
    try {
      var messages = messageUI();
      var data = await api({
        action: 'poll',
        threadId: thread.id,
        token: thread.token,
        after: messages.lastSeq(),
        rev: messages.rev()
      });
      setState('Live', 'live');
      setNote('');
      var replies = (data.messages || []).filter(function (m) { return m.f === 'owner'; }).length;
      messages.hydrate(data);
      if (typeof data.display === 'string') {
        thread.display = data.display;
        idLine.textContent = 'Thread ' + data.display;
      }
      paintNotify(Boolean(data.notify));
      if (typeof data.online === 'boolean') paintPresence(data.online);
      if (replies && (document.hidden || !document.hasFocus())) ring(replies);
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
      busy = false;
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
      write(null);
      messageUI().clear();
      var fresh = document.createElement('li');
      fresh.className = 'fs-chat-empty';
      fresh.textContent = 'Thread deleted. Send a message to start a new one.';
      log.appendChild(fresh);
      if (countLine) countLine.hidden = true;
      paintNotify(false);
      clearPresence();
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
