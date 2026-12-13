/**
 * Contest-copy checks: F1-F6 on the physical-activity dashboard, the empty-first
 * log with opt-in demo data, the esports rule (tracked, never counted), the
 * shared section menu and logo link, and the phone layout's edit/delete parity.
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
  rows: await count('#history-list .delete-entry-btn'),
});

try {
  await b.setViewport(1440, 900);
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html');
  await q('localStorage.clear()');
  await b.send('Page.navigate', { url: base + 'fitstreak-desktop/FitStreakDashboard.html' });
  await sleep(260);
  check('preloader covers the first load', (await q(`!!document.getElementById('fs-preloader')`)) === true);
  await sleep(1500);
  check('preloader clears itself', (await q(`!!document.getElementById('fs-preloader')`)) === false);
  check('loads with no console errors', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;

  // ---- first run: welcome sheet, guided tour
  check('first run shows the welcome sheet', (await q(`!!document.getElementById('fs-welcome') && !document.getElementById('fs-welcome').hidden`)) === true);
  await b.click('[data-welcome-tour]');
  await sleep(800);
  check('welcome starts the guided tour', (await q(`!document.getElementById('fs-tour').hidden`)) === true);
  check('tour has a step counter', (await q(`document.getElementById('fs-tour-card').textContent.includes('1 / ')`)) === true);
  await b.click('[data-tour-next]');
  await sleep(600);
  check('tour advances', (await q(`document.getElementById('fs-tour-card').textContent.includes('2 / ')`)) === true);
  await b.click('[data-tour-skip]');
  await sleep(200);
  check('tour can be skipped', (await q(`document.getElementById('fs-tour').hidden`)) === true);
  await sleep(600);
  check('the esports note opens on entry', (await q(`!!document.getElementById('fs-note-pop') && !document.getElementById('fs-note-pop').hidden`)) === true);
  check('the note explains why esports is separate', (await q(`document.getElementById('fs-note-pop').textContent.includes('ईस्पोर्ट्स')`)) === true);
  check('the note links to the full page', (await q(`!!document.querySelector('#fs-note-pop a[href*="EsportsNote"]')`)) === true);
  await b.click('[data-note-close]');
  await sleep(200);
  check('the note is dismissible', (await q(`document.getElementById('fs-note-pop').hidden`)) === true);
  await b.reload();
  await sleep(1200);
  check('the note does not nag twice in one session', (await q(`!document.getElementById('fs-note-pop') || document.getElementById('fs-note-pop').hidden`)) === true);
  check('welcome is marked as seen', (await q(`JSON.parse(localStorage.getItem('fitstreak_welcomed_v1'))`)) === true);
  check('storage consent bar appears on a first visit', (await q(`!!document.getElementById('fs-consent')`)) === true);
  check('consent bar says what is stored', (await q(`document.getElementById('fs-consent').textContent.includes('local storage')`)) === true);
  await b.click('[data-consent-ok]');
  await sleep(200);
  check('consent is remembered', (await q(`JSON.parse(localStorage.getItem('fitstreak_consent_v1')).choice`)) === 'accepted');
  await b.reload();
  await sleep(700);
  check('consent bar does not come back', (await q(`!!document.getElementById('fs-consent')`)) === false);

  // ---- A first-time browser starts empty: nothing is pre-filled
  const empty = await metrics();
  check('fresh log: total is 0 min', empty.total === '0 min', empty.total);
  check('fresh log: 0 / 7 active days', empty.days === '0 / 7', empty.days);
  check('fresh log: goal reads 0 / 300 min', empty.goal === '0 / 300 min', empty.goal);
  check('fresh log: no saved rows', empty.rows === 0, empty.rows);
  check('fresh log: empty state explains itself', (await q(`document.getElementById('fs-empty-state').textContent.includes('No sessions saved yet')`)) === true);
  check('fresh log: empty state offers the demo button', (await q(`!!document.querySelector('.empty-demo-btn')`)) === true);
  check('fresh log: demo banner is hidden', (await q(`document.getElementById('demo-banner').hidden`)) === true);
  check('fresh log: asks for a first session', empty.alerts.includes('No activity logged yet'), empty.alerts);

  // ---- F1/F5 on real data: the numbers build up from zero
  await b.click('#open-log-modal-btn');
  await b.setValue('#entry-activity-select', 'Walking');
  await b.setValue('#entry-minutes-input', '30');
  await b.click('[data-energy="4"]');
  await b.click('#save-entry-btn');
  await sleep(200);
  const real = await metrics();
  check('real entry: total is 30 min', real.total === '30 min', real.total);
  check('real entry: 1 / 7 active days', real.days === '1 / 7', real.days);
  check('real entry: goal reads 30 / 300 min', real.goal === '30 / 300 min', real.goal);
  check('real entry: ring at 10%', real.pct === '10%', real.pct);
  check('real entry: one saved row', real.rows === 1, real.rows);
  check('real entry: shortfall alert recomputed', real.alerts.includes("You're 270 minutes short of this week's goal."), real.alerts);
  check('real entry: inactivity alert cleared', !real.alerts.includes('No activity logged'), real.alerts);
  check('real entry: still no demo banner', (await q(`document.getElementById('demo-banner').hidden`)) === true);

  await b.reload();
  await sleep(400);
  check('real entry survives a reload', (await b.text('#kpi-total-minutes')) === '30 min', await b.text('#kpi-total-minutes'));

  // ---- deleting the only entry returns to the empty state instead of re-seeding
  await b.click('#history-list .delete-entry-btn');
  await sleep(200);
  check('deleting the last entry restores the empty state', (await q(`!!document.getElementById('fs-empty-state')`)) === true);
  check('deleting the last entry zeroes the total', (await b.text('#kpi-total-minutes')) === '0 min', await b.text('#kpi-total-minutes'));

  // ---- demo data is opt-in, one click, and labelled
  await b.click('.empty-demo-btn');
  await sleep(250);
  const m0 = await metrics();
  check('demo load: physical total is 180 min', m0.total === '180 min', m0.total);
  check('demo load: physical active days is 4 / 7', m0.days === '4 / 7', m0.days);
  check('demo load: goal reads 180 / 300 min', m0.goal === '180 / 300 min', m0.goal);
  check('demo load: goal ring at 60%', m0.pct === '60%', m0.pct);
  check('demo load: inactivity alert exact', m0.alerts.includes('No activity logged for 3 days. Time to move!'), m0.alerts);
  check('demo load: shortfall alert exact', m0.alerts.includes("You're 120 minutes short of this week's goal."), m0.alerts);
  check('demo load: history shows all 6 records including esports', m0.rows === 6, m0.rows);
  check('demo load: banner names the demo and offers a clear', (await q(`!document.getElementById('demo-banner').hidden && !!document.getElementById('demo-banner-clear')`)) === true);
  check('esports row is labelled tracked', (await q(`document.getElementById('history-list').textContent.includes('Tracked · not counted')`)) === true);
  check('chart lists 5 physical activities', (await count('#activity-chart > div')) === 7, await count('#activity-chart > div'));
  check('chart has a tracked-not-counted section', (await q(`document.getElementById('activity-chart').textContent.includes('Tracked, not counted as physical activity')`)) === true);
  check('chart shows esports 30 min outside the total', (await q(`document.getElementById('activity-chart').textContent.includes('Esports')`)) === true);

  // ---- the esports panel explains the rule and counts esports on its own
  const esportsPanel = await q(`document.getElementById('esports-panel').textContent.replace(/\\s+/g,' ')`);
  check('esports panel says tracked, not counted', esportsPanel.includes('tracked, not counted'), esportsPanel.slice(0, 120));
  check('esports panel shows the week total', esportsPanel.includes('30 min'), esportsPanel.slice(0, 200));
  check('esports panel names the top title', esportsPanel.includes('BGMI'), esportsPanel.slice(0, 240));
  check('esports panel states the physical/esports split', esportsPanel.includes('180 physical minutes') && esportsPanel.includes('30 esports minutes'), esportsPanel.slice(0, 320));

  // ---- the regression that matters: an esports entry changes nothing physical
  await b.click('#log-esports-btn');
  await sleep(150);
  check('esports button opens the log preset to Esports', (await q(`document.getElementById('entry-activity-select').value`)) === 'Esports');
  check('esports note appears in the dialog', (await q(`document.getElementById('esports-note').hidden`)) === false);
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
  check('esports panel picks up the new session', (await q(`document.getElementById('esports-stats').textContent.includes('120 min')`)) === true);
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

  // ---- F3 on the demo week: edit recalculates every metric
  await b.click('#history-list .edit-entry-btn');
  await sleep(150);
  await b.setValue('#entry-minutes-input', '60');
  await b.click('#save-entry-btn');
  await sleep(200);
  const edited = await metrics();
  check('edit recalculates the total', edited.total !== '180 min', edited.total);
  check('edit keeps the record count', edited.rows === 6, edited.rows);
  await b.click('#history-list .edit-entry-btn');
  await sleep(150);
  await b.setValue('#entry-minutes-input', '45');
  await b.click('#save-entry-btn');
  await sleep(200);

  // ---- F4 filters still work on the demo week
  await b.setValue('#search-input', 'cricket');
  await sleep(120);
  check('search narrows the history', (await count('#history-list .delete-entry-btn')) === 1, await count('#history-list .delete-entry-btn'));
  await b.click('#clear-filters-btn');
  await sleep(120);
  check('clear filters restores all rows', (await count('#history-list .delete-entry-btn')) === 6, await count('#history-list .delete-entry-btn'));

  // ---- the demo banner can clear the sample week
  await b.click('#demo-banner-clear');
  await sleep(200);
  check('demo banner clears the sample week', (await b.text('#kpi-total-minutes')) === '0 min', await b.text('#kpi-total-minutes'));
  check('cleared log is empty again', (await q(`!!document.getElementById('fs-empty-state')`)) === true);

  // ---- the shared menu and the logo
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html?demo=1');
  await sleep(500);
  check('?demo=1 loads the sample week from a link', (await b.text('#kpi-total-minutes')) === '180 min', await b.text('#kpi-total-minutes'));
  check('?demo=1 cleans the URL', (await q(`window.location.search`)) === '', await q(`window.location.search`));
  check('logo links to the homepage', (await q(`(function(){var i=document.querySelector('img[alt*="logo" i]'); if(!i) return 'no-logo'; var a=i.closest('a'); return a?a.getAttribute('href'):'no-link';})()`)).endsWith('index.html'));
  check('menu button exists', (await q(`!!document.getElementById('fs-menu-btn')`)) === true);
  await b.click('#fs-menu-btn');
  await sleep(150);
  check('menu opens with every section', (await q(`document.getElementById('fs-menu-panel').hidden`)) === false && (await count('#fs-menu-panel .fs-menu-item')) >= 15, await count('#fs-menu-panel .fs-menu-item'));
  check('menu carries the tutorials', (await q(`document.getElementById('fs-menu-panel').textContent.includes('Tutorials')`)) === true);
  check('menu has no admin entry', (await q(`document.getElementById('fs-menu-panel').textContent.toLowerCase().includes('admin')`)) === false);
  check('menu marks the current page', (await q(`!!document.querySelector('#fs-menu-panel .fs-menu-item.is-current')`)) === true);
  check('menu carries the data actions', (await q(`document.getElementById('fs-menu-panel').textContent.includes('Load demo data') && document.getElementById('fs-menu-panel').textContent.includes('Clear all my data')`)) === true);
  await b.click('#fs-menu-btn');
  await sleep(100);
  check('menu closes on a second click', (await q(`document.getElementById('fs-menu-panel').hidden`)) === true);

  // ---- the homepage
  await b.goto(base + 'index.html');
  await sleep(400);
  check('homepage loads clean', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;
  check('homepage explains how esports works', (await q(`document.body.textContent.includes('How esports works')`)) === true);
  check('homepage offers demo and fresh starts', (await q(`!!document.getElementById('home-demo-btn') && !!document.getElementById('home-fresh-btn')`)) === true);
  await b.click('#home-demo-btn');
  await sleep(600);
  await q(`document.querySelector('a[href*="fitstreak-desktop"]').dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}))`);
  await sleep(80);
  check('an internal link shows the preloader before navigating', (await q(`!!document.getElementById('fs-preloader')`)) === true);
  await sleep(900);
  check('homepage demo button opens the dashboard with the sample week', (await q(`location.pathname.endsWith('/fitstreak-desktop/FitStreakDashboard.html')`)) === true && (await b.text('#kpi-total-minutes')) === '180 min', await b.text('#kpi-total-minutes'));

  await b.goto(base + 'index.html');
  await sleep(300);
  await b.click('#home-fresh-btn');
  await sleep(600);
  check('homepage fresh button opens an empty log', (await b.text('#kpi-total-minutes')) === '0 min', await b.text('#kpi-total-minutes'));

  // ---- ?reset=1 from the menu empties the log
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html?demo=1');
  await sleep(400);
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html?reset=1');
  await sleep(400);
  check('?reset=1 empties the log', (await b.text('#kpi-total-minutes')) === '0 min', await b.text('#kpi-total-minutes'));

  // ---- mobile layout
  await b.setViewport(390, 844);
  await b.goto(base + 'fitstreak-mobile/FitStreakMobile.html');
  await sleep(500);
  check('mobile loads with no console errors', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;
  check('mobile starts empty too', (await b.text('#m-kpi-mins')) === '0 min', await b.text('#m-kpi-mins'));
  check('mobile empty state offers the demo', (await q(`!!document.querySelector('.m-empty-demo-btn')`)) === true);
  await b.click('.m-empty-demo-btn');
  await sleep(250);
  check('mobile demo load: 180 min', (await b.text('#m-kpi-mins')) === '180 min', await b.text('#m-kpi-mins'));
  check('mobile demo load: 4 / 7 days', (await b.text('#m-kpi-days')) === '4 / 7', await b.text('#m-kpi-days'));
  check('mobile demo load: 180 / 300 min', (await b.text('#m-goal-fraction')) === '180 / 300 min', await b.text('#m-goal-fraction'));
  const mobileAlerts = await q(`document.getElementById('m-alerts-container').textContent.replace(/\\s+/g,' ')`);
  check('mobile: exact inactivity alert', mobileAlerts.includes('No activity logged for 3 days. Time to move!'), mobileAlerts);
  check('mobile: exact 120-minute shortfall alert', mobileAlerts.includes("You're 120 minutes short of this week's goal."), mobileAlerts);
  check('mobile: esports card explains the rule', (await q(`document.getElementById('m-esports-card').textContent.includes('tracked, not counted')`)) === true);
  check('mobile: esports card counts the session', (await q(`document.getElementById('m-esports-stats').textContent.includes('30 min')`)) === true);

  const before = {
    mins: await b.text('#m-kpi-mins'),
    days: await b.text('#m-kpi-days'),
    alerts: await q(`document.getElementById('m-alerts-container').textContent`),
  };
  await b.click('#m-log-esports-btn');
  await sleep(150);
  check('mobile esports button presets the category', (await q(`document.getElementById('m-activity-select').value`)) === 'Esports');
  await b.setValue('#m-minutes-input', '45');
  await b.click('#m-modal .m-energy-btn[data-energy="4"]');
  await b.click('#m-form button[type="submit"]');
  await sleep(200);
  check('mobile: esports entry leaves total unchanged', (await b.text('#m-kpi-mins')) === before.mins, await b.text('#m-kpi-mins'));
  check('mobile: esports entry leaves active days unchanged', (await b.text('#m-kpi-days')) === before.days, await b.text('#m-kpi-days'));
  check('mobile: esports entry leaves alerts unchanged', (await q(`document.getElementById('m-alerts-container').textContent`)) === before.alerts);
  check('mobile: esports entry is visible in history', (await q(`document.getElementById('m-history-list').textContent.includes('tracked, not counted')`)) === true);

  // ---- F3 on the phone: edit recalculates, delete removes
  await b.click('#m-panel-history .m-edit-btn');
  await sleep(150);
  check('mobile edit opens with the record loaded', (await q(`document.getElementById('m-minutes-input').value`)) !== '', await q(`document.getElementById('m-minutes-input').value`));
  await b.setValue('#m-minutes-input', '50');
  await b.click('#m-form button[type="submit"]');
  await sleep(200);
  check('mobile: editing the esports row leaves the physical total at 180', (await b.text('#m-kpi-mins')) === '180 min', await b.text('#m-kpi-mins'));

  await q(`document.querySelectorAll('#m-panel-history .m-edit-btn')[1].click()`);
  await sleep(150);
  await b.setValue('#m-minutes-input', '60');
  await b.click('#m-form button[type="submit"]');
  await sleep(200);
  check('mobile: editing a physical row recalculates the total', (await b.text('#m-kpi-mins')) === '195 min', await b.text('#m-kpi-mins'));

  const rowsBefore = await count('#m-history-list > div');
  await q(`document.querySelectorAll('#m-panel-history .m-del-btn')[1].click()`);
  await sleep(200);
  check('mobile delete removes the row without an error', (await count('#m-history-list > div')) === rowsBefore - 1, `${rowsBefore} -> ${await count('#m-history-list > div')}`);
  check('mobile delete raised no console error', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;

  // ---- F1 on the phone with a custom activity title
  await b.click('#m-open-log-btn');
  await b.setValue('#m-activity-select', 'Custom');
  await sleep(100);
  check('mobile custom category reveals a title field', (await q(`document.getElementById('m-custom-input').hidden`)) === false);
  await b.setValue('#m-custom-input', 'Stair Sprints');
  await b.setValue('#m-minutes-input', '15');
  await b.click('#m-form button[type="submit"]');
  await sleep(200);
  check('mobile custom entry is saved', (await q(`document.getElementById('m-history-list').textContent.includes('Stair Sprints')`)) === true);

  check('mobile: no horizontal overflow', (await q('document.documentElement.scrollWidth - window.innerWidth')) <= 1, await q('document.documentElement.scrollWidth - window.innerWidth'));

  // ---- fresh phone: the empty log and its demo button
  await q('localStorage.clear()');
  await b.reload();
  await sleep(500);
  check('fresh phone: total is 0 min', (await b.text('#m-kpi-mins')) === '0 min', await b.text('#m-kpi-mins'));
  check('fresh phone: 0 / 7 active days', (await b.text('#m-kpi-days')) === '0 / 7', await b.text('#m-kpi-days'));
  check('fresh phone: goal is 0 / 300 min', (await b.text('#m-goal-fraction')) === '0 / 300 min', await b.text('#m-goal-fraction'));
  check('fresh phone: demo banner hidden', (await q(`document.getElementById('m-demo-banner').hidden`)) === true);

  // ---- easy mode and the language switch
  await b.setViewport(1440, 900);
  await b.goto(base + 'fitstreak-desktop/FitStreakDashboard.html?demo=1');
  await sleep(600);
  await b.click('#fs-menu-btn');
  await sleep(150);
  await b.click('[data-easy-toggle]');
  await sleep(300);
  check('easy mode switches on', (await q(`document.documentElement.classList.contains('fs-easy')`)) === true);
  check('easy mode shows a plain summary', (await q(`!!document.getElementById('fs-easy-summary') && !document.getElementById('fs-easy-summary').hidden`)) === true);
  check('easy summary states the real numbers', (await q(`document.getElementById('fs-easy-summary').textContent.includes('180')`)) === true);
  await b.click('[data-lang-toggle]');
  await sleep(300);
  check('language picker lists every language', (await count('#fs-lang [data-lang]')) === 7, await count('#fs-lang [data-lang]'));
  await b.click('[data-lang="hi"]');
  await sleep(400);
  check('language switch marks the page Hindi', (await q(`document.documentElement.getAttribute('lang')`)) === 'hi');
  check('language switch translates the alert', (await q(`document.getElementById('smart-alerts-container').textContent.includes('इस हफ़्ते का लक्ष्य')`)) === true, await q(`document.getElementById('smart-alerts-container').textContent.slice(0,120)`));
  check('language switch translates the menu', (await q(`document.getElementById('fs-menu-panel').textContent.includes('ईस्पोर्ट्स लॉग और गेम्स')`)) === true, await q(`document.getElementById('fs-menu-panel').textContent.slice(0,120)`));
  await b.click('[data-lang-toggle]');
  await sleep(250);
  await b.click('[data-lang="hinglish"]');
  await sleep(400);
  check('Hinglish is applied', (await q(`document.getElementById('smart-alerts-container').textContent.includes('Is hafte ka goal')`)) === true, await q(`document.getElementById('smart-alerts-container').textContent.slice(0,90)`));
  await b.reload();
  await sleep(800);
  check('language choice persists across a reload', (await q(`document.documentElement.getAttribute('lang')`)) === 'hinglish');
  await b.click('#fs-menu-btn');
  await sleep(200);
  await b.click('[data-lang-toggle]');
  await sleep(250);
  await b.click('[data-lang="en"]');
  await sleep(400);
  await b.click('[data-easy-toggle]');
  await sleep(300);
  check('easy mode switches off again', (await q(`document.documentElement.classList.contains('fs-easy')`)) === false);

  // ---- the coach plan and the automations actually do something
  check('coach plan offers sessions', (await count('#coach-plan [data-plan-log]')) >= 2, await count('#coach-plan [data-plan-log]'));
  const beforePlan = await b.text('#kpi-total-minutes');
  await b.click('#coach-plan [data-plan-log]');
  await sleep(300);
  const afterPlan = await b.text('#kpi-total-minutes');
  check('logging a planned session changes the total', afterPlan !== beforePlan, beforePlan + ' -> ' + afterPlan);
  check('automation panel lists live states', (await q(`document.getElementById('automation-list').textContent.includes('Auto-save') && document.getElementById('automation-list').textContent.includes('Demo guard')`)) === true);
  await b.click('#coach-report-btn');
  await sleep(300);
  const reportText = await q(`document.getElementById('coach-report-text').value`);
  check('weekly report is generated', String(reportText).includes('# FitStreak weekly report') && String(reportText).includes('Active days'), String(reportText).slice(0, 80));
  check('weekly report keeps esports separate', String(reportText).includes('Esports (tracked, never counted'), String(reportText).slice(0, 200));

  // ---- the admin console
  await b.goto(base + 'admin/AdminConsole.html');
  await sleep(600);
  check('admin console loads clean', b.errors.length === 0, JSON.stringify(b.errors));
  b.errors.length = 0;
  check('admin console shows dataset stats', (await q(`document.getElementById('admin-stats').textContent.includes('Records')`)) === true);
  check('admin console has every workflow tab', (await count('.fs-admin-tab')) === 6, await count('.fs-admin-tab'));
  check('admin health checks ran', (await q(`document.getElementById('admin-health').textContent.includes('Records with')`)) === true);
  await b.click('[data-admin-tab="records"]');
  await sleep(250);
  check('admin records tab lists the dataset', (await count('#admin-records tbody tr')) >= 6, await count('#admin-records tbody tr'));
  await b.click('[data-admin-tab="settings"]');
  await sleep(250);
  await b.setValue('#admin-goal-input', '420');
  await b.click('#admin-goal-form button[type="submit"]');
  await sleep(300);
  check('admin can change the weekly goal', (await q(`JSON.parse(localStorage.getItem('fitstreak_goal_v1'))`)) === 420, await q(`localStorage.getItem('fitstreak_goal_v1')`));
  await b.click('[data-admin-tab="data"]');
  await sleep(250);
  await b.setValue('#admin-import-text', '[{"date":"2026-12-11","activity":"Walking","detail":"Test import","minutes":25,"energy":3}]');
  await b.click('#admin-import-preview');
  await sleep(300);
  check('admin import previews before writing', (await q(`document.getElementById('admin-import-preview-box').textContent.includes('1 valid record')`)) === true);
  await b.click('[data-admin-tab="audit"]');
  await sleep(250);
  check('admin audit log records the goal change', (await q(`document.getElementById('admin-audit-list').textContent.includes('set-goal')`)) === true);
  await b.click('[data-admin-tab="overview"]');
  await sleep(250);
  await b.click('#admin-load-demo');
  await sleep(300);
  check('admin can reload the demo week', (await q(`JSON.parse(localStorage.getItem('fitstreak_entries_v1')).length`)) === 6);
  check('admin console has no horizontal overflow', (await q('document.documentElement.scrollWidth - window.innerWidth')) <= 1, await q('document.documentElement.scrollWidth - window.innerWidth'));

  // ---- the esports note and the FAQ
  const locales = ['hi', 'hinglish', 'mr', 'bn', 'ta', 'te', 'en'];
  const localizedCopy = (selector) => q(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}), el => el.textContent.trim())`);
  const language = () => q('document.documentElement.lang');
  const switchLanguage = async (code) => {
    await b.click('#fs-lang-btn');
    await b.click(`#fs-lang [data-lang="${code}"]`);
    await b.waitFor(`document.documentElement.lang === ${JSON.stringify(code)}`);
  };
  let sourceUrls;
  for (const [name, file, expectedSections] of [
    ['Esports note', 'EsportsNote.html', 10], ['FAQ', 'FAQ.html', 13],
  ]) {
    await b.goto(base + 'notes/' + file);
    await b.waitFor('window.FS_UX && !document.getElementById("fs-preloader")');
    check(name + ' loads clean', b.errors.length === 0, JSON.stringify(b.errors));
    b.errors.length = 0;
    check(name + ' has all sections', (await count('.fs-note-paper section')) === expectedSections);
    const selector = '.fs-note-paper [data-note-copy]:not([data-note-copy="source"])';
    const english = await localizedCopy(selector);
    check(name + ' opens with a complete English body', (await language()) === 'en'
      && english.length > 20 && english.every(text => /^[0-9A-Za-z]/.test(text)));
    const urls = await q(`Array.from(document.querySelectorAll('.fs-note-paper a[href^="https:"]'), a => a.href)`);
    if (name === 'Esports note') {
      sourceUrls = await q(`Array.from(document.querySelectorAll('.fs-note-refs a'), a => a.href)`);
      check('esports note has 11 unique references', new Set(sourceUrls).size === 11 && sourceUrls.length === 11);
      check('every reference is linked near its claim', sourceUrls.every(url => urls.filter(href => href === url).length >= 2));
      check('esports note states the IOC status honestly', (await b.text('[data-note-copy="p9"]')).includes('mutually agreed to end their cooperation'));
    } else {
      check('FAQ explains why esports is not counted', (await b.text('[data-note-copy="p2"]')).includes('never add to your physical minutes'));
      check('FAQ distinguishes local alerts from evening push', (await b.text('[data-note-copy="p13"]')).includes('only while the page is open') && (await b.text('[data-note-copy="p14"]')).includes('8 and 9 PM India Standard Time'));
    }
    for (const code of locales) {
      await switchLanguage(code);
      const body = await localizedCopy(selector);
      const stableLinks = JSON.stringify(await q(`Array.from(document.querySelectorAll('.fs-note-paper a[href^="https:"]'), a => a.href)`)) === JSON.stringify(urls);
      check(name + ' renders the full ' + code + ' body and preserves sources', (await language()) === code
        && body.length === english.length && stableLinks
        && (code === 'en' ? JSON.stringify(body) === JSON.stringify(english)
          : body.every((text, i) => text && text !== english[i])));
      if (code === 'ta') {
        await b.reload();
        await b.waitFor('document.documentElement.lang === "ta" && !document.getElementById("fs-preloader")');
        check(name + ' persists the selected language and translated text on reload',
          JSON.stringify(await localizedCopy(selector)) === JSON.stringify(body));
      }
    }
  }

  // ---- every remaining screen loads clean at both widths, with the shared menu
  for (const file of ['esports-directory/EsportsDirectory.html', 'global-discovery/TraditionalGlobalDiscovery.html',
    'sports-customization/SportsCustomizationDashboard.html', 'onboarding-tutorial/OnboardingTutorial.html',
    'legal-terms/TermsOfService.html', 'legal-privacy/PrivacyPolicy.html', 'legal-ip/IntellectualProperty.html',
    'legal-disclaimers/Disclaimers.html', 'admin/AdminConsole.html', 'tutorials/Tutorials.html',
    'notes/EsportsNote.html', 'notes/FAQ.html']) {
    for (const w of [1440, 390]) {
      await b.setViewport(w, w < 600 ? 800 : 900);
      await b.goto(base + file);
      await sleep(260);
      check(`${file} at ${w}px loads clean`, b.errors.length === 0, JSON.stringify(b.errors));
      b.errors.length = 0;
      check(`${file} at ${w}px has no overflow`, (await q('document.documentElement.scrollWidth - window.innerWidth')) <= 1, await q('document.documentElement.scrollWidth - window.innerWidth'));
      check(`${file} at ${w}px has the section menu`, (await q(`!!document.getElementById('fs-menu-btn')`)) === true);
      if (/legal-/.test(file) && w === 1440) {
        check(`${file} keeps legal text in English with a note when translated`, (await q(`document.body.textContent.includes('Privacy Policy') || document.body.textContent.includes('Terms of Service')`)) === true);
      }
      check(`${file} at ${w}px logo links home`, (await q(`(document.querySelector('img[alt*="logo" i]').closest('a')||{href:''}).href`)).endsWith('index.html'));
    }
  }
  check('no dead links to removed pricing screens', (await q(`Array.from(document.querySelectorAll('a[href]')).filter(a => /pricing/i.test(a.getAttribute('href'))).length`)) === 0);
  check('the app never links to the admin console', (await q(`Array.from(document.querySelectorAll('a[href]')).filter(a => /admin/i.test(a.getAttribute('href'))).length`)) === 0);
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
