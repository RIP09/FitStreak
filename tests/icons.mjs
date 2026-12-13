/**
 * Icon checks: the pages converted to Heroicons carry no Material Symbols span,
 * every data-fs-icon slot is filled from js/icons.js, the theme button swaps
 * between a moon and a sun, and nothing overflows at 1280 or 390.
 * Pages still on Material Symbols are listed so the remaining work is visible.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PREVIEW = process.env.ICONS_PREVIEW_DIR;

/* Converted in this batch. Add a page here when its swap lands. */
const CONVERTED = [
  'index.html',
  'fitstreak-desktop/FitStreakDashboard.html',
  'fitstreak-mobile/FitStreakMobile.html',
  'admin/AdminConsole.html',
  'legal-terms/TermsOfService.html',
  'legal-privacy/PrivacyPolicy.html',
  'legal-ip/IntellectualProperty.html',
  'legal-disclaimers/Disclaimers.html',
  'notes/FAQ.html',
  'notes/EsportsNote.html',
  'onboarding-tutorial/OnboardingTutorial.html',
  'global-discovery/TraditionalGlobalDiscovery.html',
  'sports-customization/SportsCustomizationDashboard.html',
  'multi-sports/MultiSports.html',
  'esports-directory/EsportsDirectory.html',
  'tutorials/Tutorials.html'
];

const ALL = fs.readdirSync(ROOT, { recursive: true })
  .filter((f) => typeof f === 'string' && f.endsWith('.html') && !f.includes('node_modules'))
  .map((f) => f.split(path.sep).join('/'))
  .sort();

const icons = fs.readFileSync(path.join(ROOT, 'js/icons.js'), 'utf8');
const names = new Set(Array.from(icons.matchAll(/^  '([a-z0-9-]+)':/gm)).map((m) => m[1]));
assert(names.has('moon') && names.has('sun'), 'the theme icons exist');

for (const page of CONVERTED) {
  const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
  assert(!/material-symbols-(outlined|rounded|sharp)|material-icons/.test(text),
    page + ' still references Material Symbols');
  for (const m of text.matchAll(/<span[^>]*data-fs-icon="([a-z0-9-]+)"/g)) {
    assert(names.has(m[1]), page + ' asks for an icon missing from js/icons.js: ' + m[1]);
  }
}

const remaining = ALL.filter((p) => /material-symbols-(outlined|rounded|sharp)|material-icons/.test(
  fs.readFileSync(path.join(ROOT, p), 'utf8')));
console.log('still on Material Symbols: ' + (remaining.length ? remaining.join(', ') : 'none'));

const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;

try {
  for (const width of [1280, 390]) {
    const b = await launch({ width, height: width === 390 ? 844 : 900 });
    try {
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `
        try {
          localStorage.setItem('fitstreak_welcomed_v1','true');
          localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');
          sessionStorage.setItem('fs_note_popup_seen','1');
        } catch (e) {}` });
      for (const page of CONVERTED) {
        await b.goto(base + page);
        await b.waitFor(`document.readyState === 'complete'`);
        await sleep(200);
        assert.deepEqual(b.errors, [], page + ' at ' + width + 'px logged errors');

        const state = await b.evaluate(`(function () {
          var slots = Array.prototype.slice.call(document.querySelectorAll('[data-fs-icon]'));
          var empty = slots.filter(function (s) { return !s.querySelector('svg'); })
            .map(function (s) { return s.getAttribute('data-fs-icon'); });
          var stray = document.body.textContent.match(/accessibility_new|water_drop|dark_mode|light_mode|sports_esports|smart_display|graphic_eq/g) || [];
          var theme = document.getElementById('theme-icon') || document.getElementById('home-theme-icon')
            || document.getElementById('m-theme-icon');
          var a11y = document.getElementById('fs-a11y-btn');
          return {
            slots: slots.length,
            empty: empty,
            stray: stray,
            themeSvg: theme ? !!theme.querySelector('svg') : null,
            themePaths: theme ? theme.querySelectorAll('path').length : null,
            a11ySvg: a11y ? !!a11y.querySelector('svg') : null,
            overflow: document.documentElement.scrollWidth - window.innerWidth
          };
        })()`);
        assert.equal(state.empty.length, 0, page + ' left an icon slot empty: ' + state.empty.join(', '));
        assert.equal(state.stray.length, 0, page + ' shows a raw icon name as text: ' + state.stray.join(', '));
        assert(state.themeSvg === true, page + ' theme button has no icon');
        assert(state.a11ySvg === true, page + ' accessibility button has no icon');
        assert(state.overflow <= 1, page + ' overflows at ' + width + 'px: ' + state.overflow);

        const place = await b.evaluate(`(function () {
          var tb = document.getElementById('theme-toggle-btn') || document.getElementById('home-theme-btn')
            || document.getElementById('m-theme-btn');
          var t = tb.getBoundingClientRect();
          var l = document.getElementById('fs-lang-btn');
          var lr = l ? l.getBoundingClientRect() : null;
          return { tCenter: t.top + t.height / 2, visible: t.width > 20 && t.height > 20,
            langCenter: lr ? lr.top + lr.height / 2 : null, langVisible: lr ? lr.width > 0 : false };
        })()`);
        assert(place.visible, page + ' theme button is not visible at ' + width + 'px');
        if (width === 390 && place.langVisible) {
          assert(Math.abs(place.tCenter - place.langCenter) < 14,
            page + ' theme button sits away from the other header controls at 390px: '
            + Math.round(place.tCenter) + ' vs ' + Math.round(place.langCenter));
        }

        const swapped = await b.evaluate(`(function () {
          var btn = document.getElementById('theme-toggle-btn') || document.getElementById('home-theme-btn')
            || document.getElementById('m-theme-btn');
          var icon = document.getElementById('theme-icon') || document.getElementById('home-theme-icon')
            || document.getElementById('m-theme-icon');
          var before = icon.innerHTML;
          var wasDark = document.documentElement.classList.contains('dark');
          btn.click();
          return { before: before, after: icon.innerHTML, wasDark: wasDark,
            nowDark: document.documentElement.classList.contains('dark') };
        })()`);
        assert.notEqual(swapped.before, swapped.after, page + ' theme icon did not change on click');
        assert.notEqual(swapped.wasDark, swapped.nowDark, page + ' theme did not switch on click');
        await b.evaluate(`(document.getElementById('theme-toggle-btn') || document.getElementById('home-theme-btn') || document.getElementById('m-theme-btn')).click()`);
      }
      if (PREVIEW) {
        for (const page of ['index.html', 'fitstreak-desktop/FitStreakDashboard.html', 'fitstreak-mobile/FitStreakMobile.html',
          'admin/AdminConsole.html', 'legal-terms/TermsOfService.html', 'tutorials/Tutorials.html']) {
          await b.goto(base + page);
          await sleep(300);
          const name = page === 'index.html' ? 'home' : page.split('/')[0];
          await b.screenshot(`${PREVIEW}/${name}-${width}.png`);
        }
      }
      assert.deepEqual(b.errors, []);
      console.log(width + 'px: ' + CONVERTED.length + ' pages converted cleanly, theme swaps, no overflow');
    } finally {
      await b.close();
    }
  }
  console.log('\nicon checks passed');
} finally {
  server.close();
}
