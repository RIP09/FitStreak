(function () {
  'use strict';
  /* Shared FitStreak chrome: a section menu on every page plus a logo that
     always leads back to the homepage. Injected so the eight pages stay in
     step without hand-editing each header. */
  var script = document.currentScript;
  var rootUrl = script ? new URL('../', script.src) : new URL('./', window.location.href);
  function href(p) { return new URL(p, rootUrl).pathname; }

  var PHONE = /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent)
    || window.matchMedia('(max-width: 767px)').matches;
  var DASH = PHONE ? 'fitstreak-mobile/FitStreakMobile.html' : 'fitstreak-desktop/FitStreakDashboard.html';

  var sections = [
    { label: 'Home', icon: 'home', href: href('index.html') },
    { label: 'Dashboard', icon: 'squares-2x2', href: href(DASH) },
    { label: 'Multi-sports', icon: 'sports_soccer', href: href('multi-sports/MultiSports.html') },
    { label: 'Esports log & titles', icon: 'puzzle-piece', href: href('esports-directory/EsportsDirectory.html') },
    { label: 'Global activities', icon: 'globe-alt', href: href('global-discovery/TraditionalGlobalDiscovery.html') },
    { label: 'Customize activities', icon: 'adjustments-horizontal', href: href('sports-customization/SportsCustomizationDashboard.html') },
    { label: 'Notes & FAQ', icon: 'document-text', href: href('notes/EsportsNote.html') },
    { label: 'Tutorials', icon: 'play-circle', href: href('tutorials/Tutorials.html') },
    { label: 'Guide & legal', icon: 'book-open', href: href('onboarding-tutorial/OnboardingTutorial.html') },
    { label: 'Contact the owner', icon: 'chat-bubble-left-right', href: href('contact-owner/ContactOwner.html') }
  ];
  var dataActions = [
    { label: 'Load demo data', icon: 'beaker', href: href(DASH) + '?demo=1', action: true },
    { label: 'Backup & export', icon: 'arrow-down-tray', href: href(DASH) + '?backup=1', action: true },
    { label: 'Clear all my data', icon: 'trash', href: href(DASH) + '?reset=1', danger: true, action: true }
  ];

  function isCurrent(target) {
    try { return new URL(target, window.location.origin).pathname === window.location.pathname; }
    catch (e) { return false; }
  }

  function itemHTML(item) {
    var current = !item.action && isCurrent(item.href);
    var cls = 'fs-menu-item' + (item.danger ? ' fs-menu-item--danger' : '') + (current ? ' is-current' : '');
    return '<a class="' + cls + '" role="menuitem" href="' + item.href + '"' +
      (current ? ' aria-current="page"' : '') + '>' +
      window.FS_ICON(item.icon) +
      '<span>' + item.label + '</span></a>';
  }

  function buildMenu() {
    var wrap = document.createElement('div');
    wrap.className = 'fs-menu-wrap';
    wrap.innerHTML =
      '<button type="button" id="fs-menu-btn" class="fs-menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="fs-menu-panel" aria-label="Open section menu">' +
        window.FS_ICON('bars-3') +
        '<span class="fs-menu-btn-label">Menu</span>' +
      '</button>' +
      '<div class="fs-menu-panel" id="fs-menu-panel" role="menu" aria-label="FitStreak sections" hidden>' +
        sections.map(itemHTML).join('') +
        '<div class="fs-menu-sep"></div>' +
        '<p class="fs-menu-label">Demo &amp; data</p>' +
        dataActions.map(itemHTML).join('') +
      '</div>';

    var btn = wrap.querySelector('#fs-menu-btn');
    var panel = wrap.querySelector('#fs-menu-panel');

    function close() {
      panel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }
    function open() {
      panel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var first = panel.querySelector('.fs-menu-item');
      if (first) first.focus({ preventScroll: true });
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (panel.hidden) open(); else close();
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });

    var clearLink = panel.querySelector('.fs-menu-item--danger');
    if (clearLink) {
      clearLink.addEventListener('click', function (e) {
        if (!window.confirm('Delete every saved session in this browser? This cannot be undone.')) e.preventDefault();
      });
    }
    return wrap;
  }

  function headerRow() {
    var header = document.querySelector('header');
    if (!header) return null;
    var kids = Array.prototype.slice.call(header.children);
    var row = kids.filter(function (el) { return el.tagName === 'DIV'; })[0];
    return row || null;
  }

  /* A language button that sits in the header on every page, so the choice is
     always one tap away and not buried inside the menu. */
  function buildLangButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'fs-lang-btn';
    btn.className = 'fs-menu-btn fs-lang-btn';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', 'Change language');
    btn.innerHTML = window.FS_ICON('language')
      + '<span class="fs-lang-btn-code">' + currentLangCode().toUpperCase() + '</span>';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (window.FS_UX && window.FS_UX.openLanguage) window.FS_UX.openLanguage();
    });
    document.addEventListener('fs:language', function () {
      var code = currentLangCode();
      btn.querySelector('.fs-lang-btn-code').textContent = code.toUpperCase();
      btn.setAttribute('aria-label', 'Change language, now ' + code);
    });
    return btn;
  }
  /* Multi-sports is a visible top-level control on every page, not a menu item
     only: it is the page that puts esports next to the other sports. */
  function buildSportsButton() {
    var a = document.createElement('a');
    a.id = 'fs-sports-btn';
    a.className = 'fs-menu-btn fs-sports-btn';
    a.href = href('multi-sports/MultiSports.html');
    a.innerHTML = window.FS_ICON('trophy')
      + '<span class="fs-sports-btn-label">Multi-sports</span>';
    if (isCurrent(a.href)) a.setAttribute('aria-current', 'page');
    return a;
  }

  function currentLangCode() {
    try { return (localStorage.getItem('fitstreak_lang_v1') || '"en"').replace(/"/g, ''); } catch (e) { return 'en'; }
  }

  function placeMenu() {
    var wrap = buildMenu();
    var langBtn = buildLangButton();
    var sportsBtn = buildSportsButton();
    var row = headerRow();
    if (!row) { document.body.appendChild(sportsBtn); document.body.appendChild(langBtn); document.body.appendChild(wrap); return; }

    /* On phone widths the header is already tight, so the menu takes the slot
       of the tutorial "?" shortcut (the same destination lives in the menu). */
    if (window.matchMedia('(max-width: 767px)').matches) {
      var help = row.querySelector('a[href*="OnboardingTutorial"]');
      if (help && help.parentNode) {
        help.parentNode.replaceChild(wrap, help);
        wrap.parentNode.insertBefore(langBtn, wrap);
        wrap.parentNode.insertBefore(sportsBtn, langBtn);
        return;
      }
    }
    var controls = row.lastElementChild;
    if (controls && controls.tagName === 'DIV') { controls.appendChild(sportsBtn); controls.appendChild(langBtn); controls.appendChild(wrap); return; }
    row.appendChild(sportsBtn);
    row.appendChild(langBtn);
    row.appendChild(wrap);
  }

  function linkLogo() {
    var img = document.querySelector('img[alt*="logo" i]');
    if (!img) return;
    var a = img.closest('a');
    if (!a) {
      a = document.createElement('a');
      a.className = 'fs-logo-link';
      a.setAttribute('aria-label', 'FitStreak home');
      img.parentNode.insertBefore(a, img);
      a.appendChild(img);
    }
    a.href = href('index.html');
    a.setAttribute('title', 'FitStreak home');
  }

  /* If a page hides its header actions at some width (the desktop layout does on
     a phone), the two controls move to a small fixed bar so they stay visible. */
  function ensureVisible(controls) {
    controls.forEach(function (el) { el.__fsHome = el.parentNode; });
    var check = function () {
      /* Judge the slot, not the buttons: once moved into the fixed bar the
         buttons are visible, which would flip the decision back and forth. */
      var hidden = controls.some(function (el) {
        var home = el.__fsHome || el.parentNode;
        if (!home || !home.getBoundingClientRect) return false;
        var st = window.getComputedStyle(home);
        var r = home.getBoundingClientRect();
        return st.display === 'none' || st.visibility === 'hidden' || !r.height;
      });
      var bar = document.getElementById('fs-topbar-fixed');
      if (hidden) {
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'fs-topbar-fixed';
          bar.className = 'fs-topbar-fixed';
          document.body.appendChild(bar);
          document.body.classList.add('fs-has-topbar');
        }
        controls.forEach(function (el) {
          if (!el.__fsHome) el.__fsHome = el.parentNode;
          if (el.parentNode !== bar) bar.appendChild(el);
        });
      } else if (bar) {
        /* Put the controls back where they belong before the bar goes, or they
           would leave the document with it. */
            controls.forEach(function (el) { if (el.__fsHome) el.__fsHome.appendChild(el); });
        bar.remove();
        document.body.classList.remove('fs-has-topbar');
      }
    };
    check();
    [120, 400, 900, 1600].forEach(function (ms) { setTimeout(check, ms); });
    window.addEventListener('resize', check);
    window.addEventListener('scroll', check, { passive: true });
  }

  function init() {
    linkLogo();
    placeMenu();
    /* The theme button belongs with the other header controls: on a phone the
       header row wraps it onto a line of its own, so it rides along into the
       fixed bar instead of sitting there alone. */
    ensureVisible([document.getElementById('fs-sports-btn'), document.getElementById('fs-lang-btn'),
      document.getElementById('theme-toggle-btn')].filter(Boolean));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
