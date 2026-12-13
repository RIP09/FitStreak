(function () {
  'use strict';
  /* A scheduler that runs inside the page. Each automation has a local time,
     runs at most once a day, records every run so it can be inspected, and
     fires an in-app alert plus a local notification and a vibration when the
     browser allows them. There is no server: nothing can fire while the page
     is closed, and the card says so. */
  var RUNS = 'fitstreak_auto_runs_v1';
  var LAST = 'fitstreak_auto_last_v1';
  var ENTRIES = 'fitstreak_entries_v1';

  function read(k, fb) { try { var r = localStorage.getItem(k); return r === null ? fb : JSON.parse(r); } catch (e) { return fb; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p || 30); } catch (e) {} }

  function loggedToday() {
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) return false;
    var today = iso(new Date());
    return entries.some(function (e) { return e && e.date === today; });
  }
  function streakNow() {
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) return 0;
    var dates = {};
    entries.forEach(function (e) { if (e && e.activity !== 'Esports') dates[e.date] = true; });
    var d = new Date();
    if (!dates[iso(d)]) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
    var n = 0;
    while (dates[iso(d)]) { n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); }
    return n;
  }

  var AUTOMATIONS = [
    { id: 'morning', hour: 8, minute: 0, days: [0, 1, 2, 3, 4, 5, 6], title: 'Morning nudge',
      message: 'A 20-minute walk now starts the week well.', when: function () { return !loggedToday(); } },
    { id: 'evening', hour: 20, minute: 0, days: [0, 1, 2, 3, 4, 5, 6], title: 'Evening check-in',
      message: 'Nothing logged today. Two minutes of stretching still counts.', when: function () { return !loggedToday(); } },
    { id: 'streak', hour: 21, minute: 30, days: [0, 1, 2, 3, 4, 5, 6], title: 'Streak at risk',
      message: 'Your streak is running. One short session keeps it alive.', when: function () { return streakNow() > 0 && !loggedToday(); } },
    { id: 'weekly', hour: 9, minute: 0, days: [1], title: 'Weekly report',
      message: 'Your week starts here: set the goal you want to hit.', when: function () { return true; } }
  ];

  function record(id, result) {
    var runs = read(RUNS, []);
    if (!Array.isArray(runs)) runs = [];
    runs.unshift({ id: id, at: new Date().toISOString(), result: result });
    write(RUNS, runs.slice(0, 20));
  }

  function alertBox(title, message) {
    var old = document.getElementById('fs-auto-alert');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'fs-auto-alert';
    box.className = 'fs-auto-alert';
    box.setAttribute('role', 'status');
    box.innerHTML = '<strong>' + title + '</strong><span>' + message + '</span>'
      + '<button type="button" aria-label="Dismiss">×</button>';
    document.body.appendChild(box);
    box.querySelector('button').addEventListener('click', function () { box.remove(); });
    setTimeout(function () { if (box.parentNode) box.remove(); }, 12000);
  }

  function fire(auto, reason) {
    alertBox(auto.title, auto.message);
    buzz([30, 50, 30]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(auto.title, { body: auto.message, tag: 'fitstreak-' + auto.id }); } catch (e) {}
    }
    record(auto.id, reason || 'fired');
    paint();
  }

  function check() {
    var now = new Date();
    var last = read(LAST, {});
    if (!last || typeof last !== 'object') last = {};
    var today = iso(now);
    AUTOMATIONS.forEach(function (a) {
      if (a.days.indexOf(now.getDay()) === -1) return;
      var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), a.hour, a.minute, 0);
      if (now < due) return;
      if (last[a.id] === today) return;
      last[a.id] = today;
      write(LAST, last);
      if (!a.when()) { record(a.id, 'skipped: already logged today'); paint(); return; }
      fire(a, 'fired on schedule');
    });
  }

  function paint() {
    var host = document.getElementById('fs-auto-list');
    if (!host) return;
    var last = read(LAST, {});
    var runs = read(RUNS, []);
    if (!Array.isArray(runs)) runs = [];
    host.innerHTML = AUTOMATIONS.map(function (a) {
      var ran = last && last[a.id];
      return '<li class="fs-auto-row"><span class="material-symbols-outlined" aria-hidden="true">' + (ran ? 'check_circle' : 'schedule') + '</span>'
        + '<span class="fs-auto-name">' + a.title + '</span>'
        + '<span class="fs-auto-when">' + String(a.hour).padStart(2, '0') + ':' + String(a.minute).padStart(2, '0')
        + (a.days.length === 7 ? ' daily' : ' Monday') + '</span>'
        + '<span class="fs-auto-state">' + (ran ? 'ran today' : 'waiting') + '</span></li>';
    }).join('');
    var log = document.getElementById('fs-auto-log');
    if (log) {
      log.innerHTML = runs.length
        ? runs.slice(0, 6).map(function (r) {
            var t = new Date(r.at);
            return '<li>' + t.toLocaleString() + ' · ' + r.id + ' · ' + r.result + '</li>';
          }).join('')
        : '<li>No runs yet.</li>';
    }
  }

  function card() {
    var s = document.createElement('section');
    s.id = 'fs-automations';
    s.className = 'fs-card';
    s.innerHTML = '<div class="fs-card-head"><div class="fs-card-head-main">'
      + '<span class="material-symbols-outlined fs-card-icon" aria-hidden="true">bolt</span>'
      + '<div><h2 class="fs-card-title">Automations, on a real clock</h2>'
      + '<p class="fs-card-sub">These checks run inside this page at the times below and each one runs at most once a day. Every run is written to a list you can read. They fire while the page is open; a closed tab cannot wake itself, because there is no server behind this app.</p></div></div></div>'
      + '<ul class="fs-auto-list" id="fs-auto-list"></ul>'
      + '<p class="fs-auto-sub">Last runs</p><ul class="fs-auto-log" id="fs-auto-log"></ul>'
      + '<div class="fs-sensor-actions"><button type="button" class="fs-btn fs-btn-ghost" id="fs-auto-test">Test an alert now</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" id="fs-auto-notify">Allow notifications</button></div>';
    return s;
  }

  function place() {
    if (document.getElementById('fs-automations')) return;
    var anchor = document.getElementById('fs-esp-session') || document.getElementById('esports-panel');
    var node = card();
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(node, anchor.nextSibling);
    else { var main = document.querySelector('main'); if (main) main.appendChild(node); }
    document.getElementById('fs-auto-test').addEventListener('click', function () {
      fire({ id: 'test', title: 'Test alert', message: 'This is what a scheduled alert looks like.' }, 'manual test');
    });
    document.getElementById('fs-auto-notify').addEventListener('click', function () {
      if ('Notification' in window) { try { Notification.requestPermission().then(paint); } catch (e) {} }
    });
    paint();
  }

  window.FS_AUTO = { check: check, fire: fire, automations: AUTOMATIONS, paint: paint };

  function init() { place(); check(); setInterval(check, 60000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
