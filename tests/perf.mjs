/**
 * Measurement run: for every page at six widths, record the first paint, the
 * DOMContentLoaded and load times, the request count and the transferred bytes.
 * Chrome only: these numbers say what a Chromium engine does on this machine,
 * they are not a claim about Safari or a real phone.
 *
 * Writes tests/perf-report.md (git-ignored) and prints a summary.
 */
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const WIDTHS = [320, 390, 768, 1024, 1280, 1440];

const PAGES = [
  'index.html',
  'fitstreak-desktop/FitStreakDashboard.html',
  'fitstreak-mobile/FitStreakMobile.html',
  'tutorials/Tutorials.html',
  'esports-directory/EsportsDirectory.html',
  'multi-sports/MultiSports.html',
  'global-discovery/TraditionalGlobalDiscovery.html',
  'sports-customization/SportsCustomizationDashboard.html',
  'onboarding-tutorial/OnboardingTutorial.html',
  'notes/EsportsNote.html',
  'notes/FAQ.html',
  'legal-terms/TermsOfService.html',
  'legal-privacy/PrivacyPolicy.html',
  'legal-ip/IntellectualProperty.html',
  'legal-disclaimers/Disclaimers.html',
  'admin/AdminConsole.html'
];

const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;
const rows = [];

const b = await launch({ width: 1280, height: 900 });
try {
  await b.send('Network.enable');
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    try {
      localStorage.setItem('fitstreak_welcomed_v1','true');
      localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');
      sessionStorage.setItem('fs_note_popup_seen','1');
    } catch (e) {}` });

  let bytes = 0;
  let requests = 0;
  b.on('Network.requestWillBeSent', () => { requests += 1; });
  b.on('Network.loadingFinished', (p) => { bytes += p.encodedDataLength || 0; });

  for (const width of WIDTHS) {
    await b.setViewport(width, width < 600 ? 760 : 900);
    for (const page of PAGES) {
      bytes = 0;
      requests = 0;
      await b.send('Network.clearBrowserCache');
      await b.goto(base + page);
      await sleep(400);
      const timing = await b.evaluate(`(function () {
        var nav = performance.getEntriesByType('navigation')[0] || {};
        var paint = performance.getEntriesByType('paint').filter(function (p) { return p.name === 'first-contentful-paint'; })[0];
        return {
          fcp: Math.round(paint ? paint.startTime : 0),
          dcl: Math.round(nav.domContentLoadedEventEnd || 0),
          load: Math.round(nav.loadEventEnd || 0)
        };
      })()`);
      rows.push({
        page, width,
        requests,
        kb: Math.round(bytes / 1024),
        fcp: timing.fcp, dcl: timing.dcl, load: timing.load
      });
    }
  }
} finally {
  await b.close();
  server.close();
}

const worst = (key) => rows.slice().sort((a, z) => z[key] - a[key]).slice(0, 3);
const report = ['# FitStreak measurement run', '',
  `Run: ${new Date().toISOString()}`,
  'Engine: headless Chromium on this machine, cold cache, local static server.',
  'These numbers describe Chromium here. They are not a Safari or real-device measurement.', '',
  '## Heaviest pages by transferred bytes', '',
  '| Page | Width | Requests | KB | First paint | DOMContentLoaded | Load |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...worst('kb').map((r) => `| ${r.page} | ${r.width} | ${r.requests} | ${r.kb} | ${r.fcp} ms | ${r.dcl} ms | ${r.load} ms |`),
  '', '## Slowest pages by load time', '',
  '| Page | Width | Requests | KB | First paint | DOMContentLoaded | Load |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...worst('load').map((r) => `| ${r.page} | ${r.width} | ${r.requests} | ${r.kb} | ${r.fcp} ms | ${r.dcl} ms | ${r.load} ms |`),
  '', '## Every page', '',
  '| Page | Width | Requests | KB | First paint | DOMContentLoaded | Load |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.page} | ${r.width} | ${r.requests} | ${r.kb} | ${r.fcp} ms | ${r.dcl} ms | ${r.load} ms |`),
  ''].join('\n');

fs.writeFileSync(path.join(ROOT, 'tests/perf-report.md'), report);
console.log(report.split('## Every page')[0]);
console.log(rows.length + ' measurements written to tests/perf-report.md');
