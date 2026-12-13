/** Run python3 tests/narrate.py first, then node tests/record-tutorials.mjs.
 * One visual segment per caption cue. Records the actual app with sample data in
 * a fresh Chrome profile per lesson. Set TUTORIAL_BASE_URL to record a deployment.
 */
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'assets/tutorials');
const FRAMES = path.join(ROOT, 'tests/.frames');
const FF = process.env.FFMPEG || 'ffmpeg';
const FPS = 8;
const desktop = 'fitstreak-desktop/FitStreakDashboard.html';
const mobile = 'fitstreak-mobile/FitStreakMobile.html';
const lesson = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/tutorials-data.js'), 'utf8'), lesson);

const CLIPS = [
  { url: desktop, groups: [
    [[0, `show('#kpi-total-minutes')`]],
    [[0, `show('#goal-fraction-text')`]],
    [[0, `show('#fs-sensors h2')`], [0.54, `show('[data-walk-start]')`]],
    [[0, `show('#fs-automations h2')`], [0.56, `show('#fs-push-btn')`]],
  ]},
  { url: mobile, phone: true, groups: [
    [[0, `show('#m-open-log-btn')`], [0.22, `click('#m-open-log-btn'); show('#m-date-input')`]],
    [[0, `val('#m-activity-select','Walking'); show('#m-activity-select')`], [0.52, `click('[data-m-mcq="Brisk Walk"]'); show('[data-m-mcq="Brisk Walk"]')`]],
    [[0, `val('#m-minutes-input','30'); show('#m-minutes-input')`], [0.34, `click('#m-form [data-energy="3"]')`], [0.65, `click('#m-form button[type="submit"]'); expect(q('#m-modal').hidden, 'saved phone session')`]],
    [[0, `click('[data-mtab="history"]')`], [0.23, `expect(q('#m-history-list').textContent.includes('Brisk Walk'), 'walk in phone history'); show('#m-history-list')`]],
  ]},
  { url: desktop, groups: [
    [[0, `show('#edit-goal-toggle-btn')`], [0.19, `click('#edit-goal-toggle-btn'); show('#goal-input')`], [0.43, `val('#goal-input','250')`], [0.73, `click('#goal-edit-form button[type="submit"]'); show('#goal-fraction-text')`]],
    [[0, `click('[data-tab="history"]'); show('#full-history-mirror')`], [0.47, `click('[data-tab="overview"]'); show('#search-input')`]],
    [[0, `click('#fs-menu-btn')`], [0.22, `show('#fs-menu-panel a[href$="?backup=1"]')`], [0.42, `click('#fs-menu-btn'); click('#open-backup-btn')`], [0.58, `show('#backup-modal [data-export-json]')`], [0.80, `show('#backup-modal [data-export-csv]')`]],
    [[0, `val('#restore-json-input', JSON.stringify([{date:'2026-11-30',activity:'Walking',detail:'Brisk Walk',minutes:20,energy:4}])); click('#restore-json-btn'); expect(document.body.textContent.includes('Merge into my log'),'restore preview opened')`]],
  ]},
  { url: desktop, groups: [
    [[0, `show('#log-esports-btn')`], [0.52, `click('#log-esports-btn'); show('#esports-note')`]],
    [[0, `click('[data-mcq-val="Valorant"]'); val('#entry-minutes-input','45'); show('#entry-minutes-input')`], [0.65, `click('#save-entry-btn'); expect(q('#activity-modal').hidden,'saved esports entry')`]],
    [[0, `show('#esports-stats')`]],
    [[0, `show('#fs-esp-session h2')`], [0.24, `click('#fs-esp-start')`], [0.70, `click('#fs-esp-stop'); expect(q('#fs-esp-readout').textContent.includes('Saved'),'timer saved')`]],
  ]},
  { url: desktop, groups: [
    [[0, `click('#fs-lang-btn')`], [0.51, `click('#fs-lang [data-lang="hi"]'); show('#fs-lang-btn')`], [0.78, `click('#fs-lang-btn'); click('#fs-lang [data-lang="en"]')`]],
    [[0, `click('#fs-a11y-btn')`], [0.72, `click('#fs-a11y-close')`]],
    [[0, `click('#fs-menu-btn')`], [0.26, `show('#fs-menu-panel [data-easy-toggle]')`], [0.48, `click('#fs-menu-panel [data-easy-toggle]'); click('#fs-menu-btn'); show('#fs-easy-summary')`]],
    [[0, `show('[data-easy-tour]')`], [0.19, `click('[data-easy-tour]')`], [0.54, `click('[data-tour-next]')`], [0.84, `click('[data-tour-skip]')`]],
  ]},
];

