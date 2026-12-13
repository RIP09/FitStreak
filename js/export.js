(function () {
  'use strict';
  /* Export without a question. Two buttons, each producing a real file with a
     dated name and a line under it saying what the file is for. */
  var ENTRIES = 'fitstreak_entries_v1';

  function read() {
    try { var r = localStorage.getItem(ENTRIES); var v = r ? JSON.parse(r) : []; return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function toCSV(rows) {
    var head = ['date', 'activity', 'detail', 'minutes', 'energy'];
    var lines = rows.map(function (e) {
      return [e.date, e.activity, e.detail || '', e.minutes, e.energy || ''].map(function (v) {
        var s = String(v == null ? '' : v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    });
    return head.join(',') + '\n' + lines.join('\n');
  }
  function save(text, name, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function block(anchor, compact) {
    if (!anchor || !anchor.parentNode) return;
    var wrap = document.createElement('div');
    wrap.className = 'fs-export-block';
    wrap.innerHTML = '<div class="fs-export-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-export-json>Download JSON</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-csv>Download CSV</button>'
      + '</div>'
      + '<p class="fs-export-note"><strong>JSON</strong> is the full backup: open it with FitStreak\'s restore to get everything back exactly as it was. <strong>CSV</strong> opens in Excel or Google Sheets if you want to look at the numbers yourself; it is not used for restoring.</p>';
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    wrap.querySelector('[data-export-json]').addEventListener('click', function () {
      save(JSON.stringify(read(), null, 2), 'fitstreak-backup-' + stamp() + '.json', 'application/json');
    });
    wrap.querySelector('[data-export-csv]').addEventListener('click', function () {
      save(toCSV(read()), 'fitstreak-sessions-' + stamp() + '.csv', 'text/csv');
    });
  }
  function init() {
    var desk = document.getElementById('copy-json-btn');
    var mob = document.getElementById('m-copy-json-btn');
    if (desk) block(desk);
    if (mob) block(mob);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
