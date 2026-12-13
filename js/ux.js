(function () {
  'use strict';
  /* FitStreak accessibility and guidance layer, shared by every page:
     - Easy mode: larger type, calmer layout, plain-language summary.
     - Language switch: English / हिंदी for navigation, guidance and alerts.
     - First-run welcome, a guided tour and a help sheet.
     Everything is local; no network calls, no accounts. */

  const K = {
    lang: 'fitstreak_lang_v1',
    easy: 'fitstreak_easy_v1',
    welcomed: 'fitstreak_welcomed_v1',
    consent: 'fitstreak_consent_v1',
    entries: 'fitstreak_entries_v1',
    goal: 'fitstreak_goal_v1',
    demo: 'fitstreak_demo_v1'
  };

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  const LANGS = (window.FS_I18N && window.FS_I18N.langs) || [{ code: 'en', label: 'English', native: 'English' }];
  function isLang(code) { return LANGS.some(function (l) { return l.code === code; }); }
  const storedLang = read(K.lang, null);
  /* Pages whose sourced text is Hindi open in Hindi for a first-time visitor;
     once someone picks a language it is that language, everywhere. */
  const defaultLang = document.documentElement.getAttribute('data-default-lang') || 'en';
  let lang = isLang(storedLang) ? storedLang : (isLang(defaultLang) ? defaultLang : 'en');
  function dict() { return (window.FS_I18N && window.FS_I18N.dict[lang]) || {}; }
  function say() { return (window.FS_I18N && window.FS_I18N.say[lang]) || {}; }
  function langNative() {
    const hit = LANGS.filter(function (l) { return l.code === lang; })[0];
    return hit ? hit.native : 'English';
  }
  let easy = Boolean(read(K.easy, false));

  /* ---------------- translations ---------------- */
  function t(text) {
    if (!text) return text;
    const key = String(text).trim();
    const d = dict();
    if (d[key]) return d[key];
    const S = say();
    let m;
    if (S.shortfall && (m = key.match(/^You're (\d+) minutes short of this week's goal\.$/))) return S.shortfall(m[1]);
    if (S.goalReached && /^Weekly goal reached! Keep building momentum\.$/.test(key)) return S.goalReached();
    if (S.inactivity && (m = key.match(/^No activity logged for (\d+) days\. Time to move!$/))) return S.inactivity(m[1]);
    if (S.noActivity && /^No activity logged yet\./.test(key)) return S.noActivity();
    if (S.goalSubtext && (m = key.match(/^(\d+) minutes left to reach your (\d+)-minute/))) return S.goalSubtext(m[1], m[2]);
    if (S.across && (m = key.match(/^Across (\d+) sessions? in 7 days$/))) return S.across(m[1]);
    if (S.mins && (m = key.match(/^(\d+) min$/))) return S.mins(m[1]);
    return text;
  }

  const textOriginals = new WeakMap();
  function translateNode(node) {
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    if (!textOriginals.has(node)) textOriginals.set(node, raw);
    const original = textOriginals.get(node);
    const trimmed = original.trim();
    if (lang !== 'en') {
      const mapped = t(trimmed);
      node.nodeValue = mapped !== trimmed ? original.replace(trimmed, mapped) : original;
    } else {
      node.nodeValue = original;
    }
  }
  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateNode(root); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) translateNode(n);
  }

  /* ---------------- easy mode ---------------- */
  function applyEasy() {
    document.documentElement.classList.toggle('fs-easy', easy);
    renderEasySummary();
    document.querySelectorAll('[data-easy-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', easy ? 'true' : 'false');
      btn.textContent = (lang === 'hi' ? 'आसान मोड' : 'Easy mode') + ': ' + (easy ? 'on' : 'off');
    });
  }

  function weekStats() {
    const list = read(K.entries, []);
    const entries = Array.isArray(list) ? list : [];
    const goal = Number(read(K.goal, 300)) || 300;
    const window = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      window[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')] = true;
    }
    const physical = entries.filter(function (e) { return e.activity !== 'Esports'; });
    const week = physical.filter(function (e) { return window[e.date]; });
    const minutes = week.reduce(function (s, e) { return s + (Number(e.minutes) || 0); }, 0);
    const days = new Set(week.map(function (e) { return e.date; })).size;
    return { minutes: minutes, days: days, goal: goal, remaining: Math.max(0, goal - minutes), total: entries.length };
  }

  function renderEasySummary() {
    const main = document.querySelector('main');
    if (!main) return;
    let card = document.getElementById('fs-easy-summary');
    if (!easy) { if (card) card.hidden = true; return; }
    if (!card) {
      card = document.createElement('section');
      card.id = 'fs-easy-summary';
      card.className = 'fs-card fs-easy-summary';
      card.setAttribute('aria-label', 'Plain-language summary');
      main.insertBefore(card, main.firstChild);
    }
    card.hidden = false;
    const stats = weekStats();
    const S = say();
    const body = stats.total === 0
      ? (S.summaryEmpty ? S.summaryEmpty() : 'Nothing is logged yet. Press "Add my activity" and write down what you did today.')
      : (S.summary ? S.summary(stats.minutes, stats.days, stats.goal, stats.remaining) : 'This week you moved ' + stats.minutes + ' minutes.');
    card.innerHTML =
      '<h2>' + t('Plain summary') + '</h2>'
      + '<p>' + body + '</p>'
      + '<div class="fs-easy-summary-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-easy-add>' + t('Add my activity') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-easy-tour>' + t('Show me how') + '</button>'
      + '</div>';
    const addBtn = card.querySelector('[data-easy-add]');
    if (addBtn) addBtn.addEventListener('click', function () {
      const target = document.getElementById('open-log-modal-btn') || document.getElementById('m-open-log-btn');
      if (target) target.click();
    });
    const tourBtn = card.querySelector('[data-easy-tour]');
    if (tourBtn) tourBtn.addEventListener('click', startTour);
  }

  function renderPageI18n() {
    const table = window.FS_PAGE_I18N || {};
    document.querySelectorAll('[data-page-i18n]').forEach(function (el) {
      const entry = table[el.getAttribute('data-page-i18n')];
      if (!entry) return;
      const text = entry[lang] || entry.en;
      if (text) el.textContent = text;
    });
  }

  function applyLanguage() {
    if (!document.documentElement.hasAttribute('data-fixed-lang')) {
      document.documentElement.setAttribute('lang', lang);
    }
    renderPageI18n();
    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.textContent = t('Language') + ': ' + langNative();
    });
    legalNote();
    translateTree(document.body);
    renderEasySummary();
    const label = document.querySelector('#fs-menu-btn .fs-menu-btn-label');
    if (label) label.textContent = lang === 'hi' ? 'मेन्यू' : 'Menu';
  }

  /* ---------------- sheets ---------------- */
  function buildSheet(id) {
    let el = document.getElementById(id);
    if (el) return el;
    el = document.createElement('div');
    el.id = id;
    el.className = 'fs-overlay';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el) hideSheet(id); });
    return el;
  }
  function showSheet(id) { const el = buildSheet(id); el.hidden = false; const f = el.querySelector('button'); if (f) f.focus(); }
  function hideSheet(id) { const el = document.getElementById(id); if (el) el.hidden = true; }

  function welcomeHTML() {
    const W = say().welcome || [
      'Every time you walk, play or stretch, add it with "Log activity".',
      'Your data stays in this browser. No login, no server.',
      'Esports is logged separately and never counted towards the physical goal.'
    ];
    return '<div class="fs-sheet">'
      + '<h2>' + t('Welcome to FitStreak') + '</h2>'
      + '<p>' + (lang === 'en' ? 'FitStreak records how much you move each day and measures it against a weekly goal.' : t('FitStreak tracks how much you move')) + '</p>'
      + '<ul>' + W.map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul>'
      + '<div class="fs-sheet-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-welcome-tour>' + t('Show me around') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-welcome-skip>' + t('Skip') + '</button>'
      + '</div>'
      + '<div class="fs-toggle-row">'
      + '<button type="button" class="fs-toggle" data-easy-toggle aria-pressed="false">' + t('Easy mode') + '</button>'
      + '<button type="button" class="fs-toggle" data-lang-toggle>' + t('Language') + '</button>'
      + '</div>'
      + '</div>';
  }

  function helpHTML() {
    const hi = lang === 'hi';
    return '<div class="fs-sheet">'
      + '<h2>' + (hi ? 'मदद और कैसे काम करता है' : 'Help & how it works') + '</h2>'
      + '<ul>'
      + '<li>' + (hi ? '<strong>गतिविधि जोड़ें:</strong> तारीख, श्रेणी, गतिविधि, मिनट और ऊर्जा भरें।' : '<strong>Log activity:</strong> pick a date, category, activity, minutes and how you felt after.') + '</li>'
      + '<li>' + (hi ? '<strong>लक्ष्य:</strong> हफ़्ते का लक्ष्य बदलने के लिए "लक्ष्य बदलें" दबाएँ।' : '<strong>Goal:</strong> press "Edit goal" to change the weekly target.') + '</li>'
      + '<li>' + (hi ? '<strong>अलर्ट:</strong> तीन दिन बिना गतिविधि और हफ़्ते की कमी अपने आप दिखती है।' : '<strong>Alerts:</strong> a three-day inactivity nudge and the weekly shortfall appear on their own.') + '</li>'
      + '<li>' + (hi ? '<strong>ईस्पोर्ट्स:</strong> अलग लॉग, शारीरिक लक्ष्य में नहीं गिना जाता।' : '<strong>Esports:</strong> its own log, never counted as physical activity.') + '</li>'
      + '<li>' + (hi ? '<strong>बैकअप:</strong> मेन्यू → "बैकअप और एक्सपोर्ट" से JSON या CSV लें।' : '<strong>Backup:</strong> Menu → "Backup & export" gives you JSON or CSV.') + '</li>'
      + '</ul>'
      + '<div class="fs-sheet-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-help-tour>' + (hi ? 'टूर दोबारा देखें' : 'Replay the tour') + '</button>'
      + '<a class="fs-btn fs-btn-ghost" href="' + rootPath('onboarding-tutorial/OnboardingTutorial.html') + '">' + (hi ? 'पूरा गाइड' : 'Full guide') + '</a>'
      + '</div>'
      + '<div class="fs-toggle-row">'
      + '<button type="button" class="fs-toggle" data-easy-toggle aria-pressed="false">Easy mode</button>'
      + '<button type="button" class="fs-toggle" data-lang-toggle>Language</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-help-close>' + (hi ? 'बंद करें' : 'Close') + '</button>'
      + '</div>'
      + '</div>';
  }

  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  function rootPath(p) {
    try {
      const root = new URL('../', SCRIPT_SRC);
      return new URL(p, root).pathname;
    } catch (e) { return '../' + p; }
  }

  /* ---------------- guided tour ---------------- */
  const TOUR = {
    desktop: [
      { sel: '#goal-fraction-text', title: 'Your week at a glance', body: 'This ring shows how far you are towards the weekly goal, and the two alerts above it tell you when to move.' },
      { sel: '#open-log-modal-btn', title: 'Add what you did', body: 'Press here after any walk, game of cricket or yoga session. Minutes are all you really need.' },
      { sel: '#history-list', title: 'Your saved history', body: 'Every session is saved here. You can edit or delete any row, and the totals update themselves.' },
      { sel: '#esports-panel', title: 'Esports lives here', body: 'Gaming is tracked in its own panel and never counted as physical activity.' },
      { sel: '#fs-menu-btn', title: 'Everything else', body: 'The menu has every screen, easy mode, the language switch, demo data and backup.' }
    ],
    mobile: [
      { sel: '#m-goal-fraction', title: 'Your week at a glance', body: 'Minutes done against your weekly goal, with plain alerts underneath.' },
      { sel: '#m-open-log-btn', title: 'Add what you did', body: 'Tap here to log a session in a few seconds.' },
      { sel: '#m-history-list', title: 'Saved history', body: 'Every session is listed here, and you can edit or delete any of them.' },
      { sel: '#m-esports-card', title: 'Esports lives here', body: 'Gaming is tracked separately and never counted as physical activity.' },
      { sel: '#fs-menu-btn', title: 'Everything else', body: 'The menu has every screen, easy mode, the language switch and demo data.' }
    ],
    home: [
      { sel: '#home-demo-btn', title: 'Try the demo', body: 'Loads a sample week so you can see the charts and alerts working.' },
      { sel: '#home-fresh-btn', title: 'Or start empty', body: 'Opens a clean log, ready for your own entries.' }
    ]
  };
  let tourIndex = 0;
  let tourSteps = [];

  function tourHost() {
    let el = document.getElementById('fs-tour');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fs-tour';
      el.className = 'fs-tour';
      el.hidden = true;
      el.innerHTML = '<div class="fs-tour-ring" id="fs-tour-ring"></div><div class="fs-tour-card" id="fs-tour-card"></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function startTour() {
    hideSheet('fs-welcome');
    hideSheet('fs-help');
    const path = location.pathname;
    if (/FitStreakDashboard/.test(path)) tourSteps = TOUR.desktop;
    else if (/FitStreakMobile/.test(path)) tourSteps = TOUR.mobile;
    else if (/index\.html$|\/$/.test(path)) tourSteps = TOUR.home;
    else tourSteps = [{ sel: '#fs-menu-btn', title: 'Navigate anywhere', body: 'The menu opens every screen, easy mode, the language switch and the data tools.' }];
    tourSteps = tourSteps.filter(function (s) { return document.querySelector(s.sel); });
    if (!tourSteps.length) return;
    tourIndex = 0;
    tourHost().hidden = false;
    renderTourStep();
  }

  function endTour() {
    const el = document.getElementById('fs-tour');
    if (el) el.hidden = true;
    setTimeout(showNotePopup, 300);
  }

  function renderTourStep() {
    const step = tourSteps[tourIndex];
    if (!step) { endTour(); return; }
    const target = document.querySelector(step.sel);
    if (!target) { endTour(); return; }
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(function () {
      const host = tourHost();
      const ring = host.querySelector('#fs-tour-ring');
      const card = host.querySelector('#fs-tour-card');
      const r = target.getBoundingClientRect();
      ring.style.left = Math.max(6, r.left - 8) + 'px';
      ring.style.top = Math.max(6, r.top - 8) + 'px';
      ring.style.width = Math.max(40, r.width + 16) + 'px';
      ring.style.height = Math.max(30, r.height + 16) + 'px';
      const cardTop = Math.min(window.innerHeight - 220, r.bottom + 16);
      card.style.left = Math.max(12, Math.min(r.left, window.innerWidth - 350)) + 'px';
      card.style.top = Math.max(12, cardTop) + 'px';
      card.innerHTML = '<h3>' + step.title + '</h3><p>' + step.body + '</p>'
        + '<div class="fs-tour-actions">'
        + '<button type="button" class="fs-btn fs-btn-primary" data-tour-next>' + (tourIndex === tourSteps.length - 1 ? 'Done' : 'Next') + '</button>'
        + (tourIndex > 0 ? '<button type="button" class="fs-btn fs-btn-ghost" data-tour-back">Back</button>' : '')
        + '<button type="button" class="fs-btn fs-btn-ghost" data-tour-skip>Skip</button>'
        + '<span class="fs-tour-step">' + (tourIndex + 1) + ' / ' + tourSteps.length + '</span>'
        + '</div>';
      card.querySelector('[data-tour-next]').addEventListener('click', function () {
        if (tourIndex === tourSteps.length - 1) { endTour(); return; }
        tourIndex++; renderTourStep();
      });
      const back = card.querySelector('[data-tour-back]');
      if (back) back.addEventListener('click', function () { tourIndex--; renderTourStep(); });
      card.querySelector('[data-tour-skip]').addEventListener('click', endTour);
    }, 320);
  }

  /* ---------------- wiring ---------------- */
  function wireSheet(sheetId, html, handlers) {
    const el = buildSheet(sheetId);
    el.innerHTML = html;
    Object.keys(handlers || {}).forEach(function (sel) {
      const node = el.querySelector(sel);
      if (node) node.addEventListener('click', handlers[sel]);
    });
    applyEasy();
    applyLanguage();
  }

  function openWelcome() {
    wireSheet('fs-welcome', welcomeHTML(), {
      '[data-welcome-tour]': function () { write(K.welcomed, true); startTour(); },
      '[data-welcome-skip]': function () { write(K.welcomed, true); hideSheet('fs-welcome'); setTimeout(showNotePopup, 200); }
    });
    showSheet('fs-welcome');
  }
  function openHelp() {
    wireSheet('fs-help', helpHTML(), {
      '[data-help-tour]': function () { hideSheet('fs-help'); startTour(); },
      '[data-help-close]': function () { hideSheet('fs-help'); }
    });
    showSheet('fs-help');
  }

  function bindToggleButtons() {
    document.querySelectorAll('[data-easy-toggle]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () { toggleEasy(); });
    });
    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () { openLanguageSheet(); });
    });
  }

  function toggleEasy() {
    easy = !easy;
    write(K.easy, easy);
    applyEasy();
    applyLanguage();
    const live = document.getElementById('fs-a11y-status');
    if (live) live.textContent = (lang === 'hi' ? 'आसान मोड' : 'Easy mode') + ': ' + (easy ? 'on' : 'off');
  }
  function setLanguage(code) {
    lang = isLang(code) ? code : 'en';
    write(K.lang, lang);
    applyLanguage();
    applyEasy();
    try { document.dispatchEvent(new CustomEvent('fs:language', { detail: { lang: lang } })); } catch (e) {}
    const live = document.getElementById('fs-a11y-status');
    if (live) live.textContent = t('Language') + ': ' + langNative();
  }

  function openLanguageSheet() {
    const sheet = buildSheet('fs-lang');
    sheet.innerHTML = '<div class="fs-sheet"><h2>' + t('Choose a language') + '</h2>'
      + LANGS.map(function (l) {
        return '<button type="button" class="fs-lang-option' + (l.code === lang ? ' is-active' : '') + '" data-lang="' + l.code + '">'
          + '<strong>' + l.native + '</strong><span>' + l.label + '</span></button>';
      }).join('')
      + '<p>' + (lang === 'en' ? 'Legal and privacy pages stay in English.' : (say().legalNote || 'Legal and privacy pages stay in English.')) + '</p>'
      + '<div class="fs-sheet-actions"><button type="button" class="fs-btn fs-btn-ghost" data-lang-close>' + t('Close') + '</button></div></div>';
    sheet.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLanguage(b.getAttribute('data-lang')); hideSheet('fs-lang'); });
    });
    const close = sheet.querySelector('[data-lang-close]');
    if (close) close.addEventListener('click', function () { hideSheet('fs-lang'); });
    showSheet('fs-lang');
  }

  function legalNote() {
    if (lang === 'en') return;
    if (!/\/legal-/.test(location.pathname)) return;
    if (document.getElementById('fs-legal-note')) return;
    const bar = document.createElement('div');
    bar.id = 'fs-legal-note';
    bar.className = 'fs-legal-note';
    bar.textContent = say().legalNote || 'Legal text is in English.';
    const main = document.querySelector('main');
    if (main) main.insertBefore(bar, main.firstChild);
  }

  function addMenuExtras() {
    const panel = document.getElementById('fs-menu-panel');
    if (!panel || panel.querySelector('.fs-menu-a11y')) return;
    const sep = document.createElement('div');
    sep.className = 'fs-menu-sep fs-menu-a11y';
    const label = document.createElement('p');
    label.className = 'fs-menu-label fs-menu-a11y';
    label.textContent = t('Accessibility & help');
    const easyBtn = document.createElement('button');
    easyBtn.type = 'button';
    easyBtn.className = 'fs-menu-item fs-menu-a11y';
    easyBtn.setAttribute('data-easy-toggle', '');
    easyBtn.textContent = t('Easy mode') + ': ' + (easy ? 'on' : 'off');
    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'fs-menu-item fs-menu-a11y';
    langBtn.setAttribute('data-lang-toggle', '');
    langBtn.textContent = t('Language') + ': ' + langNative();
    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'fs-menu-item fs-menu-a11y';
    helpBtn.textContent = t('Help & how it works');
    helpBtn.addEventListener('click', function () {
      const m = document.getElementById('fs-menu-panel');
      if (m) m.hidden = true;
      openHelp();
    });
    panel.appendChild(sep);
    panel.appendChild(label);
    panel.appendChild(easyBtn);
    panel.appendChild(langBtn);
    panel.appendChild(helpBtn);
    const status = document.createElement('p');
    status.id = 'fs-a11y-status';
    status.setAttribute('aria-live', 'polite');
    status.className = 'fs-menu-label fs-menu-a11y';
    status.textContent = '';
    panel.appendChild(status);
  }

  /* ---------------- scroll reveal ---------------- */
  const REVEAL_SELECTOR = 'main > section, main > article, main > div > section, main > div > article, .fs-card, .fs-feature, .fs-choice, .fs-admin-panel, .reveal-section';
  let revealObserver = null;

  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        let batch = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.style.transitionDelay = Math.min(180, batch * 60) + 'ms';
          el.classList.add('fs-revealed');
          revealObserver.unobserve(el);
          batch++;
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    }
    const nodes = document.querySelectorAll(REVEAL_SELECTOR);
    nodes.forEach(function (el) {
      if (el.hasAttribute('data-fs-reveal')) return;
      if (el.closest('#fs-welcome, #fs-help, #fs-tour, .fs-tour, header')) return;
      el.setAttribute('data-fs-reveal', el.classList.contains('fs-card') ? 'soft' : '');
      /* Anything already on screen at load shows immediately, so nothing flashes. */
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        el.classList.add('fs-revealed');
        return;
      }
      revealObserver.observe(el);
    });
  }

  /* ---------------- storage consent ---------------- */
  function consentBar() {
    if (read(K.consent, null)) return;
    if (document.getElementById('fs-consent')) return;
    const bar = document.createElement('div');
    bar.id = 'fs-consent';
    /* The phone layout has a fixed bottom dock; the consent bar sits above it. */
    if (document.querySelector('.fixed.bottom-3, [class*="bottom-3"][class*="inset-x-3"]')) {
      document.body.classList.add('fs-has-dock');
    }
    document.body.classList.add('fs-has-consent');
    bar.className = 'fs-consent';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Storage notice');
    bar.innerHTML = '<p class="fs-consent-text">'
      + (say().consent || '<strong>Your data stays in this browser.</strong> FitStreak keeps your entries in local storage so they survive a reload. No cookies, no trackers, no server.')
      + '</p>'
      + '<div class="fs-consent-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-consent-ok>' + t('Got it') + '</button>'
      + '<a class="fs-btn fs-btn-ghost" href="' + rootPath('legal-privacy/PrivacyPolicy.html') + '">' + t('Privacy page') + '</a>'
      + '</div>';
    document.body.appendChild(bar);
    bar.querySelector('[data-consent-ok]').addEventListener('click', function () {
      write(K.consent, { choice: 'accepted', at: new Date().toISOString(), scope: 'local storage only' });
      bar.remove();
    });
  }

  /* ---------------- preloader ---------------- */
  function reduceMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function showPreloader() {
    if (document.getElementById('fs-preloader')) return;
    const calm = reduceMotion();
    const el = document.createElement('div');
    el.id = 'fs-preloader';
    el.className = 'fs-preloader' + (calm ? ' fs-preloader--static' : '');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="fs-preloader-inner">'
      + '<img class="fs-preloader-logo" src="' + rootPath('assets/logo.png') + '" alt="">'
      + '<div class="fs-preloader-word">FitStreak</div>'
      + '<div class="fs-preloader-bar"><span></span></div>'
      + '</div>';
    document.body.appendChild(el);
    const hide = function () {
      if (!el.parentNode) return;
      el.classList.add('is-done');
      setTimeout(function () { if (el.parentNode) el.remove(); }, 420);
    };
    setTimeout(hide, calm ? 220 : 520);
    window.addEventListener('load', function () { setTimeout(hide, 120); }, { once: true });
  }

  function interceptNavigation() {
    document.addEventListener('click', function (e) {
      const link = e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return;
      let url;
      try { url = new URL(href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      showPreloader();
    }, true);
  }

  /* ---------------- esports note popup ---------------- */
  const NOTE_SEEN = 'fs_note_popup_seen';

  function notePopupHTML() {
    return '<div class="fs-sheet fs-note-pop" lang="hi">'
      + '<h2>ईस्पोर्ट्स भी खेल है — इसलिए यह ऐप इसे अलग लॉग में रखता है</h2>'
      + '<p>भारत सरकार ने ई-स्पोर्ट्स को “बहु-खेल स्पर्धाओं के भाग के रूप में” मान्यता दी है, और 2023 के एशियाई खेलों में यह आधिकारिक पदक स्पर्धा था।</p>'
      + '<ul>'
      + '<li>ईस्पोर्ट्स के मिनट, सेशन और गेम पूरी तरह दर्ज होते हैं।</li>'
      + '<li>वे शारीरिक लक्ष्य में नहीं गिने जाते, क्योंकि यह ऐप शारीरिक हलचल नापता है।</li>'
      + '<li>अलग लॉग का मतलब कम नहीं — बस अलग, ताकि संतुलन साफ़ दिखे।</li>'
      + '</ul>'
      + '<div class="fs-note-pop-actions">'
      + '<a class="fs-btn fs-btn-primary" href="' + rootPath('notes/EsportsNote.html') + '" data-note-open>पूरा नोट पढ़ें</a>'
      + '<a class="fs-btn fs-btn-ghost" href="' + rootPath('notes/FAQ.html') + '" data-note-open>सवाल-जवाब</a>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-note-close>बंद करें</button>'
      + '</div>'
      + '<p style="font-size:12px">हर विज़िट पर एक बार यह नोट दिखेगा। बंद करना काफी है — कुछ छिपता नहीं है।</p>'
      + '</div>';
  }

  function markNoteSeen() {
    try { sessionStorage.setItem(NOTE_SEEN, '1'); } catch (e) {}
  }

  function showNotePopup() {
    try { if (sessionStorage.getItem(NOTE_SEEN) === '1') return; } catch (e) {}
    if (!/FitStreakDashboard|FitStreakMobile|index\.html$|\/$/.test(location.pathname)) return;
    if (document.getElementById('fs-note-pop')) return;
    const sheet = buildSheet('fs-note-pop');
    sheet.innerHTML = notePopupHTML();
    sheet.querySelector('[data-note-close]').addEventListener('click', function () {
      markNoteSeen();
      hideSheet('fs-note-pop');
    });
    sheet.querySelectorAll('[data-note-open]').forEach(function (a) {
      a.addEventListener('click', markNoteSeen);
    });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet) { markNoteSeen(); hideSheet('fs-note-pop'); }
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { markNoteSeen(); hideSheet('fs-note-pop'); document.removeEventListener('keydown', esc); }
    });
    showSheet('fs-note-pop');
  }

  function init() {
    applyEasy();
    applyLanguage();
    addMenuExtras();
    bindToggleButtons();
    consentBar();
    showPreloader();
    interceptNavigation();
    setupReveal();
    let revealTimer = null;
    const rescan = new MutationObserver(function () {
      clearTimeout(revealTimer);
      revealTimer = setTimeout(setupReveal, 120);
    });
    rescan.observe(document.body, { childList: true, subtree: true });
    const firstRun = !read(K.welcomed, false);
    const path = location.pathname;
    const appPage = /FitStreakDashboard|FitStreakMobile|index\.html$|\/$/.test(path);
    if (firstRun && appPage) {
      setTimeout(openWelcome, 600);
    } else if (appPage) {
      setTimeout(showNotePopup, 700);
    }
    /* Keep an eye on content the app re-renders after this runs. */
    const observer = new MutationObserver(function () { translateTree(document.body); });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.FS_UX = {
    t: t,
    apply: function () { translateTree(document.body); renderEasySummary(); },
    tour: startTour,
    openLanguage: openLanguageSheet,
    help: openHelp,
    language: function () { return lang; },
    easy: function () { return easy; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
