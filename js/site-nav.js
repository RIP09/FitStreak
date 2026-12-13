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
    { label: 'Dashboard', icon: 'dashboard', href: href(DASH) },
    { label: 'Esports log & titles', icon: 'sports_esports', href: href('esports-directory/EsportsDirectory.html') },
    { label: 'Global activities', icon: 'public', href: href('global-discovery/TraditionalGlobalDiscovery.html') },
    { label: 'Customize activities', icon: 'tune', href: href('sports-customization/SportsCustomizationDashboard.html') },
    { label: 'Tutorials', icon: 'smart_display', href: href('tutorials/Tutorials.html') },
    { label: 'Guide & legal', icon: 'menu_book', href: href('onboarding-tutorial/OnboardingTutorial.html') },
    { label: 'Admin console', icon: 'admin_panel_settings', href: href('admin/AdminConsole.html') }
  ];
  var dataActions = [
    { label: 'Load demo data', icon: 'science', href: href(DASH) + '?demo=1', action: true },
    { label: 'Backup & export', icon: 'cloud_download', href: href(DASH) + '?backup=1', action: true },
    { label: 'Clear all my data', icon: 'delete_forever', href: href(DASH) + '?reset=1', danger: true, action: true }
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
      '<span class="material-symbols-outlined" aria-hidden="true">' + item.icon + '</span>' +
      '<span>' + item.label + '</span></a>';
  }

  function buildMenu() {
    var wrap = document.createElement('div');
    wrap.className = 'fs-menu-wrap';
    wrap.innerHTML =
      '<button type="button" id="fs-menu-btn" class="fs-menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="fs-menu-panel" aria-label="Open section menu">' +
        '<span class="material-symbols-outlined" aria-hidden="true">menu</span>' +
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

  function placeMenu() {
    var wrap = buildMenu();
    var row = headerRow();
    if (!row) { document.body.appendChild(wrap); return; }

    /* On phone widths the header is already tight, so the menu takes the slot
       of the tutorial "?" shortcut (the same destination lives in the menu). */
    if (window.matchMedia('(max-width: 767px)').matches) {
      var help = row.querySelector('a[href*="OnboardingTutorial"]');
      if (help && help.parentNode) { help.parentNode.replaceChild(wrap, help); return; }
    }
    var controls = row.lastElementChild;
    if (controls && controls.tagName === 'DIV') { controls.appendChild(wrap); return; }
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

  function init() { linkLogo(); placeMenu(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
