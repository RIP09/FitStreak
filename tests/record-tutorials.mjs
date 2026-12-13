/**
 * Records the in-app tutorial clips from this build.
 *
 * Pipeline, in order:
 *   1. python3 tests/narrate.py        -> writes the narration .mp3 files and captions
 *   2. node tests/record-tutorials.mjs -> drives the app, captures frames, muxes audio
 *
 * Frame capture: a screenshot every ~120 ms while a scripted walkthrough runs, then FFmpeg
 * encodes the frames at the measured frame rate and muxes the narration, padding the last frame
 * so the clip matches the audio exactly. Everything is recorded from the live DOM, so the clips
 * cannot drift from the app.
 */
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'assets/tutorials');
const FRAMES = path.join(ROOT, 'tests/.frames');
const FF = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';

const CLIPS = [
  { id: '01-getting-started', url: 'fitstreak-desktop/FitStreakDashboard.html?demo=1', steps: [
    { ms: 3500, js: `window.scrollTo(0,0)` },
    { ms: 4000, js: `document.getElementById('kpi-total-minutes').scrollIntoView({block:'center'})` },
    { ms: 4500, js: `document.getElementById('smart-alerts-container').scrollIntoView({block:'center'})` },
    { ms: 4000, js: `document.getElementById('goal-fraction-text').scrollIntoView({block:'center'})` },
    { ms: 4000, js: null }
  ]},
  { id: '02-log-an-activity', url: 'fitstreak-desktop/FitStreakDashboard.html?demo=1', steps: [
    { ms: 3000, js: `window.scrollTo(0,0)` },
    { ms: 2500, js: `document.getElementById('open-log-modal-btn').click()` },
    { ms: 2500, js: `document.getElementById('entry-minutes-input').value='30';document.getElementById('entry-minutes-input').dispatchEvent(new Event('input',{bubbles:true}))` },
    { ms: 2000, js: `document.querySelector('[data-energy="4"]').click()` },
    { ms: 3000, js: `document.getElementById('save-entry-btn').click()` },
    { ms: 3500, js: `document.getElementById('history-list').scrollIntoView({block:'center'})` },
    { ms: 3000, js: null }
  ]},
  { id: '03-goal-history-menu', url: 'fitstreak-desktop/FitStreakDashboard.html?demo=1', steps: [
    { ms: 2500, js: `window.scrollTo(0,0)` },
    { ms: 2500, js: `document.getElementById('edit-goal-toggle-btn').click()` },
    { ms: 2500, js: `document.getElementById('goal-input').value='250';document.getElementById('goal-input').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#goal-edit-form button[type="submit"]').click()` },
    { ms: 3000, js: `document.getElementById('history-list').scrollIntoView({block:'center'})` },
    { ms: 2500, js: `document.getElementById('fs-menu-btn').click()` },
    { ms: 3500, js: null }
  ]},
  { id: '04-esports', url: 'fitstreak-desktop/FitStreakDashboard.html?demo=1', steps: [
    { ms: 3000, js: `document.getElementById('esports-panel').scrollIntoView({block:'center'})` },
    { ms: 3000, js: `document.getElementById('log-esports-btn').click()` },
    { ms: 2500, js: `document.getElementById('entry-minutes-input').value='45';document.getElementById('entry-minutes-input').dispatchEvent(new Event('input',{bubbles:true}))` },
    { ms: 2500, js: `document.getElementById('save-entry-btn').click()` },
    { ms: 3500, js: `document.getElementById('esports-panel').scrollIntoView({block:'center'})` },
    { ms: 3500, js: `document.getElementById('kpi-total-minutes').scrollIntoView({block:'center'})` },
    { ms: 2500, js: null }
  ]},
  { id: '05-easy-mode-and-hindi', url: 'fitstreak-desktop/FitStreakDashboard.html?demo=1', steps: [
    { ms: 2500, js: `window.scrollTo(0,0)` },
    { ms: 2000, js: `document.getElementById('fs-menu-btn').click()` },
    { ms: 3000, js: `document.querySelector('[data-easy-toggle]').click()` },
    { ms: 2000, js: `document.getElementById('fs-menu-btn').click()` },
    { ms: 3500, js: `document.querySelector('[data-easy-tour]') && document.querySelector('[data-easy-tour]').click()` },
    { ms: 2000, js: `document.querySelector('[data-tour-skip]') && document.querySelector('[data-tour-skip]').click()` },
    { ms: 2500, js: null }
  ]}
];

const only = process.argv[2];
const selected = only ? CLIPS.filter((c) => c.id.startsWith(only)) : CLIPS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;
const b = await launch({ width: 1280, height: 760 });

try {
  await b.goto(base + 'index.html');
  await b.evaluate(`localStorage.clear();localStorage.setItem('fitstreak_welcomed_v1','true');localStorage.setItem('fitstreak_consent_v1',JSON.stringify({choice:'accepted'}));`);
  for (const clip of selected) {
    const dir = path.join(FRAMES, clip.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    await b.goto(base + clip.url);
    await sleep(900);
    let frame = 0;
    const totalMs = clip.steps.reduce((s, x) => s + x.ms, 0);
    for (const step of clip.steps) {
      if (step.js) { try { await b.evaluate(`(function(){${step.js}})`); } catch (e) { console.log('step error', clip.id, e.message); } }
      const until = Date.now() + step.ms;
      while (Date.now() < until) {
        await b.screenshot(path.join(dir, 'f' + String(frame).padStart(4, '0') + '.png'));
        frame++;
        await sleep(60);
      }
    }
    const fps = Math.max(4, Math.round(frame / (totalMs / 1000)));
    const audio = path.join(OUT, clip.id + '.mp3');
    if (!fs.existsSync(audio)) { console.log('missing narration for', clip.id); continue; }
    const audioDur = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', audio]).toString().trim());
    const pad = Math.max(0, audioDur - frame / fps + 0.4);
    const out = path.join(OUT, clip.id + '.mp4');
    const args = ['-y', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.png'), '-i', audio];
    if (pad > 0.05) args.push('-vf', `tpad=stop_mode=clone:stop_duration=${pad.toFixed(2)}`);
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', out);
    execFileSync(FF, args, { stdio: 'pipe' });
    console.log('rendered', clip.id, frame, 'frames at', fps, 'fps ->', path.basename(out), (fs.statSync(out).size / 1024 | 0) + 'KB');
  }
} finally {
  await b.close();
  server.close();
}
