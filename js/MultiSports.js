(function () {
  'use strict';
  /* The multi-sports page reads the same log the app writes and shows every
     category on one page. Physical categories add to the weekly total;
     esports is listed as a sport with its own numbers and never joins that
     total, which is the rule the whole app follows. */
  var ENTRIES = 'fitstreak_entries_v1';
  var GOAL = 'fitstreak_goal_v1';

  var CATEGORIES = [
    { name: 'Walking', icon: 'directions_walk', note: 'Commutes, campus stairs, evening walks' },
    { name: 'Running', icon: 'directions_run', note: 'Runs and interval sessions' },
    { name: 'Cycling', icon: 'directions_bike', note: 'Road, campus and stationary rides' },
    { name: 'Sports', icon: 'sports_basketball', note: 'Cricket, football, badminton, kabaddi' },
    { name: 'Yoga', icon: 'self_improvement', note: 'Asana, mobility and stretching' },
    { name: 'Fitness', icon: 'fitness_center', note: 'Gym, bodyweight and strength work' },
    { name: 'Dance', icon: 'music_note', note: 'Dance practice and routines' },
    { name: 'Esports', icon: 'sports_esports', note: 'Gaming sessions, in their own log', esports: true }
  ];

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function t(text) {
    if (window.FS_UX && window.FS_UX.t) {
      var v = window.FS_UX.t(text);
      if (v && v !== text) return v;
    }
    return text;
  }

  function week() {
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) entries = [];
    var today = new Date();
    var set = {};
    for (var i = 0; i < 7; i++) set[iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i))] = true;
    return entries.filter(function (e) { return e && set[e.date] && Number(e.minutes) > 0; });
  }

  function totals(entries) {
    var out = {};
    CATEGORIES.forEach(function (c) { out[c.name] = { minutes: 0, sessions: 0 }; });
    entries.forEach(function (e) {
      var hit = out[e.activity];
      if (!hit) return;
      hit.minutes += Number(e.minutes || 0);
      hit.sessions += 1;
    });
    return out;
  }

  function card(cat, data, physicalTotal) {
    var mins = data.minutes;
    var share = cat.esports || !physicalTotal ? 0 : Math.round((mins / physicalTotal) * 100);
    var href = '../fitstreak-desktop/FitStreakDashboard.html?log=' + encodeURIComponent(cat.name);
    return '<article class="fs-ms-card' + (cat.esports ? ' is-esports' : '') + '">'
      + window.FS_ICON(window.FS_ICON_NAME(cat.icon), 'fs-ms-icon')
      + '<h4>' + t(cat.name) + '</h4>'
      + '<p class="fs-ms-note">' + t(cat.note) + '</p>'
      + '<p class="fs-ms-figure"><strong>' + mins + '</strong> ' + t('min this week') + '</p>'
      + '<p class="fs-ms-sub">' + data.sessions + ' ' + t(data.sessions === 1 ? 'session' : 'sessions')
      + (cat.esports ? ' · ' + t('tracked, never counted') : (share ? ' · ' + share + '% ' + t('of your week') : '')) + '</p>'
      + '<a class="fs-btn fs-btn-ghost fs-ms-log" href="' + href + '">' + t('Log') + ' ' + t(cat.name) + '</a>'
      + '</article>';
  }

  function render() {
    var entries = week();
    var data = totals(entries);
    var physical = CATEGORIES.filter(function (c) { return !c.esports; })
      .reduce(function (s, c) { return s + data[c.name].minutes; }, 0);
    var esports = data.Esports.minutes;
    var goal = Number(read(GOAL, 300)) || 300;
    var sportsPlayed = CATEGORIES.filter(function (c) { return !c.esports && data[c.name].minutes > 0; }).length;

    var summary = document.getElementById('ms-summary');
    if (summary) {
      summary.innerHTML = '<div class="fs-ms-stat"><strong>' + physical + '</strong><span>' + t('physical minutes') + '</span></div>'
        + '<div class="fs-ms-stat"><strong>' + physical + ' / ' + goal + '</strong><span>' + t('against the weekly goal') + '</span></div>'
        + '<div class="fs-ms-stat"><strong>' + sportsPlayed + '</strong><span>' + t('sports played this week') + '</span></div>'
        + '<div class="fs-ms-stat is-esports"><strong>' + esports + '</strong><span>' + t('esports minutes, tracked and not counted') + '</span></div>';
    }

    var grid = document.getElementById('ms-grid');
    if (grid) {
      grid.innerHTML = CATEGORIES.filter(function (c) { return !c.esports; })
        .map(function (c) { return card(c, data[c.name], physical); }).join('');
    }
    var esp = document.getElementById('ms-esports');
    if (esp) esp.innerHTML = card(CATEGORIES[CATEGORIES.length - 1], data.Esports, physical);
  }

  /* The header carried a theme button with nothing listening to it, so it did
     nothing at all. It now uses the same stored choice as the other pages. */
  function theme() {
    var KEY = 'fitstreak_theme_v1';
    var btn = document.getElementById('theme-toggle-btn');
    var icon = document.getElementById('theme-icon');
    function read2() { try { return JSON.parse(localStorage.getItem(KEY) || '"light"'); } catch (e) { return 'light'; } }
    function apply(mode) {
      var dark = mode === 'dark';
      document.documentElement.classList.toggle('dark', dark);
      if (icon && window.FS_THEME_ICON) window.FS_THEME_ICON(icon, dark);
    }
    apply(read2());
    if (btn) btn.addEventListener('click', function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
      apply(next);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  theme();
  document.addEventListener('fs:language', render);
})();
