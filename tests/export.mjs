/**
 * Export checks: the download row in the backup dialog produces real files in
 * every format, the files carry the right numbers (esports never counted as
 * physical), the calendar file is valid iCalendar with all-day events, the HTML
 * report is self-contained and renders on its own, print builds the same report
 * in a hidden frame, and the row fits a 390 px phone without overflowing.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PREVIEW = process.env.EXPORT_PREVIEW_DIR;
const DOWNLOADS = '/tmp/fs-export-downloads';
/* One folder per run so a second pass never collides with the first pass's
   file names (Chrome would add " (1)" and the names would stop matching). */
let DL = path.join(DOWNLOADS, 'main');

function pad2(n) { return String(n).padStart(2, '0'); }
function iso(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function addDays(d, n) { const c = new Date(d.getFullYear(), d.getMonth(), d.getDate()); c.setDate(c.getDate() + n); return c; }

const TODAY = iso(new Date());
const D0 = TODAY;
const D1 = iso(addDays(new Date(), -1));
const D3 = iso(addDays(new Date(), -3));
const ENTRIES = [
  { id: 'e_t1', date: D0, activity: 'Walking', detail: 'Evening Walk', minutes: 30, energy: 4 },
  { id: 'e_t2', date: D0, activity: 'Esports', detail: 'BGMI, ranked', minutes: 45, energy: 4 },
  { id: 'e_y1', date: D1, activity: 'Running', detail: '5K Run', minutes: 25, energy: 5 },
  { id: 'e_d3', date: D3, activity: 'Yoga', detail: 'Hatha Yoga', minutes: 20, energy: 3 }
];
const PHYSICAL = 30 + 25 + 20;
const ESPORTS = 45;
const nextIcsDate = (dateStr) => iso(addDays(new Date(dateStr + 'T00:00:00'), 1)).replace(/-/g, '');
const icsDate = (dateStr) => dateStr.replace(/-/g, '');

const seed = (entries, goal = 300) => `
  try {
    localStorage.setItem('fitstreak_welcomed_v1', 'true');
    sessionStorage.setItem('fs_note_popup_seen', '1');
    localStorage.setItem('fitstreak_consent_v1', '{"choice":"accepted"}');
    localStorage.setItem('fitstreak_goal_v1', ${JSON.stringify(String(goal))});
    localStorage.setItem('fitstreak_entries_v1', ${JSON.stringify(JSON.stringify(entries))});
  } catch (e) {}`;

fs.rmSync(DOWNLOADS, { recursive: true, force: true });
function useDownloads(name) {
  DL = path.join(DOWNLOADS, name);
  fs.rmSync(DL, { recursive: true, force: true });
  fs.mkdirSync(DL, { recursive: true });
}
useDownloads('main');
if (PREVIEW) fs.mkdirSync(PREVIEW, { recursive: true });

async function waitForDownload(pattern, before, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const files = fs.readdirSync(DL).filter((f) => pattern.test(f) && !f.endsWith('.crdownload') && !before.has(f));
    if (files.length) {
      const file = path.join(DL, files[0]);
      const size = fs.statSync(file).size;
      await sleep(150);
      if (fs.statSync(file).size === size) return file;
    }
    await sleep(80);
  }
  throw new Error('no download matching ' + pattern);
}

async function clickAndRead(b, selector, pattern) {
  const before = new Set(fs.readdirSync(DL));
  await b.click(selector);
  const file = await waitForDownload(pattern, before);
  return { file, name: path.basename(file), text: fs.readFileSync(file, 'utf8') };
}

