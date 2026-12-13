(function () {
  'use strict';
  /* FitStreak admin console. Browser-local by design: it administers the
     activity dataset stored in this browser, because this build has no server
     and no accounts. Every action is written to a local audit log. */

  const K = {
    entries: 'fitstreak_entries_v1',
    goal: 'fitstreak_goal_v1',
    demo: 'fitstreak_demo_v1',
    exam: 'fitstreak_exam_mode_v1',
    challenges: 'fitstreak_challenges_v1',
    hydration: 'fitstreak_hydration_v1',
    theme: 'fitstreak_theme_v1',
    log: 'fitstreak_admin_log_v1'
  };
  const CATEGORIES = ['Walking', 'Cycling', 'Sports', 'Esports', 'Running', 'Yoga', 'Fitness', 'Dance'];
  const NON_PHYSICAL = ['Esports'];

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function toISODate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const todayISO = toISODate(new Date());

  function entries() {
    const list = read(K.entries, []);
    return Array.isArray(list) ? list : [];
  }
  function saveEntries(list) { write(K.entries, list); }
  function isPhysical(e) { return NON_PHYSICAL.indexOf(e.activity) === -1; }
  function minutesOf(e) { return Number(e.minutes) || 0; }

  function logAction(action, detail) {
    const log = read(K.log, []);
    const list = Array.isArray(log) ? log : [];
    list.unshift({ ts: new Date().toISOString(), action: action, detail: detail || '' });
    write(K.log, list.slice(0, 200));
  }

  function setStatus(el, text, ok) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.className = 'fs-note' + (ok === false ? ' fs-note--warn' : '');
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- theme ---------------- */
  const themeBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  function applyTheme(mode) {
    const dark = mode === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    if (themeIcon) themeIcon.textContent = dark ? 'light_mode' : 'dark_mode';
  }
  applyTheme(read(K.theme, 'light'));
  if (themeBtn) themeBtn.addEventListener('click', function () {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    write(K.theme, next);
    applyTheme(next);
  });

  /* ---------------- tabs ---------------- */
  document.querySelectorAll('.fs-admin-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.getAttribute('data-admin-tab');
      document.querySelectorAll('.fs-admin-tab').forEach(function (b) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('.fs-admin-panel').forEach(function (p) {
        p.hidden = p.id !== 'admin-panel-' + target;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ---------------- overview ---------------- */
  function shortDate(iso) {
    const parts = String(iso).split('-');
    if (parts.length !== 3) return String(iso);
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function renderStats() {
    const list = entries();
    const physical = list.filter(isPhysical);
    const esports = list.filter(function (e) { return !isPhysical(e); });
    const week = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      week[toISODate(d)] = true;
    }
    const weekPhysical = physical.filter(function (e) { return week[e.date]; });
    const weekMinutes = weekPhysical.reduce(function (s, e) { return s + minutesOf(e); }, 0);
    const activeDays = new Set(weekPhysical.map(function (e) { return e.date; })).size;
    const goal = Number(read(K.goal, 300)) || 300;
    const demo = Boolean(read(K.demo, false));
    let bytes = 0;
    try { bytes = (localStorage.getItem(K.entries) || '').length + (localStorage.getItem(K.goal) || '').length; } catch (e) {}
    const dates = list.map(function (e) { return e.date; }).sort();
    const tiles = [
      { l: 'Records', v: String(list.length), n: physical.length + ' physical · ' + esports.length + ' esports' },
      { l: 'This week', v: weekMinutes + ' min', n: activeDays + ' of 7 active days' },
      { l: 'Weekly goal', v: goal + ' min', n: weekMinutes >= goal ? 'Goal reached' : (goal - weekMinutes) + ' min short' },
      { l: 'Data source', v: demo ? 'Demo week' : (list.length ? 'Real entries' : 'Empty'), n: demo ? 'Sample data loaded' : 'Nothing pre-filled' },
      { l: 'Date range', v: dates.length ? shortDate(dates[0]) + ' → ' + shortDate(dates[dates.length - 1]) : '—', n: dates.length ? 'oldest to newest' : 'no records yet' },
      { l: 'Stored size', v: (bytes / 1024).toFixed(1) + ' KB', n: 'local storage, this browser' }
    ];
    const el = document.getElementById('admin-stats');
    if (el) el.innerHTML = tiles.map(function (t) {
      return '<div class="fs-stat"><span class="fs-stat-label">' + t.l + '</span><span class="fs-stat-value">' + escapeHTML(t.v) + '</span><span class="fs-stat-note">' + escapeHTML(t.n) + '</span></div>';
    }).join('');
  }

  function healthChecks() {
    const list = entries();
    const badMinutes = list.filter(function (e) { return !Number.isFinite(Number(e.minutes)) || Number(e.minutes) <= 0; });
    const future = list.filter(function (e) { return String(e.date) > todayISO; });
    const unknown = list.filter(function (e) { return CATEGORIES.indexOf(e.activity) === -1 && !(e.activity && e.activity.length); });
    const seen = {};
    const duplicates = [];
    list.forEach(function (e) {
      const key = [e.date, e.activity, e.detail || '', minutesOf(e), e.energy || ''].join('|');
      if (seen[key]) duplicates.push(e); else seen[key] = true;
    });
    const missingDetail = list.filter(function (e) { return !e.detail; });
    return [
      { id: 'badMinutes', label: 'Records with zero or invalid minutes', items: badMinutes, fix: 'Delete them', action: 'delete' },
      { id: 'future', label: 'Records dated in the future', items: future, fix: 'Delete them', action: 'delete' },
      { id: 'unknown', label: 'Records with an unrecognised category', items: unknown, fix: 'Delete them', action: 'delete' },
      { id: 'dupes', label: 'Duplicate records (same date, activity, minutes)', items: duplicates, fix: 'Keep one of each', action: 'dedupe' },
      { id: 'noDetail', label: 'Records with no activity detail', items: missingDetail, fix: 'Not a problem', action: null }
    ];
  }

  function renderHealth() {
    const box = document.getElementById('admin-health');
    if (!box) return;
    const checks = healthChecks();
    box.innerHTML = checks.map(function (c) {
      const ok = c.items.length === 0;
      return '<div class="fs-admin-row">'
        + '<span class="material-symbols-outlined" aria-hidden="true">' + (ok ? 'check_circle' : 'error') + '</span>'
        + '<div class="fs-admin-row-main"><p class="fs-admin-row-title">' + escapeHTML(c.label) + '</p>'
        + '<p class="fs-admin-row-sub">' + (ok ? 'Clean' : c.items.length + ' record' + (c.items.length === 1 ? '' : 's') + ' affected') + '</p></div>'
        + (ok || !c.action ? '' : '<button type="button" class="fs-btn fs-btn-ghost" data-fix="' + c.id + '">' + escapeHTML(c.fix) + '</button>')
        + '</div>';
    }).join('');
    box.querySelectorAll('[data-fix]').forEach(function (btn) {
      btn.addEventListener('click', function () { repair(btn.getAttribute('data-fix')); });
    });
  }

  function repair(id) {
    let list = entries();
    const before = list.length;
    if (id === 'badMinutes') {
      list = list.filter(function (e) { return Number.isFinite(Number(e.minutes)) && Number(e.minutes) > 0; });
    } else if (id === 'future') {
      list = list.filter(function (e) { return String(e.date) <= todayISO; });
    } else if (id === 'unknown') {
      list = list.filter(function (e) { return CATEGORIES.indexOf(e.activity) !== -1 || (e.activity && e.activity.length); });
    } else if (id === 'dupes') {
      const seen = {};
      list = list.filter(function (e) {
        const key = [e.date, e.activity, e.detail || '', minutesOf(e), e.energy || ''].join('|');
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      });
    }
    saveEntries(list);
    logAction('repair:' + id, 'removed ' + (before - list.length) + ' record(s)');
    setStatus(document.getElementById('admin-action-status'), 'Repaired: ' + (before - list.length) + ' record(s) removed.', true);
    renderAll();
  }

  /* ---------------- records ---------------- */
  function filteredRecords() {
    const q = (document.getElementById('admin-search').value || '').toLowerCase();
    const mode = document.getElementById('admin-counted-filter').value;
    const sort = document.getElementById('admin-sort').value;
    let list = entries().slice();
    if (mode === 'physical') list = list.filter(isPhysical);
    if (mode === 'esports') list = list.filter(function (e) { return !isPhysical(e); });
    if (q) {
      list = list.filter(function (e) {
        return String(e.activity || '').toLowerCase().indexOf(q) !== -1
          || String(e.detail || '').toLowerCase().indexOf(q) !== -1
          || String(e.date || '').indexOf(q) !== -1;
      });
    }
    if (sort === 'date-asc') list.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    else if (sort === 'minutes-desc') list.sort(function (a, b) { return minutesOf(b) - minutesOf(a); });
    else list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return list;
  }

  function renderRecords() {
    const box = document.getElementById('admin-records');
    if (!box) return;
    const list = filteredRecords();
    const total = entries().length;
    const summary = document.getElementById('admin-records-summary');
    if (summary) summary.textContent = 'Showing ' + list.length + ' of ' + total + ' saved records.';
    if (!list.length) {
      box.innerHTML = '<p class="fs-note">No records match these filters.</p>';
      return;
    }
    box.innerHTML = '<table class="fs-admin-table"><thead><tr><th>Date</th><th>Activity</th><th>Detail</th><th>Minutes</th><th>Energy</th><th>Counted</th><th></th></tr></thead><tbody>'
      + list.map(function (e) {
        return '<tr>'
          + '<td>' + escapeHTML(e.date) + '</td>'
          + '<td>' + escapeHTML(e.activity) + '</td>'
          + '<td>' + escapeHTML(e.detail || '—') + '</td>'
          + '<td><input class="fs-admin-minutes" type="number" min="1" max="600" value="' + minutesOf(e) + '" data-id="' + escapeHTML(e.id) + '" aria-label="Minutes for ' + escapeHTML(e.activity) + ' on ' + escapeHTML(e.date) + '"></td>'
          + '<td>' + escapeHTML(e.energy || 4) + '</td>'
          + '<td>' + (isPhysical(e) ? 'Yes' : '<span class="fs-chip">tracked, not counted</span>') + '</td>'
          + '<td class="fs-admin-actions"><button type="button" class="fs-btn fs-btn-ghost" data-save="' + escapeHTML(e.id) + '">Save</button>'
          + '<button type="button" class="fs-btn fs-btn-ghost fs-btn-danger" data-delete="' + escapeHTML(e.id) + '">Delete</button></td>'
          + '</tr>';
      }).join('') + '</tbody></table>';

    box.querySelectorAll('[data-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-save');
        const input = box.querySelector('.fs-admin-minutes[data-id="' + id + '"]');
        const value = Number(input.value);
        if (!Number.isInteger(value) || value <= 0) {
          setStatus(document.getElementById('admin-action-status'), 'Minutes must be a positive whole number.', false);
          return;
        }
        const list2 = entries().map(function (e) { return e.id === id ? Object.assign({}, e, { minutes: value }) : e; });
        saveEntries(list2);
        logAction('edit-minutes', id + ' → ' + value + ' min');
        setStatus(document.getElementById('admin-action-status'), 'Saved ' + value + ' minutes.', true);
        renderAll();
      });
    });
    box.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-delete');
        const target = entries().filter(function (e) { return e.id === id; })[0];
        saveEntries(entries().filter(function (e) { return e.id !== id; }));
        logAction('delete-record', target ? target.date + ' ' + target.activity + ' ' + minutesOf(target) + ' min' : id);
        setStatus(document.getElementById('admin-action-status'), 'Record deleted.', true);
        renderAll();
      });
    });
  }

  function renderAudit() {
    const box = document.getElementById('admin-audit-list');
    if (!box) return;
    const list = read(K.log, []);
    const rows = Array.isArray(list) ? list : [];
    if (!rows.length) {
      box.innerHTML = '<p class="fs-note">No admin actions recorded yet.</p>';
      return;
    }
    box.innerHTML = '<table class="fs-admin-table"><thead><tr><th>When</th><th>Action</th><th>Detail</th></tr></thead><tbody>'
      + rows.map(function (r) {
        return '<tr><td>' + escapeHTML(new Date(r.ts).toLocaleString()) + '</td><td>' + escapeHTML(r.action) + '</td><td>' + escapeHTML(r.detail) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function renderSettings() {
    const goalInput = document.getElementById('admin-goal-input');
    if (goalInput) goalInput.value = String(Number(read(K.goal, 300)) || 300);
    const examBtn = document.getElementById('admin-exam-toggle');
    if (examBtn) examBtn.textContent = 'Exam-week mode: ' + (read(K.exam, false) ? 'on' : 'off');
  }

  function renderAll() {
    renderStats();
    renderHealth();
    renderRecords();
    renderAudit();
    renderSettings();
  }

  /* ---------------- actions ---------------- */
  const DEMO_ENTRIES = (function () {
    function iso(offset) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return toISODate(d);
    }
    return [
      { id: 'e1', date: iso(-3), activity: 'Cycling', detail: 'Road Cycling', minutes: 45, energy: 5 },
      { id: 'e2', date: iso(-3), activity: 'Esports', detail: 'BGMI', minutes: 30, energy: 4 },
      { id: 'e3', date: iso(-4), activity: 'Sports', detail: 'Cricket', minutes: 45, energy: 4 },
      { id: 'e4', date: iso(-5), activity: 'Walking', detail: 'Evening Walk', minutes: 35, energy: 4 },
      { id: 'e5', date: iso(-5), activity: 'Yoga', detail: 'Hatha Yoga', minutes: 30, energy: 3 },
      { id: 'e6', date: iso(-6), activity: 'Running', detail: '5K Run', minutes: 25, energy: 5 }
    ];
  })();

  function loadDemo() {
    saveEntries(DEMO_ENTRIES.map(function (e) { return Object.assign({}, e); }));
    write(K.demo, true);
    logAction('load-demo', DEMO_ENTRIES.length + ' sample records');
    setStatus(document.getElementById('admin-action-status'), 'Demo week loaded. Open the dashboard to see it.', true);
    renderAll();
  }
  function clearDemo() {
    saveEntries([]);
    write(K.demo, false);
    logAction('clear-demo', 'all records removed');
    setStatus(document.getElementById('admin-action-status'), 'Demo week cleared. The log is empty.', true);
    renderAll();
  }

  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function csvOf(list) {
    const header = 'date,activity,detail,minutes,energy,counted';
    const rows = list.map(function (e) {
      return [e.date, '"' + String(e.activity || '').replace(/"/g, '""') + '"',
        '"' + String(e.detail || '').replace(/"/g, '""') + '"',
        minutesOf(e), e.energy || 4, isPhysical(e) ? 'yes' : 'no'].join(',');
    });
    return [header].concat(rows).join('\n');
  }
  function exportJSON() {
    download('fitstreak-backup-' + todayISO + '.json', JSON.stringify(entries(), null, 2), 'application/json');
    logAction('export-json', entries().length + ' records');
    setStatus(document.getElementById('admin-data-status'), 'JSON download started.', true);
  }
  function exportCSV() {
    download('fitstreak-records-' + todayISO + '.csv', csvOf(entries()), 'text/csv;charset=utf-8');
    logAction('export-csv', entries().length + ' records');
    setStatus(document.getElementById('admin-data-status'), 'CSV download started.', true);
  }

  function bind(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  bind('admin-load-demo', loadDemo);
  bind('admin-clear-demo', clearDemo);
  bind('admin-export-json', exportJSON);
  bind('admin-export-csv', exportCSV);
  bind('admin-data-export-json', exportJSON);
  bind('admin-data-export-csv', exportCSV);
  bind('admin-data-copy', function () {
    const text = JSON.stringify(entries(), null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus(document.getElementById('admin-data-status'), 'JSON copied to the clipboard.', true);
      }).catch(function () {
        setStatus(document.getElementById('admin-data-status'), 'Clipboard blocked. Use Download JSON instead.', false);
      });
    } else {
      setStatus(document.getElementById('admin-data-status'), 'Clipboard unavailable. Use Download JSON instead.', false);
    }
    logAction('copy-json', entries().length + ' records');
  });
  bind('admin-rerun-checks', function () {
    renderAll();
    setStatus(document.getElementById('admin-action-status'), 'Checks re-run.', true);
  });
  bind('admin-bulk-delete', function () {
    const list = filteredRecords();
    if (!list.length) return;
    if (!window.confirm('Delete ' + list.length + ' filtered record(s)? This cannot be undone.')) return;
    const ids = list.map(function (e) { return e.id; });
    saveEntries(entries().filter(function (e) { return ids.indexOf(e.id) === -1; }));
    logAction('bulk-delete', ids.length + ' filtered records');
    setStatus(document.getElementById('admin-action-status'), 'Deleted ' + ids.length + ' record(s).', true);
    renderAll();
  });
  bind('admin-delete-esports', function () {
    const list = entries().filter(function (e) { return !isPhysical(e); });
    if (!list.length) {
      setStatus(document.getElementById('admin-action-status'), 'There are no esports records to delete.', true);
      return;
    }
    if (!window.confirm('Delete all ' + list.length + ' esports record(s)?')) return;
    saveEntries(entries().filter(isPhysical));
    logAction('delete-esports', list.length + ' records');
    setStatus(document.getElementById('admin-action-status'), 'Deleted ' + list.length + ' esports record(s).', true);
    renderAll();
  });
  bind('admin-exam-toggle', function () {
    const next = !read(K.exam, false);
    write(K.exam, next);
    logAction('exam-mode', next ? 'on' : 'off');
    renderAll();
    setStatus(document.getElementById('admin-settings-status'), 'Exam-week mode ' + (next ? 'on' : 'off') + '.', true);
  });
  bind('admin-reset-all', function () {
    if (!window.confirm('Reset every FitStreak setting and record in this browser?')) return;
    saveEntries([]);
    write(K.goal, 300);
    write(K.demo, false);
    write(K.exam, false);
    write(K.challenges, []);
    write(K.hydration, {});
    logAction('reset-all', 'records, goal, mode, challenges, hydration');
    setStatus(document.getElementById('admin-settings-status'), 'Everything reset to a first-run state.', true);
    renderAll();
  });
  bind('admin-audit-clear', function () {
    if (!window.confirm('Clear the admin audit log?')) return;
    write(K.log, []);
    renderAudit();
  });

  /* filters */
  ['admin-search', 'admin-counted-filter', 'admin-sort'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', renderRecords);
    if (el) el.addEventListener('change', renderRecords);
  });

  /* add record */
  const addForm = document.getElementById('admin-add-form');
  const addDate = document.getElementById('admin-add-date');
  if (addDate) addDate.value = todayISO;
  if (addForm) addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const date = addDate.value;
    const category = document.getElementById('admin-add-category').value;
    const detail = document.getElementById('admin-add-detail').value.trim();
    const minutes = Number(document.getElementById('admin-add-minutes').value);
    const energy = Number(document.getElementById('admin-add-energy').value) || 4;
    const status = document.getElementById('admin-add-status');
    if (!date || date > todayISO) { setStatus(status, 'Pick today or an earlier date.', false); return; }
    if (!Number.isInteger(minutes) || minutes <= 0) { setStatus(status, 'Minutes must be a positive whole number.', false); return; }
    const list = entries();
    list.unshift({ id: 'e_' + Date.now(), date: date, activity: category, detail: detail, minutes: minutes, energy: Math.min(5, Math.max(1, energy)) });
    saveEntries(list);
    logAction('add-record', date + ' ' + category + ' ' + minutes + ' min');
    setStatus(status, 'Record added.', true);
    addForm.reset();
    if (addDate) addDate.value = todayISO;
    renderAll();
  });

  /* goal */
  const goalForm = document.getElementById('admin-goal-form');
  if (goalForm) goalForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const value = Number(document.getElementById('admin-goal-input').value);
    const status = document.getElementById('admin-settings-status');
    if (!Number.isFinite(value) || value < 10 || value > 3000) { setStatus(status, 'Goal must be between 10 and 3000 minutes.', false); return; }
    write(K.goal, Math.round(value));
    logAction('set-goal', Math.round(value) + ' min');
    setStatus(status, 'Weekly goal saved.', true);
    renderAll();
  });

  /* import */
  let pendingImport = null;
  bind('admin-import-preview', function () {
    const box = document.getElementById('admin-import-preview-box');
    const text = document.getElementById('admin-import-text').value.trim();
    const status = document.getElementById('admin-data-status');
    let parsed;
    try { parsed = JSON.parse(text); } catch (err) { setStatus(status, 'That is not valid JSON.', false); return; }
    if (!Array.isArray(parsed)) { setStatus(status, 'The backup must be a JSON array of records.', false); return; }
    const cleaned = [];
    let invalid = 0;
    parsed.forEach(function (x, i) {
      if (!x || !x.date || !x.activity || !(Number(x.minutes) > 0)) { invalid++; return; }
      cleaned.push({
        id: x.id || 'imported_' + Date.now() + '_' + i,
        date: String(x.date),
        activity: String(x.activity),
        detail: x.detail ? String(x.detail) : '',
        minutes: Math.round(Number(x.minutes)),
        energy: Math.min(5, Math.max(1, Number(x.energy) || 4))
      });
    });
    pendingImport = cleaned;
    const dates = cleaned.map(function (e) { return e.date; }).sort();
    const esports = cleaned.filter(function (e) { return !isPhysical(e); }).length;
    if (box) {
      box.hidden = false;
      box.innerHTML = '<div class="fs-admin-row"><span class="material-symbols-outlined" aria-hidden="true">fact_check</span><div class="fs-admin-row-main">'
        + '<p class="fs-admin-row-title">Preview: ' + cleaned.length + ' valid record(s)' + (invalid ? ', ' + invalid + ' skipped' : '') + '</p>'
        + '<p class="fs-admin-row-sub">' + (cleaned.length ? dates[0] + ' → ' + dates[dates.length - 1] : 'nothing to import')
        + ' · ' + (cleaned.length - esports) + ' physical · ' + esports + ' esports</p></div></div>';
    }
    const applyBtn = document.getElementById('admin-import-apply');
    if (applyBtn) applyBtn.disabled = cleaned.length === 0;
    setStatus(status, cleaned.length ? 'Preview ready. Apply replaces the current records.' : 'No valid records found.', cleaned.length > 0);
  });
  bind('admin-import-apply', function () {
    if (!pendingImport || !pendingImport.length) return;
    if (!window.confirm('Replace the current records with these ' + pendingImport.length + '?')) return;
    saveEntries(pendingImport);
    write(K.demo, false);
    logAction('import-json', pendingImport.length + ' records');
    setStatus(document.getElementById('admin-data-status'), 'Imported ' + pendingImport.length + ' record(s).', true);
    pendingImport = null;
    const applyBtn = document.getElementById('admin-import-apply');
    if (applyBtn) applyBtn.disabled = true;
    renderAll();
  });
  const importFile = document.getElementById('admin-import-file');
  if (importFile) importFile.addEventListener('change', function () {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const target = document.getElementById('admin-import-text');
      if (target) target.value = String(reader.result || '');
      setStatus(document.getElementById('admin-data-status'), 'File loaded. Press Preview import.', true);
    };
    reader.readAsText(file);
  });

  renderAll();
})();
