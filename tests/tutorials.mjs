import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
const local = process.env.TUTORIAL_BASE_URL ? null : await startServer(new URL('../', import.meta.url).pathname, 0);
const base = new URL(process.env.TUTORIAL_BASE_URL || `http://127.0.0.1:${local.port}/`);
const desktop = 'fitstreak-desktop/FitStreakDashboard';
const phone = 'fitstreak-mobile/FitStreakMobile';
const onboard = 'onboarding-tutorial/OnboardingTutorial';
const expected = ['Find any section', 'Change language', 'Browse activities', 'Make the app easier to read'];
const preview = process.env.TUTORIAL_PREVIEW_DIR;

try {
  for (const width of [1280, 390, 320]) {
    const b = await launch({ width, height: 740 });
    const goto = async (path) => {
      const url = new URL(path ? path + (local ? '.html' : '') : '', base);
      await b.goto(url.href);
      await b.waitFor(`!!document.querySelector('#fs-menu-panel [data-easy-toggle]') && (!document.querySelector('#fs-preloader') || getComputedStyle(document.querySelector('#fs-preloader')).visibility === 'hidden')`);
    };
    try {
      await goto('');
      await b.evaluate(`localStorage.setItem('fitstreak_welcomed_v1','true');localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');sessionStorage.setItem('fs_note_popup_seen','1');`);
      for (const target of ['', width === 1280 ? desktop : phone]) {
        await goto(target);
        if (target) await b.click(width === 1280 ? '[data-tab="history"]' : '[data-mtab="history"]');
        await b.evaluate('window.FS_UX.tour()');
        await b.waitFor(`!document.querySelector('#fs-tour').hidden && !!document.querySelector('[data-tour-next]')`);
        const titles = [];
        for (;;) {
          await sleep(235);
          const title = await b.text('#fs-tour-title');
          assert(!titles.includes(title), 'tour repeats a step');
          titles.push(title);
          const layout = await b.evaluate(`(() => {
            const card = document.querySelector('#fs-tour-card');
            const r = card.getBoundingClientRect();
            const ring = document.querySelector('#fs-tour-ring').getBoundingClientRect();
            const selected = document.querySelector(document.querySelector('#fs-tour').dataset.target).getBoundingClientRect();
            const header = document.querySelector('body header').getBoundingClientRect();
            const buttons = [...card.querySelectorAll('button')].every(btn => {
              const p = btn.getBoundingClientRect();
              return p.top >= r.top && p.bottom <= r.bottom && btn.contains(document.elementFromPoint(p.x+p.width/2,p.y+p.height/2));
            });
            const alert = document.querySelector('#fs-auto-alert');
            return { bounds: r.left >= 0 && r.top >= 0 && r.right <= document.documentElement.clientWidth && r.bottom <= innerHeight,
              width: r.width, target: ring.width > 0 && ring.height > 0 && ring.top <= selected.top + 6 && ring.bottom >= selected.bottom - 6 && (r.top >= ring.bottom || r.bottom <= ring.top), buttons,
              header: header.bottom <= 0 || header.top >= r.bottom || r.top >= header.bottom,
              toast: Boolean(alert && getComputedStyle(alert).display !== 'none') };
          })()`);
          assert(layout.bounds && layout.target && layout.buttons && layout.header && !layout.toast,
            `${title} at ${width}px: ${JSON.stringify(layout)}`);
          if (width <= 390) assert.equal(layout.width, width - 20);
          if (preview) await b.screenshot(`${preview}/tour-${target ? 'app' : 'home'}-${width}-${titles.length}.png`);
          if (titles.length === 2) {
            await b.click('[data-tour-back]');
            assert.equal(await b.text('#fs-tour-title'), titles[0]);
            await b.click('[data-tour-next]');
            assert.equal(await b.text('#fs-tour-title'), title);
          }
          const done = await b.text('[data-tour-next]') === 'Done';
          await b.click('[data-tour-next]');
          if (done) break;
          assert(titles.length <= 12);
        }
        assert(await b.evaluate(`document.querySelector('#fs-tour').hidden`));
        assert(expected.every(title => titles.includes(title)));
        if (target) assert.equal(titles.length, 12, titles.join(', ')); else assert.equal(titles.length, 6);
        console.log(`${width}px ${target || 'home'}: ${titles.length} tour steps`);
      }
      await goto(onboard);
      for (let step = 1; step <= 4; step++) {
        assert.equal(await b.text('#ob-step-pill'), `Step ${step} of 4`);
        assert.equal(await b.evaluate(`document.querySelector('[aria-current="step"]').dataset.obStep`), String(step));
        if (step < 4) await b.click('#ob-next-btn');
      }
      if (preview) await b.screenshot(`${preview}/onboarding-${width}.png`);
      await b.click('#ob-next-btn');
      await b.waitFor(`location.pathname.includes('${width === 1280 ? desktop : phone}')`);
      if (width === 1280) {
        await goto('tutorials/Tutorials');
        for (let index = 0; index < 5; index++) {
          await b.click(`[data-clip="${index}"]`);
          await b.waitFor(`document.querySelector('#tut-video').readyState >= 2 && document.querySelector('#tut-track').readyState === 2`);
          assert.equal(await b.evaluate(`document.querySelector('#tut-track').track.cues.length`), 4);
        }
      }
      assert.deepEqual(b.errors, []);
    } finally { await b.close(); }
  }
} finally { if (local) local.server.close(); }