function checkICS(text) {
  assert(text.startsWith('BEGIN:VCALENDAR\r\n'), 'calendar starts with the VCALENDAR header');
  assert(!/[^\r]\n/.test(text), 'every calendar line ends with CRLF');
  const lines = text.split('\r\n').filter((l) => l.length);
  for (const line of lines) {
    assert(Buffer.byteLength(line, 'utf8') <= 75, 'calendar line over 75 octets: ' + line);
  }
  assert(lines.includes('VERSION:2.0'));
  assert(lines.includes('CALSCALE:GREGORIAN'));
  const unfolded = text.replace(/\r\n[ \t]/g, '');
  const events = unfolded.split('BEGIN:VEVENT').slice(1);
  assert.equal(events.length, ENTRIES.length, 'one event per session');
  const uids = new Set();
  for (const block of events) {
    const start = (block.match(/DTSTART;VALUE=DATE:(\d{8})/) || [])[1];
    const end = (block.match(/DTEND;VALUE=DATE:(\d{8})/) || [])[1];
    const uid = (block.match(/UID:([^\r\n]+)/) || [])[1];
    assert(start && end, 'event has an all-day start and end');
    assert.equal(end, nextIcsDate(start.slice(0, 4) + '-' + start.slice(4, 6) + '-' + start.slice(6, 8)), 'all-day event ends the next day');
    assert(ENTRIES.some((e) => icsDate(e.date) === start), 'event date matches a logged session');
    assert(uid && !uids.has(uid), 'event UIDs are unique');
    uids.add(uid);
  }
  assert(unfolded.includes('DTSTART;VALUE=DATE:' + icsDate(D0)), 'today has an event');
  assert(unfolded.includes('SUMMARY:Esports - BGMI\\, ranked (45 min)'), 'the comma in a title is escaped');
  assert(unfolded.includes('Esports is tracked here but never counted as physical activity.'), 'the esports event says it is not physical');
  assert(unfolded.trimEnd().endsWith('END:VCALENDAR'));
}

function checkMarkdown(text) {
  assert(text.startsWith('# FitStreak log\n'), 'markdown starts with the title');
  assert(text.includes('| Physical minutes, all time | ' + PHYSICAL + ' |'), 'markdown physical total excludes esports');
  assert(text.includes('| Esports minutes, tracked but never counted as physical | ' + ESPORTS + ' |'), 'markdown reports esports beside the physical total');
  assert(text.includes('| Sessions logged | ' + ENTRIES.length + ' |'));
  assert(text.includes('| ' + D0 + ' | Walking | Evening Walk | 30 | 4/5 |'), 'markdown session row');
  assert(text.includes('| ' + D0 + ' | Esports | BGMI, ranked | 45 | 4/5 |'), 'esports session is listed, not counted');
  assert(text.includes('## Physical minutes by activity'));
  assert(!text.includes('undefined') && !text.includes('NaN'), 'no undefined or NaN leaked into the markdown');
}

function checkText(text) {
  assert(text.startsWith('FitStreak log\nExported ' + TODAY), 'plain text starts with the log title and export date');
  assert(text.includes(ENTRIES.length + ' sessions - ' + PHYSICAL + ' physical minutes - ' + ESPORTS + ' esports minutes (tracked, not counted as physical)'));
  assert(text.includes('Last 7 days: ' + PHYSICAL + ' of 300 minutes - 3 active days'));
  assert(text.includes('Walking - Evening Walk - 30 minutes - energy 4/5'));
  assert(text.includes('Esports - BGMI, ranked - 45 minutes - energy 4/5  (not counted as physical)'));
  assert(text.includes('Saved from this browser'), 'plain text carries the local-only footer');
  assert(!text.includes('undefined') && !text.includes('NaN'));
}

const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;

