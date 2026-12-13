(function () {
  'use strict';
  /* FitStreak share cards.
     The card is a real image, drawn in the browser on a canvas: the weekly
     numbers, the streak, the seven day dots, the esports line and a link back
     to the app. It is shown as a preview first, then shared as a PNG through
     the device share sheet where the browser supports it, with download and
     copy-caption fallbacks where it does not. Nothing leaves the browser
     until the person taps share. */

  var APP_URL = 'https://fitstreak-pi.vercel.app/';
  var LOGO_URL = (function () {
    try {
      var tag = document.currentScript;
      return tag ? new URL('../assets/logo.png', tag.src).href : '../assets/logo.png';
    } catch (e) { return '../assets/logo.png'; }
  })();
  var W = 1080;
  var H = 1350;
  var ENTRIES = 'fitstreak_entries_v1';
  var GOAL = 'fitstreak_goal_v1';
  var EXAM = 'fitstreak_exam_mode_v1';

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { var c = new Date(d.getFullYear(), d.getMonth(), d.getDate()); c.setDate(c.getDate() + n); return c; }
  function label(key, fallback) {
    var out = fallback;
    if (window.FS_UX && window.FS_UX.t) {
      var v = window.FS_UX.t(key);
      if (v && v !== key) out = v;
    }
    return out;
  }

  /* ---------------- the numbers ---------------- */
  function compute() {
    var entries = read(ENTRIES, []);
    if (!Array.isArray(entries)) entries = [];
    var goal = Number(read(GOAL, 300)) || 300;
    if (read(EXAM, false)) goal = Math.max(60, Math.round(goal * 0.5));
    var physical = entries.filter(function (e) { return e && e.activity !== 'Esports'; });
    var esports = entries.filter(function (e) { return e && e.activity === 'Esports'; });

    var today = new Date();
    var windowDates = [];
    for (var i = 6; i >= 0; i--) windowDates.push(iso(addDays(today, -i)));
    var windowSet = {};
    windowDates.forEach(function (d) { windowSet[d] = true; });

    var week = physical.filter(function (e) { return windowSet[e.date]; });
    var minutes = week.reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
    var daySet = {};
    week.forEach(function (e) { daySet[e.date] = (daySet[e.date] || 0) + Number(e.minutes || 0); });
    var activeDays = Object.keys(daySet).length;

    var best = 0;
    var bestDate = '';
    Object.keys(daySet).forEach(function (d) { if (daySet[d] > best) { best = daySet[d]; bestDate = d; } });

    var allDates = {};
    physical.forEach(function (e) { allDates[e.date] = true; });
    var streak = 0;
    var offset = allDates[iso(today)] ? 0 : (allDates[iso(addDays(today, -1))] ? -1 : null);
    if (offset !== null) {
      while (allDates[iso(addDays(today, offset))]) { streak++; offset--; }
    }

    var esportsWeek = esports.filter(function (e) { return windowSet[e.date]; });
    var esportsMinutes = esportsWeek.reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
    var esportsSessions = esportsWeek.length;

    return {
      minutes: minutes,
      goal: goal,
      activeDays: activeDays,
      streak: streak,
      best: best,
      bestDate: bestDate,
      esportsMinutes: esportsMinutes,
      esportsSessions: esportsSessions,
      days: windowDates.map(function (d) {
        return { date: d, minutes: daySet[d] || 0, letter: 'SMTWTFS'[new Date(d + 'T00:00:00').getDay()] };
      })
    };
  }

  /* ---------------- drawing ---------------- */
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function fitText(ctx, text, maxWidth, size, weight, family) {
    var s = size;
    do {
      ctx.font = weight + ' ' + s + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) return s;
      s -= 4;
    } while (s > 18);
    return s;
  }

  function draw(canvas, data, opts) {
    var ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    var HEAD = '"Bricolage Grotesque", "Manrope", system-ui, sans-serif';
    var BODY = '"Manrope", system-ui, sans-serif';
    var MONO = '"Spline Sans Mono", ui-monospace, monospace';

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b2f26');
    bg.addColorStop(0.55, '#10513c');
    bg.addColorStop(1, '#0a2a22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* soft light streaks, the same idea as the app background */
    ctx.save();
    ctx.globalAlpha = 0.10;
    for (var i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#7ef0c0' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-200 + i * 190, H);
      ctx.lineTo(120 + i * 190, -80);
      ctx.lineTo(210 + i * 190, -80);
      ctx.lineTo(-110 + i * 190, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    var PAD = 70;
    var innerW = W - PAD * 2;
    ctx.textAlign = 'left';

    /* brand row */
    var logo = new Image();
    logo.src = LOGO_URL;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    roundRect(ctx, PAD, PAD, 96, 96, 26);
    ctx.fill();
    if (logo.complete && logo.naturalWidth) {
      ctx.save();
      roundRect(ctx, PAD + 12, PAD + 12, 72, 72, 18);
      ctx.clip();
      ctx.drawImage(logo, PAD + 12, PAD + 12, 72, 72);
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 56px ' + HEAD;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('FitStreak', PAD + 124, PAD + 48);
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
    ctx.font = '500 26px ' + BODY;
    ctx.fillText('fitstreak-pi.vercel.app', PAD + 126, PAD + 84);

    var hasChallenge = Boolean(opts && opts.challenge);
    var y = 196;

    /* challenge pill, when the card comes from a group goal */
    if (hasChallenge) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      roundRect(ctx, PAD, y, innerW, 104, 24);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.font = '700 22px ' + BODY;
      ctx.fillText('CHALLENGE', PAD + 30, y + 40);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 ' + fitText(ctx, opts.challenge.title, innerW - 60, 36, '700', HEAD) + 'px ' + HEAD;
      ctx.fillText(opts.challenge.title, PAD + 30, y + 78);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8ef7c6';
      ctx.font = '700 26px ' + MONO;
      ctx.fillText(opts.challenge.progress, W - PAD - 30, y + 40);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '700 26px ' + BODY;
    ctx.fillText(hasChallenge ? 'MY WEEK IN MOVEMENT' : 'MY WEEK IN MOVEMENT', PAD, hasChallenge ? 352 : 300);

    /* the headline number: active minutes this week */
    var big = String(data.minutes);
    var bigSize = fitText(ctx, big, innerW * 0.6, 190, '700', HEAD);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 ' + bigSize + 'px ' + HEAD;
    ctx.fillText(big, PAD, 496);
    var bigW = ctx.measureText(big).width;
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '600 34px ' + BODY;
    ctx.fillText('/ ' + data.goal + ' min', PAD + bigW + 24, 496);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 34px ' + BODY;
    ctx.fillText('active minutes this week', PAD, 542);

    /* progress bar */
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, PAD, 574, innerW, 18, 9);
    ctx.fill();
    var pct = Math.max(0, Math.min(1, data.minutes / (data.goal || 1)));
    if (pct > 0) {
      var barGrad = ctx.createLinearGradient(PAD, 0, PAD + innerW, 0);
      barGrad.addColorStop(0, '#8ef7c6');
      barGrad.addColorStop(1, '#d6ffe9');
      ctx.fillStyle = barGrad;
      roundRect(ctx, PAD, 574, Math.max(18, innerW * pct), 18, 9);
      ctx.fill();
    }

    /* streak + active days tiles */
    var tileW = (innerW - 28) / 2;
    var tileH = 168;
    var tileY = 618;
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    roundRect(ctx, PAD, tileY, tileW, tileH, 28); ctx.fill();
    roundRect(ctx, PAD + tileW + 28, tileY, tileW, tileH, 28); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px ' + HEAD;
    ctx.fillText(data.streak > 0 ? String(data.streak) : '\u2014', PAD + 34, tileY + 100);
    ctx.fillText(String(data.activeDays) + '/7', PAD + tileW + 62, tileY + 100);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '600 27px ' + BODY;
    ctx.fillText(data.streak > 0 ? 'day streak' : 'no streak yet', PAD + 34, tileY + 144);
    ctx.fillText('active days', PAD + tileW + 62, tileY + 144);

    /* seven day dots */
    var dotY = 846;
    var dotGap = innerW / 7;
    data.days.forEach(function (d, i) {
      var cx = PAD + dotGap * i + dotGap / 2;
      var on = d.minutes > 0;
      ctx.beginPath();
      ctx.arc(cx, dotY, 26, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#8ef7c6' : 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.fillStyle = on ? '#08301f' : 'rgba(255,255,255,0.55)';
      ctx.font = '700 24px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillText(d.letter, cx, dotY + 9);
      ctx.textAlign = 'left';
    });

    /* esports line: tracked, never counted */
    var espY = 890;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, PAD, espY, innerW, 120, 26); ctx.fill();
    ctx.fillStyle = '#8ef7c6';
    ctx.font = '700 27px ' + BODY;
    ctx.fillText('Esports log', PAD + 32, espY + 46);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '600 29px ' + BODY;
    var esportsLine = data.esportsSessions
      ? data.esportsMinutes + ' min in ' + data.esportsSessions + ' session' + (data.esportsSessions === 1 ? '' : 's') + ' - tracked, never counted'
      : 'tracked, never counted towards the physical goal';
    ctx.fillText(esportsLine, PAD + 32, espY + 90);

    /* footer */
    var footY = H - PAD - 96;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.font = '700 40px ' + HEAD;
    ctx.fillText('fitstreak-pi.vercel.app', PAD, footY);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '500 26px ' + BODY;
    ctx.fillText('Tracked in this browser. No login, no server.', PAD, footY + 44);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '500 24px ' + BODY;
    ctx.fillText(hasChallenge ? 'Join the challenge' : 'Log your week', W - PAD, footY + 44);
    ctx.textAlign = 'left';

    return canvas;
  }

  /* ---------------- caption + share ---------------- */
  function caption(data, opts) {
    var bits = [];
    var streakBit = data.streak > 0 ? ', ' + data.streak + '-day streak' : '';
    if (opts && opts.challenge) {
      bits.push(opts.challenge.title + ' - ' + opts.challenge.progress + '.');
      bits.push('My week on FitStreak: ' + data.minutes + '/' + data.goal + ' active minutes, ' + data.activeDays + '/7 active days' + streakBit + '.');
    } else {
      bits.push('My week on FitStreak: ' + data.minutes + '/' + data.goal + ' active minutes, ' + data.activeDays + '/7 active days' + streakBit + '.');
    }
    bits.push('Esports sessions are logged separately and never counted as physical activity.');
    bits.push(opts && opts.challenge ? APP_URL + '?challenge=' + encodeURIComponent(opts.challenge.id) : APP_URL);
    return bits.join(' ');
  }

  function fileName(kind) {
    var stamp = new Date().toISOString().slice(0, 10);
    return 'fitstreak-' + (kind || 'week') + '-' + stamp + '.png';
  }

  function status(text) {
    var el = document.getElementById('fs-share-status');
    if (el) { el.textContent = text; el.hidden = !text; }
  }

  function canShareFiles(blob, name) {
    try {
      if (!navigator.canShare || !window.File) return false;
      return navigator.canShare({ files: [new File([blob], name, { type: 'image/png' })] });
    } catch (e) { return false; }
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
  }

  function open(opts) {
    opts = opts || {};
    var data = compute();
    var canvas = document.createElement('canvas');
    draw(canvas, data, opts);
    var text = caption(data, opts);
    var name = fileName(opts.challenge ? 'challenge' : 'week');

    var host = document.getElementById('fs-share-modal');
    if (host) host.remove();
    host = document.createElement('div');
    host.id = 'fs-share-modal';
    host.className = 'fs-share-overlay';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', label('Share card', 'Share card'));
    host.innerHTML = '<div class="fs-share-panel">'
      + '<h2 class="fs-share-title">' + label('Share card', 'Share card') + '</h2>'
      + '<img id="fs-share-preview" class="fs-share-preview" alt="' + label('Your shareable FitStreak card', 'Your shareable FitStreak card') + '">'
      + '<p class="fs-share-caption" id="fs-share-caption"></p>'
      + '<div class="fs-share-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-share-do>' + label('Share image', 'Share image') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-share-download>' + label('Download image', 'Download image') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-share-copy>' + label('Copy caption and link', 'Copy caption and link') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-share-close>' + label('Close', 'Close') + '</button>'
      + '</div>'
      + '<p class="fs-share-status" id="fs-share-status" hidden></p>'
      + '</div>';
    document.body.appendChild(host);

    host.querySelector('#fs-share-preview').src = canvas.toDataURL('image/png');
    /* The logo is an image: redraw once it has decoded so the card is never blank there. */
    var warm = new Image();
    warm.onload = function () {
      draw(canvas, data, opts);
      var img = host.querySelector('#fs-share-preview');
      if (img) img.src = canvas.toDataURL('image/png');
    };
    warm.src = LOGO_URL;
    host.querySelector('#fs-share-caption').textContent = text;

    function close() { host.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    host.addEventListener('click', function (e) { if (e.target === host) close(); });
    host.querySelector('[data-share-close]').addEventListener('click', close);

    canvas.toBlob(function (blob) {
      if (!blob) { status('The image could not be created in this browser.'); return; }
      host.querySelector('[data-share-do]').addEventListener('click', function () {
        if (canShareFiles(blob, name)) {
          navigator.share({ files: [new File([blob], name, { type: 'image/png' })], text: text, title: 'FitStreak' })
            .then(function () { status(label('Shared', 'Shared.')); })
            .catch(function (err) {
              if (err && err.name === 'AbortError') { status(''); return; }
              download(blob, name);
              copyText(text).catch(function () {});
              status('Sharing is not available here, so the image was downloaded and the caption copied.');
            });
        } else {
          download(blob, name);
          copyText(text).catch(function () {});
          status('This browser cannot open the share sheet, so the image was downloaded and the caption copied.');
        }
      });
      host.querySelector('[data-share-download]').addEventListener('click', function () {
        download(blob, name);
        status(label('Image downloaded', 'Image downloaded.'));
      });
    }, 'image/png');

    host.querySelector('[data-share-copy]').addEventListener('click', function () {
      copyText(text).then(function () { status(label('Caption copied', 'Caption and link copied.')); })
        .catch(function () { status('Copy failed. Select the caption above and copy it.'); });
    });

    var first = host.querySelector('[data-share-do]');
    if (first) first.focus({ preventScroll: true });
  }

  window.FS_SHARE = { open: open, compute: compute, appUrl: APP_URL };
})();
