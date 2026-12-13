/**
 * Contest-copy checks: F1-F6 on the physical-activity dashboard, plus the rule
 * that an esports entry never moves a physical metric or an alert.
 */
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail: String(detail).slice(0, 240) });
  if (!ok) console.log('FAIL  ' + name + '  -> ' + detail);
};

const { server, port } = await startServer(ROOT, 0);
const base = `http://127.0.0.1:${port}/`;
const b = await launch({ width: 1440, height: 900 });
const q = (e) => b.evaluate(`(function(){try{return (${e});}catch(err){return '__ERR__:'+err.message;}})()`);
const count = (sel) => q(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const alertsText = async () => (await q(`document.getElementById('smart-alerts-container').textContent.replace(/\\s+/g,' ')`)) || '';
const metrics = async () => ({
  total: await b.text('#kpi-total-minutes'),
  days: await b.text('#kpi-active-days'),
  goal: await b.text('#goal-fraction-text'),
  pct: await b.text('#goal-percent-text'),
  alerts: await alertsText(),
  rows: await count('#history-list > div'),
});

try {
  await b.setViewport(1440, 900);
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html');
  await sleep(600);

  check('loads with no console errors', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;

  const m0 = await metrics();
  check('physical total is 180 min', m0.total === '180 min', m0.total);
  check('physical active days is 4 / 7', m0.days === '4 / 7', m0.days);
  check('goal reads 180 / 300 min', m0.goal === '180 / 300 min', m0.goal);
  check('goal ring at 60%', m0.pct === '60%', m0.pct);
  check('inactivity alert exact', m0.alerts.includes('No activity logged for 3 days. Time to move!'), m0.alerts);
  check('shortfall alert exact', m0.alerts.includes("You're 120 minutes short of this week's goal."), m0.alerts);
  check('history shows all 6 records including esports', m0.rows === 6, m0.rows);
  check('esports row is labelled tracked', (await q(`document.getElementById('history-list').textContent.includes('Tracked · not counted')`)) === true);
  check('chart lists 5 physical activities', (await count('#activity-chart > div')) === 7, await count('#activity-chart > div'));
  check('chart has a tracked-not-counted section', (await q(`document.getElementById('activity-chart').textContent.includes('Tracked, not counted as physical activity')`)) === true);
  check('chart shows esports 30 min outside the total', (await q(`document.getElementById('activity-chart').textContent.includes('Esports')`)) === true);

  // ---- the regression that matters: an esports entry changes nothing physical
  await b.click('#open-log-modal-btn');
  await b.setValue('#entry-activity-select', 'Esports');
  await b.setValue('#entry-minutes-input', '90');
  await b.click('[data-energy="5"]');
  await b.click('#save-entry-btn');
  await sleep(200);
  const m1 = await metrics();
  check('esports entry does not change total minutes', m1.total === m0.total, `${m0.total} -> ${m1.total}`);
  check('esports entry does not change active days', m1.days === m0.days, `${m0.days} -> ${m1.days}`);
  check('esports entry does not change goal progress', m1.goal === m0.goal && m1.pct === m0.pct, `${m0.goal}/${m0.pct} -> ${m1.goal}/${m1.pct}`);
  check('esports entry does not change either alert', m1.alerts === m0.alerts, m1.alerts);
  check('esports entry is still recorded in history', m1.rows === m0.rows + 1, m1.rows);
  check('tracked total now includes 90 more minutes', (await q(`document.getElementById('activity-chart').textContent.includes('120 min')`)) === true);
  check('trend and best day unchanged by esports', (await b.text('#trend-best-day')) === '65 min', await b.text('#trend-best-day'));

  // ---- a physical entry does move the metrics
  await b.click('#open-log-modal-btn');
  await b.setValue('#entry-activity-select', 'Walking');
  await b.setValue('#entry-minutes-input', '20');
  await b.click('[data-energy="3"]');
  await b.click('#save-entry-btn');
  await sleep(200);
  const m2 = await metrics();
  check('physical entry raises the total to 200', m2.total === '200 min', m2.total);
  check('physical entry raises active days to 5', m2.days === '5 / 7', m2.days);
  check('physical entry changes the shortfall alert', m2.alerts.includes("You're 100 minutes short of this week's goal."), m2.alerts);
  check('physical entry clears the inactivity alert', !m2.alerts.includes('No activity logged for 3 days'), m2.alerts);

  await b.reload();
  await sleep(400);
  const m3 = await metrics();
  check('state persists after reload', m3.total === '200 min' && m3.rows === 8, `${m3.total} / ${m3.rows}`);

  // clean the two test entries back out
  for (let i = 0; i < 2; i++) {
    await b.click('#history-list .delete-entry-btn');
    await sleep(120);
  }
  const m4 = await metrics();
  check('deleting both restores 180 min', m4.total === '180 min', m4.total);

  // ---- mobile layout
  await b.setViewport(390, 844);
  await b.goto(base + 'fitstreak-mobile/FitStreakMobile.html');
  await sleep(500);
  check('mobile loads with no console errors', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;
  const before = {
    mins: await b.text('#m-kpi-mins'),
    days: await b.text('#m-kpi-days'),
    alerts: await q(`document.getElementById('m-alerts-container').textContent`),
  };
  await b.click('#m-open-log-btn');
  await b.setValue('#m-activity-select', 'Esports');
  await b.setValue('#m-minutes-input', '45');
  await b.click('#m-modal .m-energy-btn[data-energy="4"]');
  await b.click('#m-form button[type="submit"]');
  await sleep(200);
  check('mobile: esports entry leaves total unchanged', (await b.text('#m-kpi-mins')) === before.mins, await b.text('#m-kpi-mins'));
  check('mobile: esports entry leaves active days unchanged', (await b.text('#m-kpi-days')) === before.days, await b.text('#m-kpi-days'));
  check('mobile: esports entry leaves alerts unchanged', (await q(`document.getElementById('m-alerts-container').textContent`)) === before.alerts);
  // ---- fresh phone: the mobile layout's own default week must match the laptop's
  await q('localStorage.clear()');
  await b.reload();
  await sleep(500);
  check('fresh phone: total is 180 min', (await b.text('#m-kpi-mins')) === '180 min', await b.text('#m-kpi-mins'));
  check('fresh phone: active days is 4 / 7', (await b.text('#m-kpi-days')) === '4 / 7', await b.text('#m-kpi-days'));
  check('fresh phone: goal is 180 / 300 min', (await b.text('#m-goal-fraction')) === '180 / 300 min', await b.text('#m-goal-fraction'));
  const freshAlerts = await q(`document.getElementById('m-alerts-container').textContent.replace(/\\s+/g,' ')`);
  check('fresh phone: exact inactivity alert', freshAlerts.includes('No activity logged for 3 days. Time to move!'), freshAlerts);
  check('fresh phone: exact 120-minute shortfall alert', freshAlerts.includes("You're 120 minutes short of this week's goal."), freshAlerts);

  check('mobile: no horizontal overflow', (await q('document.documentElement.scrollWidth - window.innerWidth')) <= 1, await q('document.documentElement.scrollWidth - window.innerWidth'));

  // ---- every remaining screen loads clean at both widths
  for (const file of ['esports-directory/EsportsDirectory.html', 'global-discovery/TraditionalGlobalDiscovery.html',
    'sports-customization/SportsCustomizationDashboard.html', 'onboarding-tutorial/OnboardingTutorial.html',
    'legal-terms/TermsOfService.html', 'legal-privacy/PrivacyPolicy.html', 'legal-ip/IntellectualProperty.html',
    'legal-disclaimers/Disclaimers.html']) {
    for (const w of [1440, 390]) {
      await b.setViewport(w, w < 600 ? 800 : 900);
      await b.goto(base + file);
      await sleep(220);
      check(`${file} at ${w}px loads clean`, b.errors.length === 0, JSON.stringify(b.errors));
      b.errors.length = 0;
      check(`${file} at ${w}px has no overflow`, (await q('document.documentElement.scrollWidth - window.innerWidth')) <= 1, await q('document.documentElement.scrollWidth - window.innerWidth'));
    }
  }
  check('no dead links to removed admin or pricing screens', (await q(`Array.from(document.querySelectorAll('a[href]')).filter(a => /admin|pricing/i.test(a.getAttribute('href'))).length`)) === 0);
} finally {
  await b.close();
  server.close();
}

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
const report = ['# FitStreak contest-copy test report', '', `Run: ${new Date().toISOString()}`,
  `Result: **${passed} passed, ${failed} failed** (${results.length} checks)`, '',
  '| # | Check | Result | Detail |', '| --- | --- | --- | --- |',
  ...results.map((r, i) => `| ${i + 1} | ${r.name.replace(/\|/g, '/')} | ${r.ok ? 'pass' : '**FAIL**'} | ${r.detail.replace(/\|/g, '/')} |`), ''].join('\n');
fs.writeFileSync(path.join(ROOT, 'tests/contest-report.md'), report);
console.log(`\n${passed} passed, ${failed} failed of ${results.length}`);
process.exit(failed ? 1 : 0);