try {
  for (const width of [1280, 390]) {
    useDownloads(String(width));
    const b = await launch({ width, height: width === 390 ? 844 : 900 });
    try {
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: seed(ENTRIES) });
      await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL, eventsEnabled: true });
      const page = width === 1280 ? 'fitstreak-desktop/FitStreakDashboard.html' : 'fitstreak-mobile/FitStreakMobile.html';
      await b.goto(base + page);
      await b.waitFor(`!!document.querySelector('.fs-export-block')`);
      assert.deepEqual(b.errors, []);

      const buttons = await b.evaluate(`Array.from(document.querySelectorAll('.fs-export-actions button')).map(function (b) { return b.textContent.trim(); })`);
      assert.deepEqual(buttons, ['Download JSON', 'Download CSV', 'Download Markdown', 'Download text',
        'Download HTML report', 'Add to calendar (.ics)', 'Print or save as PDF']);
      const note = await b.text('.fs-export-note');
      for (const word of ['JSON', 'CSV', 'Markdown', 'text', 'HTML report', 'Calendar', 'Print']) {
        assert(note.includes(word), 'the note explains ' + word);
      }

      console.log(width + 'px: export row present');
      await b.click(width === 1280 ? '#open-backup-btn' : '#m-backup-btn');
      await b.waitFor(`!document.querySelector('${width === 1280 ? '#backup-modal' : '#m-backup-modal'}').hidden`);

      console.log(width + 'px: dialog open');
      /* JSON: still the exact backup Restore reads */
      const json = await clickAndRead(b, '[data-export-json]', /^fitstreak-backup-\d{4}-\d{2}-\d{2}\.json$/);
      assert.deepEqual(JSON.parse(json.text), ENTRIES, 'JSON keeps every entry exactly as stored');

      /* CSV: same header and rows as before */
      const csv = await clickAndRead(b, '[data-export-csv]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.csv$/);
      assert.equal(csv.text.split('\n')[0], 'date,activity,detail,minutes,energy');
      assert.equal(csv.text.split('\n').length, ENTRIES.length + 1);
      assert(csv.text.includes('"BGMI, ranked"'), 'CSV quotes a detail with a comma');

      console.log(width + 'px: json and csv downloaded');
      const md = await clickAndRead(b, '[data-export-md]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.md$/);
      checkMarkdown(md.text);

      const txt = await clickAndRead(b, '[data-export-txt]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.txt$/);
      checkText(txt.text);

      const ics = await clickAndRead(b, '[data-export-ics]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.ics$/);
      checkICS(ics.text);

      const html = await clickAndRead(b, '[data-export-html]', /^fitstreak-report-\d{4}-\d{2}-\d{2}\.html$/);
      assert(html.text.startsWith('<!DOCTYPE html>'), 'report is a full document');
      assert(html.text.includes('<title>FitStreak report - ' + TODAY + '</title>'));
      assert(!/<script/i.test(html.text), 'report has no script');
      assert(!/\ssrc=/i.test(html.text), 'report loads no external file');
      const hrefs = Array.from(html.text.matchAll(/href="([^"]+)"/g)).map((m) => m[1]);
      assert(hrefs.every((h) => h === 'https://fitstreak-pi.vercel.app/'), 'the only link is back to the app');
      assert(html.text.includes('never count towards physical minutes'), 'report states the esports rule');

      console.log(width + 'px: md, txt, ics, html downloaded');
      /* Render the downloaded report on its own to prove it stands alone */
      /* Served from the same origin as the app so the frame can be inspected. */
      const reportCopy = path.join(ROOT, 'tests', '.tmp-report.html');
      fs.copyFileSync(html.file, reportCopy);
      const reportUrl = base + 'tests/.tmp-report.html';
      const probe = await b.evaluate(`(async function () {
        const f = document.createElement('iframe');
        f.style.cssText = 'position:fixed;left:0;top:0;width:760px;height:900px;border:0;';
        document.body.appendChild(f);
        await new Promise(function (r) { f.onload = r; f.src = ${JSON.stringify(reportUrl)}; setTimeout(r, 4000); });
        const d = f.contentDocument;
        const out = {
          title: d.title,
          scripts: d.querySelectorAll('script').length,
          cards: d.querySelectorAll('.card').length,
          sessionRows: Array.from(d.querySelectorAll('tbody tr')).filter(function (tr) { return /^\\d{4}-\\d{2}-\\d{2}$/.test(tr.cells[0].textContent); }).length,
          firstCard: (d.querySelector('.card .value') || {}).textContent,
          overflow: d.documentElement.scrollWidth - d.documentElement.clientWidth
        };
        f.remove();
        return out;
      })()`);
      assert.equal(probe.scripts, 0, 'report renders without scripts');
      assert.equal(probe.cards, 4, 'report shows four summary cards');
      assert.equal(probe.sessionRows, ENTRIES.length, 'report lists every session');
      assert.equal(probe.firstCard.trim(), PHYSICAL + ' / 300', 'report leads with the physical week against the goal');
      assert(probe.overflow <= 1, 'report does not overflow its width');
      assert.equal(probe.title, 'FitStreak report - ' + TODAY);

      const narrow = await b.evaluate(`(async function () {
        const f = document.createElement('iframe');
        f.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:900px;border:0;';
        document.body.appendChild(f);
        await new Promise(function (r) { f.onload = r; f.src = ${JSON.stringify(reportUrl)}; setTimeout(r, 4000); });
        const d = f.contentDocument;
        const doc = d.documentElement;
        const lastCell = d.querySelector('tbody tr td:last-child');
        const out = {
          overflow: doc.scrollWidth - doc.clientWidth,
          lastCellRight: lastCell ? lastCell.getBoundingClientRect().right : 0,
          clientWidth: doc.clientWidth
        };
        f.remove();
        return out;
      })()`);
      assert(narrow.overflow <= 1, 'the report fits a 390px phone width');
      assert(narrow.lastCellRight <= narrow.clientWidth + 1, 'the last column stays inside the page');
      fs.rmSync(reportCopy, { force: true });

      console.log(width + 'px: report rendered standalone');
      /* Print builds the same report in a hidden frame and asks for the dialog.
         The dialog itself is stubbed: a headless browser has nowhere to print. */
      await b.evaluate(`(function () {
        document.querySelector('[data-export-print]').click();
        var f = document.querySelector('iframe[data-fitstreak-print]');
        if (f) { try { f.contentWindow.print = function () { document.body.setAttribute('data-print-stub', 'called'); }; } catch (e) {} }
        return true;
      })()`);
      await sleep(400);
      const printed = await b.evaluate(`(function () {
        var f = document.querySelector('iframe[data-fitstreak-print]');
        if (!f) return null;
        var d = f.contentDocument;
        return {
          called: document.body.getAttribute('data-print-stub'),
          title: d.title,
          rows: d.querySelectorAll('tbody tr').length,
          printCSS: /@media print/.test(d.head.textContent || d.head.innerHTML),
          hidden: f.getBoundingClientRect().width === 0,
          url: location.pathname
        };
      })()`);
      assert(printed, 'print opens a hidden frame');
      assert.equal(printed.called, 'called', 'the print dialog was requested');
      assert.equal(printed.title, 'FitStreak report - ' + TODAY);
      assert(printed.rows >= ENTRIES.length, 'the print frame holds the full report');
      assert(printed.printCSS, 'the print document carries print rules');
      assert(printed.hidden, 'the print frame does not show on the page');
      assert.equal(printed.url, '/' + page, 'the app page stays where it was');
      await b.evaluate(`document.querySelectorAll('iframe[data-fitstreak-print]').forEach(function (f) { f.remove(); });`);

      console.log(width + 'px: print frame checked');
      /* Layout: the row fits, wraps, and stays reachable in the scrolling panel */
      const layout = await b.evaluate(`(function () {
        var panel = document.querySelector('.fs-modal-panel');
        var btns = Array.from(document.querySelectorAll('.fs-export-actions button'));
        var vw = window.innerWidth;
        return {
          overflow: document.documentElement.scrollWidth - vw,
          panelScrolls: panel.scrollHeight > panel.clientHeight + 1,
          rects: btns.map(function (b) {
            var r = b.getBoundingClientRect();
            return { left: r.left, right: r.right, w: r.width, h: r.height, text: b.scrollWidth <= b.clientWidth + 1 };
          })
        };
      })()`);
      assert(layout.overflow <= 1, 'the dialog does not overflow the ' + width + 'px viewport');
      for (const r of layout.rects) {
        assert(r.left >= 0 && r.right <= width + 1, 'button stays inside the viewport: ' + r.left + '-' + r.right);
        assert(r.w >= 96, 'button is wide enough to tap: ' + r.w);
        assert(r.h >= 30, 'button is tall enough to tap: ' + r.h);
        assert(r.text, 'button label fits without clipping');
      }
      await b.evaluate(`(function () { var p = document.querySelector('.fs-modal-panel'); p.scrollTop = p.scrollHeight; return true; })()`);
      const reachable = await b.evaluate(`(function () {
        var b = document.querySelector('[data-export-print]');
        var r = b.getBoundingClientRect();
        return r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.height > 0;
      })()`);
      assert(reachable, 'the last button can be scrolled into view');

      if (PREVIEW) {
        await b.evaluate(`document.querySelector('.fs-export-block').scrollIntoView({ block: 'center', behavior: 'instant' })`);
        await sleep(300);
        await b.screenshot(`${PREVIEW}/export-${width}.png`);
      }

      assert.deepEqual(b.errors, []);
      console.log(width + 'px: seven formats download, calendar valid, report stands alone, print builds, row fits');
    } finally {
      await b.close();
    }
  }

  /* The downloaded report, opened on its own, for a visual check */
  if (PREVIEW) {
    const report = fs.readdirSync(path.join(DOWNLOADS, '1280')).find((f) => /^fitstreak-report-.*\.html$/.test(f));
    const copy = path.join(ROOT, 'tests', '.tmp-report.html');
    fs.copyFileSync(path.join(DOWNLOADS, '1280', report), copy);
    const shot = await launch({ width: 760, height: 1000 });
    try {
      await shot.goto(base + 'tests/.tmp-report.html');
      await sleep(300);
      await shot.screenshot(`${PREVIEW}/report-760.png`);
      await shot.setViewport(390, 900);
      await sleep(200);
      await shot.screenshot(`${PREVIEW}/report-390.png`);
      assert.deepEqual(shot.errors, []);
    } finally {
      await shot.close();
      fs.rmSync(copy, { force: true });
    }
    console.log('report screenshots written');
  }

  /* Empty log: every format still produces a valid file, with no invented rows */
  useDownloads('empty');
  const b = await launch({ width: 1280, height: 900 });
  try {
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: seed([]) });
    await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL, eventsEnabled: true });
    await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html?backup=1');
    await b.waitFor(`!!document.querySelector('.fs-export-block')`);
    const md = await clickAndRead(b, '[data-export-md]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.md$/);
    assert(md.text.includes('No sessions logged yet.'));
    assert(md.text.includes('| Sessions logged | 0 |'));
    const txt = await clickAndRead(b, '[data-export-txt]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.txt$/);
    assert(txt.text.includes('No sessions logged yet.'));
    const ics = await clickAndRead(b, '[data-export-ics]', /^fitstreak-sessions-\d{4}-\d{2}-\d{2}\.ics$/);
    assert(ics.text.startsWith('BEGIN:VCALENDAR\r\n'));
    assert(!ics.text.includes('BEGIN:VEVENT'), 'no events are invented for an empty log');
    const html = await clickAndRead(b, '[data-export-html]', /^fitstreak-report-\d{4}-\d{2}-\d{2}\.html$/);
    assert(html.text.includes('No sessions logged yet.'));
    const json = await clickAndRead(b, '[data-export-json]', /^fitstreak-backup-\d{4}-\d{2}-\d{2}\.json$/);
    assert.deepEqual(JSON.parse(json.text), []);
    assert.deepEqual(b.errors, []);
    console.log('empty log: every format still produces a valid, honest file');
  } finally {
    await b.close();
  }
  console.log('\nexport checks passed');
} finally {
  fs.rmSync(path.join(ROOT, 'tests', '.tmp-report.html'), { force: true });
  server.close();
}