const local = process.env.TUTORIAL_BASE_URL ? null : await startServer(ROOT, 0);
const base = new URL(process.env.TUTORIAL_BASE_URL || `http://127.0.0.1:${local.port}/`);
const code = String.raw`
  const q = (s) => { const n = document.querySelector(s); if (!n) throw new Error('Missing tutorial target: '+s); return n; };
  const expect = (pass, detail) => { if (!pass) throw new Error(detail); };
  const mark = (n) => {
    document.querySelectorAll('[data-record-highlight]').forEach(el => el.remove());
    const r = n.getBoundingClientRect();
    if (!r.width || !r.height) throw new Error('Hidden tutorial target: '+n.id);
    const ring = document.createElement('div'); ring.dataset.recordHighlight = '';
    const left = Math.max(3,r.left-4), top = Math.max(3,r.top-4);
    ring.style.cssText = 'position:fixed;z-index:129;pointer-events:none;border:3px solid #22ad68;border-radius:9px;box-shadow:0 0 0 2px #fff;'
      +'top:'+top+'px;left:'+left+'px;width:'+Math.max(0,Math.min(innerWidth-left-4,r.right+4-left))+'px;height:'+Math.max(0,Math.min(innerHeight-top-4,r.bottom+4-top))+'px';
    document.body.appendChild(ring);
  };
  const show = (s) => {
    const n=q(s);
    n.scrollIntoView({block:'center',behavior:'instant'});
    window.__recordTarget = n;
    mark(n);
  };
  window.__recordRefresh = () => { if (window.__recordTarget?.isConnected) mark(window.__recordTarget); };
  const click = (s) => { const n=q(s); n.click(); window.__recordTarget = null; document.querySelectorAll('[data-record-highlight]').forEach(el => el.remove()); };
  const val = (s,v) => { const n=q(s); n.value=v; ['input','change'].forEach(type=>n.dispatchEvent(new Event(type,{bubbles:true}))); };
`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

try {
  for (const [i, clip] of lesson.window.FITSTREAK_TUTORIALS.entries()) {
    if (process.argv[2] && !clip.id.startsWith(process.argv[2])) continue;
    const { url, phone, groups } = CLIPS[i];
    if (groups.length !== clip.captions.length) throw new Error(`Cue count differs for ${clip.id}`);
    const dir = path.join(FRAMES, clip.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const b = await launch({ width: phone ? 430 : 1280, height: phone ? 890 : 800 });
    const timeline = [];
    try {
      await b.goto(new URL('', base).href);
      await b.evaluate(`localStorage.clear();localStorage.setItem('fitstreak_welcomed_v1','true');localStorage.setItem('fitstreak_consent_v1',JSON.stringify({choice:'accepted'}));sessionStorage.setItem('fs_note_popup_seen','1');`);
      const appUrl = new URL(process.env.TUTORIAL_BASE_URL ? url.replace(/\.html$/, '') : url, base);
      appUrl.searchParams.set('demo', '1');
      await b.goto(appUrl.href);
      await b.waitFor(`!!document.querySelector('#fs-menu-panel [data-easy-toggle]') && !!document.querySelector(${JSON.stringify(phone ? '#m-open-log-btn' : '#kpi-total-minutes')})`);
      await sleep(950);
      await b.evaluate(`document.querySelector('#fs-auto-alert button')?.click()`);
      for (const [n, group] of groups.entries()) {
        const cue = clip.captions[n];
        for (const [j, [fraction, js]] of group.entries()) {
          await b.evaluate(`(() => { ${code} ${js}; })()`);
          const begin = cue.start + fraction * (cue.end - cue.start);
          const end = j + 1 === group.length ? cue.end : cue.start + group[j + 1][0] * (cue.end - cue.start);
          const frames = Math.round(end * FPS) - Math.round(begin * FPS);
          const captured = Math.min(6, frames);
          const from = timeline.length;
          for (let k = 0; k < captured; k++) {
            const frame = `shot${String(from+k).padStart(4,'0')}.png`;
            await b.evaluate(`window.__recordRefresh?.()`);
            await b.screenshot(path.join(dir, frame));
            timeline.push(frame);
            await sleep(65);
          }
          for (let k = captured; k < frames; k++) timeline.push(timeline.at(-1));
        }
      }
      if (b.errors.length) throw new Error(b.errors.join('\n'));
    } finally { await b.close(); }
    for (const [n, frame] of timeline.entries()) fs.linkSync(path.join(dir, frame), path.join(dir, `f${String(n).padStart(4,'0')}.png`));
    execFileSync(FF, ['-v','error','-y','-framerate',String(FPS),'-i',path.join(dir,'f%04d.png'),
      '-i',path.join(OUT,clip.id+'.mp3'),'-vf','tpad=stop_mode=clone:stop_duration=0.25',
      '-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k',
      '-shortest','-movflags','+faststart',path.join(OUT,clip.id+'.mp4')], { stdio: 'inherit' });
    console.log(`Recorded ${clip.id} (${clip.duration}s)`);
  }
} finally { if (local) local.server.close(); }
