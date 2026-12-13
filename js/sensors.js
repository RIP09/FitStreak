(function () {
  'use strict';
  /* FitStreak device features: what a browser-only app can really use, and
     what it cannot. Everything here stays on the device.
       - Motion: DeviceMotionEvent drives an estimated step count.
       - Location: watchPosition measures walk distance between GPS fixes.
       - Wake lock: keeps the screen on while a walk is being recorded.
       - Vibration: short haptic confirmation when a session is saved.
       - Notifications: a local notification when the weekly goal is reached
         (only while the page is open; the evening reminder is separate).
       - Share sheet: used by the share card.
     Nothing is uploaded. Where a browser or device cannot do something, the
     row says so instead of pretending. */

  var ENTRIES = 'fitstreak_entries_v1';
  var GOAL = 'fitstreak_goal_v1';
  var NOTIFY = 'fitstreak_notify_goal_v1';

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function label(key, fallback) {
    if (window.FS_UX && window.FS_UX.t) {
      var v = window.FS_UX.t(key);
      if (v && v !== key) return v;
    }
    return fallback;
  }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------------- capability detection ---------------- */
  function caps() {
    return {
      motion: typeof window.DeviceMotionEvent !== 'undefined',
      motionNeedsPermission: typeof window.DeviceMotionEvent !== 'undefined'
        && typeof window.DeviceMotionEvent.requestPermission === 'function',
      geo: 'geolocation' in navigator,
      wake: 'wakeLock' in navigator && typeof navigator.wakeLock.request === 'function',
      vibrate: typeof navigator.vibrate === 'function',
      notify: 'Notification' in window,
      share: typeof navigator.share === 'function'
    };
  }

  /* Live permission state, read only: the Permissions API reports what the
     browser already knows and never triggers a prompt. */
  var permState = { geolocation: 'unknown', notifications: 'unknown' };
  function readPermissions() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(permState);
    var names = ['geolocation'];
    return Promise.all(names.map(function (n) {
      return navigator.permissions.query({ name: n }).then(function (st) {
        permState[n] = st.state;
        st.onchange = function () { permState[n] = st.state; paintRows(); };
      }).catch(function () {});
    })).then(function () {
      if ('Notification' in window) permState.notifications = Notification.permission === 'granted' ? 'granted' : (Notification.permission === 'denied' ? 'denied' : 'prompt');
      return permState;
    });
  }

  function permWord(state) {
    if (state === 'granted') return 'allowed';
    if (state === 'denied') return 'blocked, see the note below';
    if (state === 'prompt') return 'not asked yet, asks when you start';
    return 'asks when you start';
  }

  function paintRows() {
    var host = document.querySelector('#fs-sensors .fs-sensor-list');
    if (!host) return;
    host.innerHTML = rows(caps()).map(function (r) {
      return '<li class="fs-sensor-row' + (r[1] ? ' is-on' : '') + '">'
        + '<span class="material-symbols-outlined" aria-hidden="true">' + (r[1] ? 'check_circle' : 'remove_circle') + '</span>'
        + '<span class="fs-sensor-name">' + label(r[0], r[0]) + '</span>'
        + '<span class="fs-sensor-state">' + r[2] + '</span></li>';
    }).join('');
    var note = document.getElementById('fs-sensor-perm-note');
    if (!note) return;
    var blocked = [];
    if (permState.geolocation === 'denied') blocked.push('location');
    if (permState.notifications === 'denied') blocked.push('notifications');
    if (blocked.length) {
      note.hidden = false;
      note.textContent = 'Blocked for this site: ' + blocked.join(' and ') + '. A page cannot ask again, so nothing will prompt you. To turn them back on, open this site\'s settings from the padlock next to the address and allow them, then reload. Logging a walk by hand works without either.';
    } else {
      note.hidden = true;
      note.textContent = '';
    }
  }

  function rows(c) {
    var out = [
      ['Motion sensor', c.motion, c.motion ? (c.motionNeedsPermission ? 'needs a tap to allow' : 'ready') : 'not available here'],
      ['Location (GPS)', c.geo, c.geo ? permWord(permState.geolocation) : 'not available here'],
      ['Keep screen awake', c.wake, c.wake ? 'ready' : 'not available here'],
      ['Vibration', c.vibrate, c.vibrate ? 'ready' : 'not available here'],
      ['Notifications', c.notify, c.notify ? (permState.notifications === 'granted' ? 'allowed, only while this page is open' : (permState.notifications === 'denied' ? 'blocked, see the note below' : 'asks when you turn it on')) : 'not available here'],
      ['Share sheet', c.share, c.share ? 'ready' : 'uses download instead'],
      ['Camera', false, 'not used: nothing in the app needs a photo']
    ];
    return out;
  }

  /* ---------------- haptics ---------------- */
  function buzz(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern || 24); } catch (e) {}
  }

  /* ---------------- notifications ---------------- */
  function maybeNotifyGoal(goal, weekMinutes) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (!read(NOTIFY, false)) return;
    if (weekMinutes < goal) return;
    try {
      new Notification('Weekly goal reached', {
        body: 'You have logged ' + weekMinutes + ' active minutes this week. FitStreak',
        tag: 'fitstreak-goal',
        silent: false
      });
    } catch (e) {}
  }

  function weekMinutes() {
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) return 0;
    var today = new Date();
    var set = {};
    for (var i = 0; i < 7; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      set[iso(d)] = true;
    }
    return entries.filter(function (e) { return e && e.activity !== 'Esports' && set[e.date]; })
      .reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
  }

  /* ---------------- walk session ---------------- */
  var session = null;

  function haversine(a, b) {
    var R = 6371000;
    var toRad = function (v) { return v * Math.PI / 180; };
    var dLat = toRad(b.lat - a.lat);
    var dLon = toRad(b.lon - a.lon);
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2)
      + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }

  function startWalk(onUpdate) {
    var state = {
      startedAt: Date.now(),
      distance: 0,
      last: null,
      steps: 0,
      lastPeak: 0,
      wakeLock: null,
      watchId: null,
      motionHandler: null,
      note: []
    };
    session = state;

    if ('geolocation' in navigator) {
      try {
        state.watchId = navigator.geolocation.watchPosition(function (pos) {
          var p = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
          if (p.acc && p.acc > 35) return;
          if (state.last) {
            var d = haversine(state.last, p);
            if (d > 0.5 && d < 120) state.distance += d;
          }
          state.last = p;
          onUpdate(state);
        }, function (err) {
          state.note.push('location ' + (err && err.code === 1 ? 'permission denied' : 'unavailable'));
          onUpdate(state);
        }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 });
      } catch (e) { state.note.push('location unavailable'); }
    } else {
      state.note.push('location unavailable');
    }

    if (typeof window.DeviceMotionEvent !== 'undefined') {
      var handler = function (ev) {
        var a = ev.accelerationIncludingGravity;
        if (!a || a.x == null) return;
        var mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
        var now = Date.now();
        if (mag > 12.2 && now - state.lastPeak > 280) {
          state.steps++;
          state.lastPeak = now;
          onUpdate(state);
        }
      };
      state.motionHandler = handler;
      try { window.addEventListener('devicemotion', handler); } catch (e) {}
    } else {
      state.note.push('motion sensor unavailable');
    }

    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(function (lock) {
        state.wakeLock = lock;
        onUpdate(state);
      }).catch(function () { state.note.push('screen wake lock refused'); });
    }
    buzz([18, 40, 18]);
    return state;
  }

  function stopWalk() {
    var state = session;
    if (!state) return null;
    session = null;
    if (state.watchId != null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(state.watchId); } catch (e) {}
    }
    if (state.motionHandler) {
      try { window.removeEventListener('devicemotion', state.motionHandler); } catch (e) {}
    }
    if (state.wakeLock && state.wakeLock.release) {
      try { state.wakeLock.release(); } catch (e) {}
    }
    var minutes = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
    var detail = 'Walk tracked on this device';
    if (state.distance > 20) detail += ' - ' + (state.distance / 1000).toFixed(2) + ' km by GPS';
    if (state.steps > 0) detail += ' - about ' + state.steps + ' step' + (state.steps === 1 ? '' : 's') + ' from the motion sensor';
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) entries = [];
    entries.unshift({
      id: 'e_walk_' + Date.now(),
      date: iso(new Date()),
      activity: 'Walking',
      detail: detail,
      minutes: minutes,
      energy: 4
    });
    write(ENTRIES, entries);
    write('fitstreak_demo_v1', false);
    buzz(60);
    var goal = Number(read(GOAL, 300)) || 300;
    maybeNotifyGoal(goal, weekMinutes());
    return { minutes: minutes, distance: state.distance, steps: state.steps, note: state.note };
  }

  /* ---------------- UI ---------------- */
  function card() {
    var c = caps();
    var el = document.createElement('section');
    el.id = 'fs-sensors';
    el.className = 'fs-card fs-sensors';
    el.innerHTML = '<div class="fs-card-head"><div class="fs-card-head-main">'
      + '<span class="material-symbols-outlined fs-card-icon" aria-hidden="true">sensors</span>'
      + '<div><h2 class="fs-card-title">' + label('Device sensors', 'Device sensors') + '</h2>'
      + '<p class="fs-card-sub">' + label('Device sensors sub', 'A walk can be measured with the phone itself: distance from GPS, steps from the motion sensor. Everything is calculated here and saved in this browser. Nothing is uploaded.') + '</p></div></div></div>'
      + '<ul class="fs-sensor-list">'
      + rows(c).map(function (r) {
        return '<li class="fs-sensor-row' + (r[1] ? ' is-on' : '') + '">'
          + '<span class="material-symbols-outlined" aria-hidden="true">' + (r[1] ? 'check_circle' : 'remove_circle') + '</span>'
          + '<span class="fs-sensor-name">' + label(r[0], r[0]) + '</span>'
          + '<span class="fs-sensor-state">' + r[2] + '</span></li>';
      }).join('')
      + '</ul>'
      + '<div class="fs-sensor-walk">'
      + '<p class="fs-sensor-readout" id="fs-walk-readout">' + label('Walk readout idle', 'No walk running. Start one to measure it with this device.') + '</p>'
      + '<div class="fs-sensor-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-walk-start>' + label('Start walk', 'Start walk') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-walk-stop hidden>' + label('Stop and save', 'Stop and save') + '</button>'
      + '<label class="fs-sensor-check"><input type="checkbox" data-notify-toggle' + (read(NOTIFY, false) ? ' checked' : '') + '> ' + label('Notify on goal', 'Notify me when the weekly goal is reached') + '</label>'
      + '</div>'
      + '<p class="fs-sensor-notice" id="fs-sensor-perm-note" hidden></p>'
      + '<p class="fs-sensor-note">' + label('Sensor note', 'Steps are estimated from the motion sensor, not read from a step counter. Goal notifications only run while this page is open. The optional evening reminder is separate. On a laptop the motion and location rows will usually be unavailable, and the card says so.') + '</p>'
      + '</div>';

    var readout = el.querySelector('#fs-walk-readout');
    var startBtn = el.querySelector('[data-walk-start]');
    var stopBtn = el.querySelector('[data-walk-stop]');
    var notifyToggle = el.querySelector('[data-notify-toggle]');
    readPermissions().then(function () { paintRows(); });

    function paint(state) {
      var secs = Math.round((Date.now() - state.startedAt) / 1000);
      var mm = Math.floor(secs / 60);
      var ss = String(secs % 60).padStart(2, '0');
      readout.textContent = mm + ':' + ss + ' elapsed · ' + (state.distance / 1000).toFixed(2) + ' km · about ' + state.steps + ' step' + (state.steps === 1 ? '' : 's')
        + (state.note.length ? ' · ' + state.note.join(', ') : '');
    }

    var timer = null;
    startBtn.addEventListener('click', function () {
      startBtn.hidden = true;
      stopBtn.hidden = false;
      startWalk(function (state) { paint(state); });
      paint(session);
      timer = setInterval(function () { if (session) paint(session); }, 1000);
    });
    stopBtn.addEventListener('click', function () {
      clearInterval(timer);
      var res = stopWalk();
      stopBtn.hidden = true;
      startBtn.hidden = false;
      if (res) {
        readout.textContent = label('Walk saved', 'Saved') + ': ' + res.minutes + ' min · ' + (res.distance / 1000).toFixed(2) + ' km · about ' + res.steps + ' step' + (res.steps === 1 ? '' : 's') + '.';
        setTimeout(function () { window.location.reload(); }, 1400);
      }
    });
    readPermissions().then(paintRows);
    notifyToggle.addEventListener('change', function () {
      var on = notifyToggle.checked;
      write(NOTIFY, on);
      if (on && 'Notification' in window && Notification.permission !== 'granted') {
        try { Notification.requestPermission(); } catch (e) {}
      }
    });
    return el;
  }

  function place() {
    if (document.getElementById('fs-sensors')) return;
    var main = document.querySelector('main');
    if (!main) return;
    var anchor = document.getElementById('esports-panel')
      || document.getElementById('m-challenges-list')
      || document.getElementById('campus-challenges-grid');
    var node = card();
    var target = anchor && anchor.closest('section, article');
    if (target && target.parentNode) target.parentNode.insertBefore(node, target.nextSibling);
    else main.appendChild(node);
  }

  /* Any page that saves a session gets the haptic tap: the log form on both
     layouts submits through a click on its save button. */
  function bindHaptics() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('#save-entry-btn, [data-challenge-id], [data-share-do], [data-mplan], #m-save-entry-btn') : null;
      if (t) buzz(18);
    }, true);
  }

  window.FS_SENSORS = {
    caps: caps,
    startWalk: startWalk,
    stopWalk: stopWalk,
    buzz: buzz,
    refresh: place
  };

  function init() { bindHaptics(); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Esports session card. A gaming session is not physical activity, so this
   card never touches the fitness numbers: it times the session, keeps the
   screen awake while it runs, watches how long the person has been sitting,
   and nudges a break. A break is only a nudge: nothing is logged as movement
   unless the person logs it themselves. */
(function () {
  'use strict';
  var ENTRIES = 'fitstreak_entries_v1';
  var BREAK_MIN = 'fitstreak_break_min_v1';
  var DEFAULT_BREAK = 45;

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p || 24); } catch (e) {} }

  var session = null;

  function breakMinutes() {
    var v = Number(read(BREAK_MIN, DEFAULT_BREAK));
    return v >= 5 && v <= 180 ? v : DEFAULT_BREAK;
  }

  function el(id) { return document.getElementById(id); }

  function paint() {
    var out = el('fs-esp-readout');
    if (!out) return;
    if (!session) { out.textContent = 'No session running.'; return; }
    var secs = Math.round((Date.now() - session.startedAt) / 1000);
    var sitting = Math.round((Date.now() - session.lastBreak) / 60000);
    out.textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
      + ' played · sitting ' + sitting + ' min · ' + session.breaks + ' break' + (session.breaks === 1 ? '' : 's')
      + (session.wakeLock ? ' · screen kept awake' : '');
  }

  function remind() {
    var box = el('fs-esp-break');
    if (!box) return;
    box.hidden = false;
    box.textContent = 'You have been sitting for about ' + breakMinutes()
      + ' minutes. Stand up and stretch for two minutes. This is a nudge only: no activity is added to your log unless you log it yourself.';
    buzz([40, 60, 40]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Time to stand up', { body: 'About ' + breakMinutes() + ' minutes sitting. A short stretch now, then back to the game.', tag: 'fitstreak-break' });
      } catch (e) {}
    }
  }

  function tick() {
    if (!session) return;
    var sinceBreak = Date.now() - session.lastBreak;
    if (sinceBreak >= breakMinutes() * 60000 && !session.reminded) {
      session.reminded = true;
      session.lastBreak = Date.now();
      session.breaks += 1;
      remind();
    }
    paint();
  }

  function start() {
    if (session) return session;
    session = { startedAt: Date.now(), lastBreak: Date.now(), breaks: 0, reminded: false, wakeLock: null };
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(function (lock) { session.wakeLock = lock; paint(); }).catch(function () {});
    }
    session.timer = setInterval(tick, 1000);
    buzz(18);
    paint();
    var btn = el('fs-esp-start'), stop = el('fs-esp-stop');
    if (btn) btn.hidden = true;
    if (stop) stop.hidden = false;
    return session;
  }

  function stop() {
    if (!session) return null;
    var s = session;
    session = null;
    clearInterval(s.timer);
    if (s.wakeLock && s.wakeLock.release) { try { s.wakeLock.release(); } catch (e) {} }
    var minutes = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) entries = [];
    entries.unshift({
      id: 'e_esp_' + Date.now(),
      date: iso(new Date()),
      activity: 'Esports',
      detail: 'Gaming session timed on this device - ' + minutes + ' min, ' + s.breaks + ' break' + (s.breaks === 1 ? '' : 's'),
      minutes: minutes,
      energy: 3
    });
    write(ENTRIES, entries);
    buzz(60);
    var btn = el('fs-esp-start'), st = el('fs-esp-stop'), box = el('fs-esp-break');
    if (btn) btn.hidden = false;
    if (st) st.hidden = true;
    if (box) box.hidden = true;
    var out = el('fs-esp-readout');
    if (out) out.textContent = 'Saved an esports session of ' + minutes + ' min. Tracked, not counted: your physical minutes did not change.';
    return { minutes: minutes, breaks: s.breaks };
  }

  function card() {
    var c = document.createElement('section');
    c.id = 'fs-esp-session';
    c.className = 'fs-card';
    c.innerHTML = '<div class="fs-card-head"><div class="fs-card-head-main">'
      + '<span class="material-symbols-outlined fs-card-icon" aria-hidden="true">sports_esports</span>'
      + '<div><h2 class="fs-card-title">Gaming session timer</h2>'
      + '<p class="fs-card-sub">Times the session, keeps the screen awake while it runs, and nudges a stretch break after a long stretch of sitting. It reads the clock and the screen wake lock only. An esports session stays tracked and never counted, so nothing here adds physical minutes.</p></div></div></div>'
      + '<p class="fs-sensor-readout" id="fs-esp-readout">No session running.</p>'
      + '<div class="fs-sensor-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" id="fs-esp-start">Start session</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" id="fs-esp-stop" hidden>Stop and save</button>'
      + '<label class="fs-sensor-check">Break reminder after <input type="number" min="5" max="180" step="5" value="' + breakMinutes() + '" id="fs-esp-break-min" style="width:64px"> min</label>'
      + '</div>'
      + '<p class="fs-esp-break" id="fs-esp-break" hidden></p>'
      + '<p class="fs-sensor-note">Sitting time is counted from the clock, not measured by a sensor. A break reminder never logs activity: if you want the stretch to count, log it yourself.</p>';
    return c;
  }

  function place() {
    if (el('fs-esp-session')) return;
    var host = el('esports-panel');
    var node = card();
    if (host && host.parentNode) host.parentNode.insertBefore(node, host.nextSibling);
    else {
      var main = document.querySelector('main');
      if (main) main.appendChild(node);
    }
    el('fs-esp-start').addEventListener('click', function () { start(); });
    el('fs-esp-stop').addEventListener('click', function () { stop(); });
    el('fs-esp-break-min').addEventListener('change', function (e) {
      var v = Number(e.target.value);
      if (v >= 5 && v <= 180) write(BREAK_MIN, v);
    });
  }

  window.FS_ESPORTS = { start: start, stop: stop, tick: tick, session: function () { return session; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
  else place();
})();
