(function () {
  'use strict';
  /* Accessibility controls. Every switch sets a class on <html>, is applied on
     every page before paint, and is remembered. The button is fixed on screen
     and sits clear of the language and multi-sports controls (top right) and
     of the consent bar and phone dock (bottom), so nothing overlaps. */
  var KEY = 'fitstreak_a11y_v1';

  var OPTIONS = [
    { id: 'text1', label: 'Text size: larger', note: 'Raises the whole page to 17 px base type.' },
    { id: 'text2', label: 'Text size: largest', note: 'Raises the whole page to 19 px base type.' },
    { id: 'contrast', label: 'High contrast', note: 'Darker text, stronger borders, heavier headings.' },
    { id: 'motion', label: 'Reduce motion', note: 'Turns off the reveals, the preloader animation and every transition.' },
    { id: 'dyslexia', label: 'Dyslexia-friendly reading', note: 'Wider letter and word spacing, taller lines, a plainer face.' },
    { id: 'cb', label: 'Colour-blind-safe status colours', note: 'Status uses blue and orange instead of green and red.' },
    { id: 'tap', label: 'Bigger tap targets', note: 'Every button and link gets at least 44 by 44 pixels.' },
    { id: 'focus', label: 'Always show the focus ring', note: 'Keyboard focus is drawn even for mouse users.' }
  ];

  function read() {
    try { var r = localStorage.getItem(KEY); return r ? JSON.parse(r) : {}; } catch (e) { return {}; }
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = read();

  function apply() {
    var root = document.documentElement;
    OPTIONS.forEach(function (o) {
      if (o.id === 'text1' || o.id === 'text2') return;
      root.classList.toggle('fs-a11y-' + o.id, Boolean(state[o.id]));
    });
    root.classList.toggle('fs-a11y-text1', Boolean(state.text1) && !state.text2);
    root.classList.toggle('fs-a11y-text2', Boolean(state.text2));
    var btn = document.getElementById('fs-a11y-btn');
    if (btn) {
      var on = Object.keys(state).filter(function (k) { return state[k]; }).length;
      btn.setAttribute('aria-label', 'Accessibility options' + (on ? ', ' + on + ' switched on' : ''));
      btn.classList.toggle('is-on', on > 0);
      var badge = btn.querySelector('.fs-a11y-count');
      if (badge) { badge.textContent = on || ''; badge.hidden = !on; }
    }
  }

  function toggle(id) {
    if (id === 'text1') {
      state.text1 = !state.text1;
      if (state.text1) state.text2 = false;
    } else if (id === 'text2') {
      state.text2 = !state.text2;
      if (state.text2) state.text1 = false;
    } else {
      state[id] = !state[id];
    }
    save(state);
    apply();
    paintPanel();
  }

  function paintPanel() {
    var host = document.getElementById('fs-a11y-list');
    if (!host) return;
    host.innerHTML = OPTIONS.map(function (o) {
      var on = o.id === 'text2' ? state.text2 : (o.id === 'text1' ? state.text1 && !state.text2 : state[o.id]);
      return '<li class="fs-a11y-row"><label><input type="checkbox" data-a11y="' + o.id + '"' + (on ? ' checked' : '') + '>'
        + '<span><strong>' + o.label + '</strong><em>' + o.note + '</em></span></label></li>';
    }).join('');
    host.querySelectorAll('[data-a11y]').forEach(function (box) {
      box.addEventListener('change', function () { toggle(box.getAttribute('data-a11y')); });
    });
  }

  function openPanel() {
    var host = document.getElementById('fs-a11y-panel');
    if (!host) {
      host = document.createElement('div');
      host.id = 'fs-a11y-panel';
      host.className = 'fs-a11y-panel';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-label', 'Accessibility options');
      host.innerHTML = '<h2>Accessibility</h2><p class="fs-a11y-intro">Every switch here changes this page and every other page, and stays set until you change it back.</p>'
        + '<ul class="fs-a11y-list" id="fs-a11y-list"></ul>'
        + '<div class="fs-sensor-actions"><button type="button" class="fs-btn fs-btn-ghost" id="fs-a11y-reset">Reset all</button>'
        + '<button type="button" class="fs-btn fs-btn-primary" id="fs-a11y-close">Close</button></div>';
      document.body.appendChild(host);
      document.getElementById('fs-a11y-close').addEventListener('click', closePanel);
      document.getElementById('fs-a11y-reset').addEventListener('click', function () { state = {}; save(state); apply(); paintPanel(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
    }
    host.hidden = false;
    paintPanel();
    var first = host.querySelector('input');
    if (first) first.focus();
  }
  function closePanel() {
    var host = document.getElementById('fs-a11y-panel');
    if (host) host.hidden = true;
    var btn = document.getElementById('fs-a11y-btn');
    if (btn) btn.focus();
  }

  function buildButton() {
    if (document.getElementById('fs-a11y-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'fs-a11y-btn';
    btn.className = 'fs-a11y-btn';
    btn.setAttribute('aria-label', 'Accessibility options');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = window.FS_ICON('user') + '<span class="fs-a11y-count" hidden></span>';
    btn.addEventListener('click', openPanel);
    document.body.appendChild(btn);
  }

  function markNotePage() {
    try { if (document.querySelector('.fs-note-main')) document.body.classList.add('fs-note-page'); } catch (e) {}
  }
  function init() { markNotePage(); apply(); buildButton(); apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
