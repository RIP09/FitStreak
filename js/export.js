(function () {
  'use strict';
  /* Export without a question. One row of buttons, each producing a real file
     with a dated name, and a line under them saying what each file is for:
     JSON (the backup Restore reads), CSV for spreadsheets, Markdown and plain
     text as reading copies, a self-contained HTML report, an .ics calendar of
     the sessions, and the browser's own print dialog for a PDF. Every format
     is built from the log in this browser; nothing is uploaded. */

  var ENTRIES = 'fitstreak_entries_v1';
  var GOAL = 'fitstreak_goal_v1';
  var EXAM = 'fitstreak_exam_mode_v1';
  var APP_URL = 'https://fitstreak-pi.vercel.app/';
  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(d, n) { var c = new Date(d.getFullYear(), d.getMonth(), d.getDate()); c.setDate(c.getDate() + n); return c; }
  function stamp() { return iso(new Date()); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function plain(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function escHTML(s) {
    return plain(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function parseDate(dateStr) {
    var p = String(dateStr || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function dateLabel(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return plain(dateStr);
    return WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function nextDate(dateStr) {
    var d = parseDate(dateStr);
    return d ? iso(addDays(d, 1)) : '';
  }
  function icsDate(dateStr) { return plain(dateStr).replace(/-/g, ''); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  /* ---------------- the model every format reads ---------------- */
  function model() {
    var raw = read(ENTRIES, []);
    if (!Array.isArray(raw)) raw = [];
    var rows = raw.filter(function (e) { return e && typeof e === 'object'; }).map(function (e) {
      return {
        id: plain(e.id),
        date: plain(e.date),
        activity: plain(e.activity),
        detail: plain(e.detail),
        minutes: num(e.minutes),
        energy: num(e.energy)
      };
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });

    function sum(list) { return list.reduce(function (s, r) { return s + r.minutes; }, 0); }
    var physical = rows.filter(function (r) { return r.activity !== 'Esports'; });
    var esports = rows.filter(function (r) { return r.activity === 'Esports'; });

    var windowSet = {};
    var today = new Date();
    for (var i = 6; i >= 0; i--) windowSet[iso(addDays(today, -i))] = true;
    var week = physical.filter(function (r) { return windowSet[r.date]; });
    var dayTotals = {};
    week.forEach(function (r) { dayTotals[r.date] = (dayTotals[r.date] || 0) + r.minutes; });
    var bestDay = '';
    var bestMinutes = 0;
    Object.keys(dayTotals).forEach(function (d) {
      if (dayTotals[d] > bestMinutes) { bestMinutes = dayTotals[d]; bestDay = d; }
    });

    var goal = num(read(GOAL, 300)) || 300;
    if (read(EXAM, false)) goal = Math.max(60, Math.round(goal * 0.5));
    var weekMinutes = sum(week);

    var byActivity = {};
    physical.forEach(function (r) {
      var key = r.activity || 'Other';
      byActivity[key] = (byActivity[key] || 0) + r.minutes;
    });
    var activityList = Object.keys(byActivity).map(function (k) {
      return { activity: k, minutes: byActivity[k] };
    }).sort(function (a, b) { return b.minutes - a.minutes || a.activity.localeCompare(b.activity); });

    var dates = rows.map(function (r) { return r.date; }).filter(Boolean).sort();

    return {
      exported: stamp(),
      rows: rows,
      physical: physical,
      esports: esports,
      sessions: rows.length,
      physicalMinutes: sum(physical),
      esportsMinutes: sum(esports),
      week: {
        minutes: weekMinutes,
        sessions: week.length,
        activeDays: Object.keys(dayTotals).length,
        goal: goal,
        remaining: Math.max(0, goal - weekMinutes),
        bestDay: bestDay,
        bestMinutes: bestMinutes
      },
      byActivity: activityList,
      firstDate: dates[0] || '',
      lastDate: dates[dates.length - 1] || ''
    };
  }

  /* ---------------- CSV and JSON (unchanged behaviour) ---------------- */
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

  /* ---------------- Markdown ---------------- */
  function mdCell(s) { return plain(s).replace(/\|/g, '\\|'); }
  function toMarkdown(m) {
    var out = [];
    out.push('# FitStreak log');
    out.push('');
    out.push('Exported ' + m.exported + ' from FitStreak. Everything below came from this browser: no account, nothing uploaded.');
    out.push('');
    out.push('## Summary');
    out.push('');
    out.push('| Measure | Value |');
    out.push('| --- | --- |');
    out.push('| Sessions logged | ' + m.sessions + ' |');
    out.push('| Physical minutes, all time | ' + m.physicalMinutes + ' |');
    out.push('| Physical minutes, last 7 days | ' + m.week.minutes + ' of a ' + m.week.goal + '-minute goal |');
    out.push('| Active days, last 7 days | ' + m.week.activeDays + ' |');
    out.push('| Esports minutes, tracked but never counted as physical | ' + m.esportsMinutes + ' |');
    if (m.firstDate) out.push('| First entry | ' + m.firstDate + ' |');
    if (m.lastDate) out.push('| Latest entry | ' + m.lastDate + ' |');
    out.push('');
    if (m.byActivity.length) {
      out.push('## Physical minutes by activity');
      out.push('');
      out.push('| Activity | Minutes |');
      out.push('| --- | --- |');
      m.byActivity.forEach(function (a) { out.push('| ' + mdCell(a.activity) + ' | ' + a.minutes + ' |'); });
      out.push('');
    }
    out.push('## Sessions');
    out.push('');
    if (!m.rows.length) {
      out.push('No sessions logged yet.');
    } else {
      out.push('| Date | Activity | Detail | Minutes | Energy |');
      out.push('| --- | --- | --- | --- | --- |');
      m.rows.forEach(function (r) {
        out.push('| ' + mdCell(r.date) + ' | ' + mdCell(r.activity) + ' | ' + mdCell(r.detail) + ' | '
          + r.minutes + ' | ' + (r.energy ? r.energy + '/5' : '-') + ' |');
      });
    }
    out.push('');
    out.push('Esports sessions are listed with the rest but never count towards physical minutes, the weekly goal or the streak.');
    out.push('');
    return out.join('\n');
  }

  /* ---------------- plain text ---------------- */
  function toText(m) {
    var out = [];
    out.push('FitStreak log');
    out.push('Exported ' + m.exported);
    out.push('');
    out.push(plural(m.sessions, 'session', 'sessions') + ' - ' + m.physicalMinutes + ' physical minutes - '
      + m.esportsMinutes + ' esports minutes (tracked, not counted as physical)');
    out.push('Last 7 days: ' + m.week.minutes + ' of ' + m.week.goal + ' minutes - '
      + plural(m.week.activeDays, 'active day', 'active days'));
    out.push('');
    if (!m.rows.length) {
      out.push('No sessions logged yet.');
    } else {
      var dayMinutes = {};
      m.rows.forEach(function (r) { dayMinutes[r.date] = (dayMinutes[r.date] || 0) + r.minutes; });
      var currentDate = null;
      m.rows.forEach(function (r) {
        if (r.date !== currentDate) {
          currentDate = r.date;
          out.push('');
          out.push(dateLabel(r.date) + ' (' + plural(dayMinutes[r.date], 'minute', 'minutes') + ')');
        }
        out.push('  ' + r.activity + (r.detail ? ' - ' + r.detail : '') + ' - ' + plural(r.minutes, 'minute', 'minutes')
          + (r.energy ? ' - energy ' + r.energy + '/5' : '')
          + (r.activity === 'Esports' ? '  (not counted as physical)' : ''));
      });
    }
    out.push('');
    out.push('Saved from this browser. FitStreak has no account and nothing here was uploaded.');
    out.push('');
    return out.join('\n');
  }

  /* ---------------- the HTML report, also used for print ---------------- */
  function toHTML(m) {
    var pct = m.week.goal ? Math.min(100, Math.round((m.week.minutes / m.week.goal) * 100)) : 0;
    var rows = m.rows.map(function (r) {
      return '<tr><td>' + escHTML(r.date) + '</td><td>' + escHTML(r.activity) + '</td><td>'
        + escHTML(r.detail) + '</td><td class="num">' + r.minutes + '</td><td class="num">'
        + (r.energy ? r.energy + '/5' : '-') + '</td></tr>';
    }).join('');
    if (!rows) rows = '<tr><td colspan="5" class="empty">No sessions logged yet.</td></tr>';
    var activityRows = m.byActivity.map(function (a) {
      return '<tr><td>' + escHTML(a.activity) + '</td><td class="num">' + a.minutes + '</td></tr>';
    }).join('');
    var best = m.week.bestDay
      ? '<p class="meta">Best day this week: ' + escHTML(dateLabel(m.week.bestDay)) + ', '
        + plural(m.week.bestMinutes, 'minute', 'minutes') + '.</p>'
      : '';

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
      + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
      + '<title>FitStreak report - ' + escHTML(m.exported) + '</title>\n'
      + '<style>\n'
      + ':root{color-scheme:light;}\n'
      + '*{box-sizing:border-box;}\n'
      + 'body{margin:0;padding:28px 20px 40px;background:#f4f6f4;color:#16211c;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.5;}\n'
      + 'main{max-width:760px;margin:0 auto;background:#fff;border:1px solid #d9e2dc;border-radius:18px;padding:26px 24px 30px;}\n'
      + 'h1{font-size:24px;margin:0 0 4px;letter-spacing:-.01em;}\n'
      + 'h2{font-size:15px;text-transform:uppercase;letter-spacing:.08em;margin:30px 0 10px;color:#4b5b53;}\n'
      + '.meta{margin:0;font-size:13px;color:#5a6b62;}\n'
      + '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:20px 0 6px;}\n'
      + '.card{border:1px solid #d9e2dc;border-radius:12px;padding:12px 14px;background:#fafcfb;}\n'
      + '.card .label{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:#5a6b62;}\n'
      + '.card .value{font-size:20px;font-weight:700;margin-top:2px;}\n'
      + '.card .note{font-size:12px;color:#5a6b62;margin-top:2px;}\n'
      + '.bar{height:10px;border-radius:99px;background:#e6ece8;overflow:hidden;margin:14px 0 4px;}\n'
      + '.bar span{display:block;height:100%;background:#1f8a63;}\n'
      + 'table{width:100%;border-collapse:collapse;font-size:13.5px;margin:6px 0 0;}\n'
      + 'th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #e6ece8;vertical-align:top;}\n'
      + 'th{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:#5a6b62;border-bottom-width:1px;}\n'
      + 'td.num,th.num{text-align:right;white-space:nowrap;}\n'
      + 'tr:last-child td{border-bottom:0;}\n'
      + '.tablewrap{overflow-x:auto;}\n'
      + '.empty{color:#5a6b62;text-align:center;}\n'
      + '.foot{margin-top:26px;padding-top:14px;border-top:1px solid #e6ece8;font-size:12.5px;color:#5a6b62;}\n'
      + '.foot a{color:#1f8a63;}\n'
      + '@media (max-width:520px){\n'
      + 'body{padding:14px 10px 24px;}\n'
      + 'main{padding:18px 14px 22px;border-radius:14px;}\n'
      + 'h1{font-size:20px;}\n'
      + 'h2{margin:22px 0 8px;}\n'
      + 'th,td{padding:7px 6px;font-size:12.5px;}\n'
      + 'th{font-size:10.5px;letter-spacing:.04em;}\n'
      + '}\n'
      + '@media print{\n'
      + 'body{background:#fff;padding:0;}\n'
      + 'main{border:0;border-radius:0;padding:0;max-width:none;}\n'
      + 'thead{display:table-header-group;}\n'
      + 'tr{break-inside:avoid;}\n'
      + 'h2{break-after:avoid;}\n'
      + '}\n'
      + '</style>\n</head>\n<body>\n<main>\n'
      + '<h1>FitStreak report</h1>\n'
      + '<p class="meta">Exported ' + escHTML(m.exported) + ' from the log in this browser.</p>\n'
      + '<div class="cards">\n'
      + '<div class="card"><div class="label">Physical minutes, last 7 days</div><div class="value">'
      + m.week.minutes + ' / ' + m.week.goal + '</div><div class="note">'
      + (m.week.remaining ? m.week.remaining + ' min to go' : 'Weekly goal reached') + '</div></div>\n'
      + '<div class="card"><div class="label">Active days</div><div class="value">' + m.week.activeDays
      + ' / 7</div><div class="note">' + plural(m.week.sessions, 'session', 'sessions') + ' this week</div></div>\n'
      + '<div class="card"><div class="label">Sessions logged</div><div class="value">' + m.sessions
      + '</div><div class="note">' + m.physicalMinutes + ' physical minutes all time</div></div>\n'
      + '<div class="card"><div class="label">Esports minutes</div><div class="value">' + m.esportsMinutes
      + '</div><div class="note">Tracked, never counted as physical</div></div>\n'
      + '</div>\n'
      + '<div class="bar" role="img" aria-label="' + pct + ' percent of the weekly goal"><span style="width:'
      + pct + '%"></span></div>\n'
      + best
      + (m.byActivity.length
        ? '<h2>Physical minutes by activity</h2>\n<div class="tablewrap"><table>\n<thead><tr><th>Activity</th><th class="num">Minutes</th></tr></thead>\n<tbody>\n'
          + activityRows + '\n</tbody>\n</table></div>\n'
        : '')
      + '<h2>Sessions</h2>\n<div class="tablewrap"><table>\n<thead><tr><th>Date</th><th>Activity</th><th>Detail</th><th class="num">Minutes</th><th class="num">Energy</th></tr></thead>\n<tbody>\n'
      + rows + '\n</tbody>\n</table></div>\n'
      + '<p class="foot">Esports sessions appear in this table but never count towards physical minutes, the weekly goal or the streak. '
      + 'The numbers were read from this browser only: FitStreak has no account, and this file was not uploaded anywhere. '
      + 'The app is at <a href="' + APP_URL + '">' + APP_URL.replace(/^https?:\/\//, '').replace(/\/$/, '') + '</a>.</p>\n'
      + '</main>\n</body>\n</html>\n';
  }

  /* ---------------- calendar (.ics) ---------------- */
  function icsEscape(s) {
    return plain(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }
  function fold(line) {
    var chunks = [];
    var current = '';
    var bytes = 0;
    var limit = 75;
    for (var i = 0; i < line.length; i++) {
      var code = line.charCodeAt(i);
      var size = code < 0x80 ? 1 : (code < 0x800 ? 2 : (code >= 0xD800 && code <= 0xDBFF ? 2 : 1));
      if (bytes + size > limit) {
        chunks.push(current);
        current = ' ';
        bytes = 1;
        limit = 75;
      }
      current += line.charAt(i);
      bytes += size;
    }
    chunks.push(current);
    return chunks.join('\r\n');
  }
  function toICS(m) {
    var now = new Date();
    var dtstamp = now.getUTCFullYear() + pad2(now.getUTCMonth() + 1) + pad2(now.getUTCDate()) + 'T'
      + pad2(now.getUTCHours()) + pad2(now.getUTCMinutes()) + pad2(now.getUTCSeconds()) + 'Z';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitStreak//Activity log//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:FitStreak sessions'];
    m.rows.forEach(function (r, index) {
      var end = nextDate(r.date);
      if (!end) return;
      var summary = r.activity + (r.detail ? ' - ' + r.detail : '') + ' (' + r.minutes + ' min)';
      var description = r.minutes + ' minutes' + (r.energy ? ', energy ' + r.energy + '/5' : '') + '. Logged in FitStreak.';
      if (r.activity === 'Esports') description += ' Esports is tracked here but never counted as physical activity.';
      var uid = (r.id || ('fitstreak-' + r.date + '-' + index)).replace(/[^A-Za-z0-9._-]/g, '') || ('fitstreak-' + index);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + uid + '@fitstreak');
      lines.push('DTSTAMP:' + dtstamp);
      lines.push('DTSTART;VALUE=DATE:' + icsDate(r.date));
      lines.push('DTEND;VALUE=DATE:' + icsDate(end));
      lines.push('SUMMARY:' + icsEscape(summary));
      lines.push('DESCRIPTION:' + icsEscape(description));
      lines.push('CATEGORIES:' + icsEscape(r.activity || 'Activity'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  /* ---------------- saving ---------------- */
  function save(text, name, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* Print the same report through the browser's own print dialog, where the
     person can save it as a PDF. A hidden frame keeps the app page as it was. */
  function printReport(m) {
    var frame = document.createElement('iframe');
    frame.setAttribute('data-fitstreak-print', '');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('title', 'FitStreak report for printing');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(frame);
    var win = frame.contentWindow;
    var doc = frame.contentDocument || (win && win.document);
    if (!doc) { frame.remove(); return; }
    doc.open();
    doc.write(toHTML(m));
    doc.close();
    var remove = function () { try { frame.remove(); } catch (e) {} };
    try { win.addEventListener('afterprint', remove); } catch (e) {}
    setTimeout(function () {
      try { win.focus(); win.print(); } catch (e) {}
    }, 120);
    setTimeout(remove, 60000);
  }

  /* ---------------- the button block ---------------- */
  function block(anchor) {
    var panel = anchor && anchor.closest ? anchor.closest('.fs-modal-panel') : null;
    if (!panel) return;
    var wrap = document.createElement('div');
    wrap.className = 'fs-export-block';
    wrap.innerHTML = '<div class="fs-export-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-export-json>Download JSON</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-csv>Download CSV</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-md>Download Markdown</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-txt>Download text</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-html>Download HTML report</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-ics>Add to calendar (.ics)</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-export-print>Print or save as PDF</button>'
      + '</div>'
      + '<p class="fs-export-note"><strong>JSON</strong> is the full backup: open it with Restore to get everything back exactly as it was. '
      + '<strong>CSV</strong> opens in Excel or Google Sheets if you want the numbers yourself; it is not used for restoring. '
      + '<strong>Markdown</strong> and <strong>text</strong> are plain reading copies, and the <strong>HTML report</strong> opens in any browser. '
      + '<strong>Calendar</strong> adds each session as an all-day event in Google Calendar, Apple Calendar or Outlook. '
      + '<strong>Print</strong> opens your browser\'s print dialog, where "Save as PDF" makes a PDF.</p>';
    /* The downloads belong under the dialog title, full width, above the
       preview and the restore box. */
    var header = panel.querySelector('header');
    if (header && header.nextSibling) panel.insertBefore(wrap, header.nextSibling);
    else panel.insertBefore(wrap, panel.firstChild);

    var find = function (name) { return wrap.querySelector('[data-export-' + name + ']'); };
    find('json').addEventListener('click', function () {
      save(JSON.stringify(read(ENTRIES, []), null, 2), 'fitstreak-backup-' + stamp() + '.json', 'application/json');
    });
    find('csv').addEventListener('click', function () {
      save(toCSV(read(ENTRIES, [])), 'fitstreak-sessions-' + stamp() + '.csv', 'text/csv;charset=utf-8');
    });
    find('md').addEventListener('click', function () {
      save(toMarkdown(model()), 'fitstreak-sessions-' + stamp() + '.md', 'text/markdown;charset=utf-8');
    });
    find('txt').addEventListener('click', function () {
      save(toText(model()), 'fitstreak-sessions-' + stamp() + '.txt', 'text/plain;charset=utf-8');
    });
    find('html').addEventListener('click', function () {
      save(toHTML(model()), 'fitstreak-report-' + stamp() + '.html', 'text/html;charset=utf-8');
    });
    find('ics').addEventListener('click', function () {
      save(toICS(model()), 'fitstreak-sessions-' + stamp() + '.ics', 'text/calendar;charset=utf-8');
    });
    find('print').addEventListener('click', function () {
      printReport(model());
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
