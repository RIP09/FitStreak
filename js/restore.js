(function () {
  'use strict';
  /* Restore, with a look before it writes. A file is parsed and summarised
     first, nothing is touched until the person picks Merge or Replace, and a
     bad file fails with one sentence they can act on. */
  function clean(parsed) {
    return parsed.filter(function (x) { return x && x.date && x.activity && Number(x.minutes) > 0; })
      .map(function (x, idx) {
        return {
          id: x.id || 'restored_' + Date.now() + '_' + idx,
          date: String(x.date),
          activity: String(x.activity),
          detail: x.detail ? String(x.detail) : '',
          minutes: Math.round(Number(x.minutes)),
          energy: Number(x.energy) || 4
        };
      });
  }

  function parse(text, current) {
    var parsed;
    try { parsed = JSON.parse(String(text || '').trim()); }
    catch (e) { return { ok: false, error: 'That file is not readable JSON. Open it in a text editor and check that it starts with a square bracket.' }; }
    if (!Array.isArray(parsed)) return { ok: false, error: 'That file is JSON but not a list of sessions. A FitStreak backup starts with a square bracket and holds one object per session.' };
    if (!parsed.length) return { ok: false, error: 'That file is an empty list, so there is nothing to restore.' };
    var cleaned = clean(parsed);
    if (!cleaned.length) return { ok: false, error: 'None of the entries in that file has a date, an activity and minutes, so nothing could be restored.' };
    var dates = cleaned.map(function (e) { return e.date; }).sort();
    var acts = {};
    cleaned.forEach(function (e) { acts[e.activity] = (acts[e.activity] || 0) + Number(e.minutes); });
    var have = {};
    (current || []).forEach(function (e) { have[e.date + '|' + e.activity + '|' + e.minutes] = true; });
    var fresh = cleaned.filter(function (e) { return !have[e.date + '|' + e.activity + '|' + e.minutes]; }).length;
    return {
      ok: true, entries: cleaned,
      summary: {
        count: cleaned.length, from: dates[0], to: dates[dates.length - 1],
        activities: Object.keys(acts).map(function (k) { return k + ' ' + acts[k] + ' min'; }).slice(0, 6),
        fresh: fresh, duplicates: cleaned.length - fresh, current: (current || []).length
      }
    };
  }

  function merge(cleaned, current) {
    var seen = {};
    (current || []).forEach(function (e) { seen[e.date + '|' + e.activity + '|' + e.minutes] = true; });
    var added = cleaned.filter(function (e) { return !seen[e.date + '|' + e.activity + '|' + e.minutes]; });
    return (current || []).concat(added);
  }

  function open(text, current, onApply) {
    var res = parse(text, current);
    var old = document.getElementById('fs-restore-panel');
    if (old) old.remove();
    var host = document.createElement('div');
    host.id = 'fs-restore-panel';
    host.className = 'fs-share-overlay';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-label', 'Restore preview');
    if (!res.ok) {
      host.innerHTML = '<div class="fs-share-panel"><h2 class="fs-share-title">That file cannot be restored</h2>'
        + '<p class="fs-share-caption">' + res.error + '</p>'
        + '<div class="fs-share-actions"><button type="button" class="fs-btn fs-btn-primary" data-close>Close</button></div></div>';
    } else {
      var s = res.summary;
      host.innerHTML = '<div class="fs-share-panel"><h2 class="fs-share-title">Check this file first</h2>'
        + '<ul class="fs-restore-summary">'
        + '<li><strong>' + s.count + '</strong> sessions in the file, from ' + s.from + ' to ' + s.to + '</li>'
        + '<li>' + s.activities.join(' · ') + '</li>'
        + '<li>' + s.fresh + ' would be new, ' + s.duplicates + ' are already in your log</li>'
        + '<li>Your log has ' + s.current + ' sessions right now</li>'
        + '</ul>'
        + '<div class="fs-share-actions">'
        + '<button type="button" class="fs-btn fs-btn-primary" data-merge>Merge into my log</button>'
        + '<button type="button" class="fs-btn fs-btn-ghost" data-replace>Replace my log</button>'
        + '<button type="button" class="fs-btn fs-btn-ghost" data-close>Cancel</button>'
        + '</div>'
        + '<p class="fs-share-status">Merge keeps what you have and adds only the sessions that are missing. Replace deletes everything in your log now and puts this file in its place.</p>'
        + '</div>';
    }
    document.body.appendChild(host);
    function close() { host.remove(); }
    host.addEventListener('click', function (e) { if (e.target === host) close(); });
    var c = host.querySelector('[data-close]');
    if (c) c.addEventListener('click', close);
    var m = host.querySelector('[data-merge]');
    if (m) m.addEventListener('click', function () { onApply('merge', merge(res.entries, current)); close(); });
    var r = host.querySelector('[data-replace]');
    if (r) r.addEventListener('click', function () { onApply('replace', res.entries); close(); });
    return res;
  }

  window.FS_RESTORE = { parse: parse, merge: merge, open: open };
})();
