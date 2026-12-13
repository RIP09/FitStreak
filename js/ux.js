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

  let lang = read(K.lang, 'en') === 'hi' ? 'hi' : 'en';
  let easy = Boolean(read(K.easy, false));

  /* ---------------- translations ---------------- */
  const HI = {
    /* menu + shared chrome */
    'Menu': 'मेन्यू',
    'Home': 'होम',
    'Dashboard': 'डैशबोर्ड',
    'Esports log & titles': 'ईस्पोर्ट्स लॉग और गेम्स',
    'Global activities': 'दुनिया भर की गतिविधियाँ',
    'Customize activities': 'गतिविधियाँ बदलें',
    'Guide & legal': 'गाइड और कानूनी जानकारी',
    'Load demo data': 'डेमो डेटा डालें',
    'Backup & export': 'बैकअप और एक्सपोर्ट',
    'Clear all my data': 'मेरा सारा डेटा हटाएँ',
    'Demo & data': 'डेमो और डेटा',
    'Admin console': 'एडमिन कंसोल',
    'Accessibility & help': 'सुविधा और मदद',
    'Easy mode': 'आसान मोड',
    'Language': 'भाषा',
    'Help & how it works': 'मदद और कैसे काम करता है',
    'Show me around': 'मुझे घुमाकर दिखाएँ',
    'Close': 'बंद करें',
    'Next': 'आगे',
    'Back': 'पीछे',
    'Skip': 'छोड़ें',
    'Done': 'पूरा हुआ',
    /* homepage */
    'Track the movement that counts. Gaming has its own log.': 'जो हलचल मायने रखती है उसे दर्ज करें। गेमिंग का अपना अलग लॉग है।',
    'Choose how to start': 'शुरू कैसे करें चुनें',
    'Try it with demo data': 'डेमो डेटा से देखें',
    'Load demo data & open': 'डेमो डेटा डालें और खोलें',
    'Start with your own data': 'अपने डेटा से शुरू करें',
    'Start fresh': 'खाली शुरू करें',
    'What is inside': 'ऐप में क्या है',
    'Log an entry': 'एंट्री जोड़ें',
    'Saved history': 'सेव हुआ इतिहास',
    'Edit and delete': 'बदलें और हटाएँ',
    'Filter and search': 'छाँटें और खोजें',
    'Goal and dashboard': 'लक्ष्य और डैशबोर्ड',
    'Smart alerts': 'स्मार्ट अलर्ट',
    'How esports works': 'ईस्पोर्ट्स कैसे काम करता है',
    'Other screens': 'दूसरी स्क्रीन',
    'Customize': 'बदलें',
    'Open the app': 'ऐप खोलें',
    'Open the esports directory': 'ईस्पोर्ट्स गेम्स देखें',
    'Laptop dashboard': 'लैपटॉप डैशबोर्ड',
    'Phone layout': 'फ़ोन लेआउट',
    'Smart movement tracker for students': 'छात्रों के लिए स्मार्ट मूवमेंट ट्रैकर',
    /* dashboard + phone */
    'Weekly active-minutes goal': 'हफ़्ते के सक्रिय मिनट का लक्ष्य',
    'Weekly goal': 'हफ़्ते का लक्ष्य',
    'Total active time': 'कुल सक्रिय समय',
    'Active days': 'सक्रिय दिन',
    'Rolling 7-day week': 'पिछले 7 दिन',
    'Exam-Week Mode': 'परीक्षा सप्ताह मोड',
    'Exam Mode': 'परीक्षा मोड',
    'Edit goal': 'लक्ष्य बदलें',
    'Edit': 'बदलें',
    'Activity history': 'गतिविधि इतिहास',
    'Saved history': 'सेव हुआ इतिहास',
    'Minutes by activity': 'गतिविधि के हिसाब से मिनट',
    'Last 7 days breakdown': 'पिछले 7 दिन का हिसाब',
    'Clear filters': 'फ़िल्टर हटाएँ',
    'Overview': 'सारांश',
    'Activity Log': 'गतिविधि लॉग',
    'Coach & Milestones': 'कोच और उपलब्धियाँ',
    'History': 'इतिहास',
    'Coach': 'कोच',
    'AI Fitness Coach': 'एआई फिटनेस कोच',
    'Live advice': 'लाइव सलाह',
    'Movement timer': 'मूवमेंट टाइमर',
    'Start': 'शुरू',
    'Reset': 'रीसेट',
    'Weekly comparison & personal bests': 'हफ़्ते की तुलना और बेस्ट रिकॉर्ड',
    'This week vs last week': 'इस हफ़्ते बनाम पिछले हफ़्ते',
    'Personal best day': 'सबसे अच्छा दिन',
    'All-time logged': 'अब तक कुल',
    'Campus Challenges': 'कैंपस चुनौतियाँ',
    'Copy Streak Card': 'स्ट्रीक कार्ड कॉपी करें',
    'Esports log — tracked, not counted': 'ईस्पोर्ट्स लॉग — दर्ज होता है, गिना नहीं जाता',
    'Log an esports session': 'ईस्पोर्ट्स सेशन जोड़ें',
    'Browse esports titles': 'ईस्पोर्ट्स गेम्स देखें',
    'Esports this week': 'इस हफ़्ते ईस्पोर्ट्स',
    'Esports all time': 'अब तक ईस्पोर्ट्स',
    'Top title': 'सबसे ज़्यादा खेला गेम',
    'Last session': 'पिछला सेशन',
    'No sessions saved yet': 'अभी कोई सेशन सेव नहीं है',
    'Log my first activity': 'मेरी पहली गतिविधि जोड़ें',
    'Minutes': 'मिनट',
    'Category': 'श्रेणी',
    'Date': 'तारीख',
    'Energy after (1–5)': 'बाद में ऊर्जा (1–5)',
    'Choose activity (tap one)': 'गतिविधि चुनें (एक पर टैप करें)',
    'Save entry': 'एंट्री सेव करें',
    'Cancel': 'रद्द करें',
    'Log activity': 'गतिविधि जोड़ें',
    'Log a session': 'सेशन जोड़ें',
    'Hydration': 'पानी',
    'Demo data is loaded.': 'डेमो डेटा लोड है।',
    'Clear demo data': 'डेमो डेटा हटाएँ',
    'Clear': 'हटाएँ',
    /* guidance */
    'You are in easy mode': 'आप आसान मोड में हैं',
    'Plain summary': 'सरल सारांश',
    'This week you moved': 'इस हफ़्ते आपने',
    'Your goal is': 'आपका लक्ष्य है',
    'Add my activity': 'मेरी गतिविधि जोड़ें',
    'Show me how': 'मुझे तरीका दिखाएँ',
    'Welcome to FitStreak': 'फिटस्ट्रीक में आपका स्वागत है',
    'FitStreak tracks how much you move': 'फिटस्ट्रीक दर्ज करता है कि आप कितना चलते-फिरते हैं',
    'Log now': 'अभी दर्ज करें',
    'Days with movement this week': 'इस हफ़्ते हलचल वाले दिन',
    'Personalized from your recent sessions': 'आपके हाल के सेशन से बनी सलाह',
    'Time a break & log in one tap': 'ब्रेक लें, एक टैप में दर्ज करें',
    'Avg. energy after': 'सेशन के बाद औसत ऊर्जा',
    'Esports': 'ईस्पोर्ट्स',
    'Global MCQ': 'वैश्विक गतिविधियाँ',
    'Guide & Legal': 'गाइड और कानूनी',
    'Rolling 7d': 'पिछले 7 दिन',
    'Log it': 'इसे दर्ज करें',
    'Rebuild plan': 'योजना फिर बनाएँ',
    'Weekly report': 'साप्ताहिक रिपोर्ट',
    'Today\'s plan, built from your data': 'आज की योजना, आपके डेटा से',
    'Automations running now': 'अभी चल रहे ऑटोमेशन'
  };

  function t(text) {
    if (lang !== 'hi' || !text) return text;
    const key = String(text).trim();
    if (HI[key]) return HI[key];
    /* dynamic sentences */
    let m = key.match(/^You're (\d+) minutes short of this week's goal\.$/);
    if (m) return 'इस हफ़्ते का लक्ष्य ' + m[1] + ' मिनट दूर है।';
    m = key.match(/^Weekly goal reached! Keep building momentum\.$/);
    if (m) return 'हफ़्ते का लक्ष्य पूरा! ऐसे ही चलते रहें।';
    m = key.match(/^No activity logged for (\d+) days\. Time to move!$/);
    if (m) return m[1] + ' दिन से कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!';
    m = key.match(/^No activity logged yet\. Log your first session today!$/);
    if (m) return 'अभी कोई गतिविधि दर्ज नहीं है। आज अपना पहला सेशन जोड़ें!';
    m = key.match(/^No activity logged yet\. Time to move!$/);
    if (m) return 'अभी कोई गतिविधि दर्ज नहीं है। चलिए शुरू करें!';
    m = key.match(/^(\d+) minutes left to reach your (\d+)-minute weekly target\.$/);
    if (m) return 'हफ़्ते का ' + m[2] + ' मिनट लक्ष्य पूरा करने के लिए ' + m[1] + ' मिनट बाकी हैं।';
    m = key.match(/^(\d+) \/ (\d+) min$/);
    if (m) return m[1] + ' / ' + m[2] + ' मिनट';
    m = key.match(/^Across (\d+) sessions? in 7 days$/);
    if (m) return '7 दिन में ' + m[1] + ' सेशन';
    m = key.match(/^(\d+) sample sessions, so the charts and both alerts have something to show\. Clear it before you log your own week\.$/);
    if (m) return m[1] + ' नमूना सेशन, ताकि चार्ट और दोनों अलर्ट कुछ दिखा सकें। अपना डेटा डालने से पहले इसे हटाएँ।';
    m = key.match(/^(\d+) min$/);
    if (m) return m[1] + ' मिनट';
    m = key.match(/^(\d+) \/ 7$/);
    if (m) return m[1] + ' / 7';
    return text;
  }

  const textOriginals = new WeakMap();
  function translateNode(node) {
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    if (!textOriginals.has(node)) textOriginals.set(node, raw);
    const original = textOriginals.get(node);
    const trimmed = original.trim();
    if (lang === 'hi') {
      let mapped = HI[trimmed];
      if (!mapped) {
        const guess = t(trimmed);
        if (guess !== trimmed) mapped = guess;
      }
      node.nodeValue = mapped ? original.replace(trimmed, mapped) : original;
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
    const s = weekStats();
    const hi = lang === 'hi';
    card.innerHTML =
      '<h2>' + (hi ? 'सरल सारांश' : 'Plain summary') + '</h2>'
      + '<p>' + (s.total === 0
        ? (hi ? 'अभी कोई गतिविधि दर्ज नहीं है। नीचे "मेरी गतिविधि जोड़ें" दबाएँ और आज जो किया वह लिखें।' : 'Nothing is logged yet. Press "Add my activity" and write down what you did today.')
        : (hi
          ? 'इस हफ़्ते आपने ' + s.minutes + ' मिनट हलचल की और ' + s.days + ' दिन सक्रिय रहे। आपका लक्ष्य ' + s.goal + ' मिनट है' + (s.remaining > 0 ? ', ' + s.remaining + ' मिनट बाकी हैं।' : ' और वह पूरा हो गया।')
          : 'This week you moved for ' + s.minutes + ' minutes across ' + s.days + ' active days. Your goal is ' + s.goal + ' minutes' + (s.remaining > 0 ? ', ' + s.remaining + ' to go.' : ', and you have reached it.')))
      + '</p>'
      + '<div class="fs-easy-summary-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-easy-add>' + (hi ? 'मेरी गतिविधि जोड़ें' : 'Add my activity') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-easy-tour>' + (hi ? 'मुझे तरीका दिखाएँ' : 'Show me how') + '</button>'
      + '</div>';
    const addBtn = card.querySelector('[data-easy-add]');
    if (addBtn) addBtn.addEventListener('click', function () {
      const target = document.getElementById('open-log-modal-btn') || document.getElementById('m-open-log-btn');
      if (target) target.click();
    });
    const tourBtn = card.querySelector('[data-easy-tour]');
    if (tourBtn) tourBtn.addEventListener('click', startTour);
  }

  function applyLanguage() {
    document.documentElement.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.textContent = (lang === 'hi' ? 'भाषा' : 'Language') + ': ' + (lang === 'hi' ? 'हिंदी' : 'English');
    });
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
    const hi = lang === 'hi';
    return '<div class="fs-sheet">'
      + '<h2>' + (hi ? 'फिटस्ट्रीक में आपका स्वागत है' : 'Welcome to FitStreak') + '</h2>'
      + '<p>' + (hi
        ? 'फिटस्ट्रीक दर्ज करता है कि आप दिन में कितना चलते-फिरते हैं, और उसे हफ़्ते के लक्ष्य से मिलाता है।'
        : 'FitStreak records how much you move each day and measures it against a weekly goal.') + '</p>'
      + '<ul>'
      + '<li>' + (hi ? 'हर बार जब आप चलें, खेलें या योग करें, उसे "गतिविधि जोड़ें" से दर्ज करें।' : 'Every time you walk, play or stretch, add it with "Log activity".') + '</li>'
      + '<li>' + (hi ? 'आपका डेटा सिर्फ़ इस ब्राउज़र में रहता है। कोई लॉगिन नहीं, कोई सर्वर नहीं।' : 'Your data stays in this browser. No login, no server.') + '</li>'
      + '<li>' + (hi ? 'ईस्पोर्ट्स अलग लॉग में दर्ज होता है और शारीरिक लक्ष्य में नहीं गिना जाता।' : 'Esports is logged separately and never counted towards the physical goal.') + '</li>'
      + '</ul>'
      + '<div class="fs-sheet-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-welcome-tour>' + (hi ? 'मुझे घुमाकर दिखाएँ' : 'Show me around') + '</button>'
      + '<button type="button" class="fs-btn fs-btn-ghost" data-welcome-skip>' + (hi ? 'छोड़ें' : 'Skip for now') + '</button>'
      + '</div>'
      + '<div class="fs-toggle-row">'
      + '<button type="button" class="fs-toggle" data-easy-toggle aria-pressed="false">Easy mode</button>'
      + '<button type="button" class="fs-toggle" data-lang-toggle>Language</button>'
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
      + '<a class="fs-btn fs-btn-ghost" href="' + rootPath('admin/AdminConsole.html') + '">' + (hi ? 'एडमिन कंसोल' : 'Admin console') + '</a>'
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
      '[data-welcome-skip]': function () { write(K.welcomed, true); hideSheet('fs-welcome'); }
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
      btn.addEventListener('click', function () { toggleLanguage(); });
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
  function toggleLanguage() {
    lang = lang === 'hi' ? 'en' : 'hi';
    write(K.lang, lang);
    applyLanguage();
    applyEasy();
    try { document.dispatchEvent(new CustomEvent('fs:language', { detail: { lang: lang } })); } catch (e) {}
    const live = document.getElementById('fs-a11y-status');
    if (live) live.textContent = lang === 'hi' ? 'भाषा: हिंदी' : 'Language: English';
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
    langBtn.textContent = t('Language') + ': ' + (lang === 'hi' ? 'हिंदी' : 'English');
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
    const hi = lang === 'hi';
    const bar = document.createElement('div');
    bar.id = 'fs-consent';
    bar.className = 'fs-consent';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Storage notice');
    bar.innerHTML = '<p class="fs-consent-text">'
      + (hi
        ? '<strong>आपका डेटा इसी ब्राउज़र में रहता है।</strong> फिटस्ट्रीक आपकी एंट्रियाँ local storage में रखता है ताकि रीलोड के बाद भी बनी रहें। कोई कुकी नहीं, कोई ट्रैकर नहीं, कोई सर्वर नहीं।'
        : '<strong>Your data stays in this browser.</strong> FitStreak keeps your entries in local storage so they survive a reload. No cookies, no trackers, no server.')
      + '</p>'
      + '<div class="fs-consent-actions">'
      + '<button type="button" class="fs-btn fs-btn-primary" data-consent-ok>' + (hi ? 'समझ गया' : 'Got it') + '</button>'
      + '<a class="fs-btn fs-btn-ghost" href="' + rootPath('legal-privacy/PrivacyPolicy.html') + '">' + (hi ? 'प्राइवेसी पेज' : 'Privacy page') + '</a>'
      + '</div>';
    document.body.appendChild(bar);
    bar.querySelector('[data-consent-ok]').addEventListener('click', function () {
      write(K.consent, { choice: 'accepted', at: new Date().toISOString(), scope: 'local storage only' });
      bar.remove();
    });
  }

  function init() {
    applyEasy();
    applyLanguage();
    addMenuExtras();
    bindToggleButtons();
    consentBar();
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
    }
    /* Keep an eye on content the app re-renders after this runs. */
    const observer = new MutationObserver(function () { translateTree(document.body); });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.FS_UX = {
    t: t,
    apply: function () { translateTree(document.body); renderEasySummary(); },
    tour: startTour,
    help: openHelp,
    language: function () { return lang; },
    easy: function () { return easy; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
