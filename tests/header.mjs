/**
 * Header checks: on a narrow phone the header must fit its own width. Nothing
 * in it may be clipped at the right edge and the header itself must not scroll
 * sideways. Runs every page at 320, 360 and 390 px.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PREVIEW = process.env.HEADER_PREVIEW_DIR;

const PAGES = fs.readdirSync(ROOT, { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html') && !f.includes('node_modules'))
  .map((f) => f.split(path.sep).join('/'))
  .sort();

const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;

try {
  for (const width of [320, 360, 390]) {
    const b = await launch({ width, height: 760 });
    try {
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `
        try {
          localStorage.setItem('fitstreak_welcomed_v1','true');
          localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');
          sessionStorage.setItem('fs_note_popup_seen','1');
        } catch (e) {}` });
      for (const page of PAGES) {
        await b.goto(base + page);
        await sleep(300);
        const report = await b.evaluate(`(function () {
          var header = document.querySelector('header');
          if (!header) return { skip: true };
          var limit = window.innerWidth + 1;
          function scrolls(el) {
            var st = getComputedStyle(el);
            return /(auto|scroll)/.test(st.overflowX);
          }
          var clipped = [];
          var nodes = header.querySelectorAll('*');
          for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            var st = getComputedStyle(el);
            if (st.visibility === 'hidden' || st.display === 'none') continue;
            var inScroller = false;
            for (var p = el.parentElement; p && p !== header; p = p.parentElement) {
              if (scrolls(p)) { inScroller = true; break; }
            }
            if (inScroller) continue;
            if (r.right > limit) clipped.push((el.id || el.className || el.tagName) + ' right=' + Math.round(r.right));
          }
          return {
            scroll: header.scrollWidth,
            client: header.clientWidth,
            clipped: clipped.slice(0, 6),
            height: Math.round(header.getBoundingClientRect().height)
          };
        })()`);
        if (report.skip) continue;
        assert(report.scroll <= report.client + 1,
          page + ' header overflows at ' + width + 'px: ' + report.scroll + ' > ' + report.client
          + (report.clipped.length ? ' (' + report.clipped.join('; ') + ')' : ''));
        assert.equal(report.clipped.length, 0,
          page + ' header control clipped at ' + width + 'px: ' + report.clipped.join('; '));
      }
      assert.deepEqual(b.errors, []);
      console.log(width + 'px: ' + PAGES.length + ' pages, every header fits');
    } finally {
      await b.close();
    }
  }

  if (PREVIEW) {
    for (const width of [390, 320]) {
      const b = await launch({ width, height: 760 });
      try {
        await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('fitstreak_welcomed_v1','true');localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');sessionStorage.setItem('fs_note_popup_seen','1');}catch(e){}` });
        await b.goto(base + 'fitstreak-mobile/FitStreakMobile.html');
        await sleep(900);
        await b.screenshot(`${PREVIEW}/phone-header-${width}.png`);
        await b.goto(base + 'index.html');
        await sleep(500);
        await b.screenshot(`${PREVIEW}/home-header-${width}.png`);
      } finally {
        await b.close();
      }
    }
  }
  console.log('\nheader checks passed');
} finally {
  server.close();
}
