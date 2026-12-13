import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './cdp.mjs';
import { startServer } from './server.mjs';
const { server, port } = await startServer(new URL('../', import.meta.url).pathname, 0);
const base = `http://127.0.0.1:${port}/`;
const preview = process.env.PUSH_PREVIEW_DIR;

try {
  for (const width of [1280, 390]) {
    const b = await launch({ width, height: 755 });
    try {
      await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `
        localStorage.setItem('fitstreak_welcomed_v1','true');
        localStorage.setItem('fitstreak_consent_v1','{"choice":"accepted"}');
        sessionStorage.setItem('fs_note_popup_seen','1');
        window.recordPush = { permission:'default', calls:[], notices:0, offline:false };
        const np = { get permission(){return recordPush.permission;}, requestPermission(){recordPush.notices++;recordPush.permission='granted';return Promise.resolve('granted');} };
        Object.defineProperty(window, 'Notification', {value:np});
        Object.defineProperty(window, 'PushManager', {value:function(){}});
        const sub = { toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/fake-ui',keys:{auth:'fake-auth',p256dh:'fake-enc'}}), unsubscribe:async()=>{recordPush.sub = null; return true;} };
        const reg = {pushManager:{getSubscription:async()=>recordPush.sub,subscribe:async()=>{recordPush.sub=sub;return sub;}}};
        Object.defineProperty(navigator, 'serviceWorker', {value:{register:async()=>reg,ready:Promise.resolve(reg),getRegistration:async()=>reg}});
        const realFetch = window.fetch;
        window.fetch = async function(url, options) {
          if (!String(url).startsWith('/api/push')) return realFetch.apply(window,arguments);
          const method = options.method;
          recordPush.calls.push(method + ' ' + url);
          if (url === '/api/push-key') return Response.json({key:'AA'});
          if (recordPush.offline) return Response.json({error:'reminder_storage_unavailable'},{status:503});
          return Response.json({enabled:method==='POST'});
        };` });
      await b.goto(base + (width === 1280 ? 'fitstreak-desktop/FitStreakDashboard.html' : 'fitstreak-mobile/FitStreakMobile.html'));
      await b.waitFor(`!!document.getElementById('fs-push-state') && (!document.querySelector('#fs-preloader') || getComputedStyle(document.querySelector('#fs-preloader')).visibility === 'hidden')`);
      assert.deepEqual(await b.evaluate('recordPush.calls'), []);
      assert.equal(await b.evaluate('recordPush.notices'), 0);
      assert((await b.text('#fs-push-state')).includes('8 and 9 PM'));
      await b.evaluate(`document.querySelector('#fs-auto-alert button')?.click();document.querySelector('#fs-push').scrollIntoView({block:'center',behavior:'instant'})`);
      if (preview) { await sleep(800); await b.screenshot(`${preview}/push-off-${width}.png`); }
      await b.click('#fs-push-btn');
      await b.waitFor(`FS_PUSH.state() === 'on'`);
      assert.deepEqual(await b.evaluate('recordPush.calls'), ['GET /api/push-key', 'POST /api/push-subscription']);
      assert.equal(await b.evaluate('recordPush.notices'), 1);
      if (preview) await b.screenshot(`${preview}/push-on-${width}.png`);
      await b.evaluate('recordPush.offline = true');
      await b.click('#fs-push-off');
      await b.waitFor(`document.getElementById('fs-push-state').textContent.includes('could not confirm removal')`);
      assert.equal(await b.evaluate('recordPush.sub'), null);
      assert((await b.evaluate(`!!localStorage.getItem('fitstreak_push_registration_v2')`)));
      await b.evaluate('recordPush.offline = false');
      await b.click('#fs-push-off');
      await b.waitFor(`FS_PUSH.state() === 'off'`);
      assert((await b.text('#fs-push-state')).includes('removed'));
      assert.equal(await b.evaluate(`localStorage.getItem('fitstreak_push_registration_v2')`), null);
      await b.evaluate('recordPush.offline = true');
      await b.click('#fs-push-btn');
      await b.waitFor(`document.getElementById('fs-push-state').textContent.includes('could not confirm')`);
      assert.notEqual(await b.evaluate('FS_PUSH.state()'), 'on');
      await b.click(width === 1280 ? '#open-log-modal-btn' : '#m-open-log-btn');
      assert(await b.evaluate(`!document.querySelector('${width === 1280 ? '#activity-modal' : '#m-modal'}').hidden`));
      assert.deepEqual(b.errors, []);
      console.log(`${width}px: off by default, opt-in, no state on failure, unsubscribe retry, manual log`);
      if (width === 390) {
        await b.goto(base + 'notes/FAQ.html');
        const en = await b.text('[data-note-copy="p14"]');
        assert(en.includes('8 and 9 PM India Standard Time'));
        const variants = new Set([en]);
        for (const lang of ['hi','hinglish','mr','bn','ta','te','en']) {
          await b.click('#fs-lang-btn');
          await b.click('#fs-lang [data-lang="'+lang+'"]');
          await b.waitFor(`FS_UX.language() === ${JSON.stringify(lang)}`);
          const rendered = await b.text('[data-note-copy="p14"]');
          if (lang === 'en') assert.equal(rendered, en);
          else assert(!variants.has(rendered), 'FAQ reminder text fell back to another language for ' + lang);
          variants.add(rendered);
        }
        assert.equal(variants.size, 7);
        assert.deepEqual(b.errors, []);
        await b.evaluate(`document.querySelector('[data-note-copy="h14"]').scrollIntoView({block:'center',behavior:'instant'})`);
        if (preview) await b.screenshot(`${preview}/faq-reminders-390.png`);
        console.log('FAQ: all seven languages render the reminder answer');
      }
    } finally { await b.close(); }
  }
} finally { await new Promise(resolve => server.close(resolve)); }
