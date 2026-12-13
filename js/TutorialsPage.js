(function () {
  'use strict';
  const CLIPS = window.FITSTREAK_TUTORIALS || [];
  const THEME_KEY = 'fitstreak_theme_v1';
  let index = 0;
  let captionsOn = true;

  function read(k, fb) { try { const r = localStorage.getItem(k); return r === null ? fb : JSON.parse(r); } catch (e) { return fb; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  const themeBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  function applyTheme(mode) {
    const dark = mode === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    if (themeIcon && window.FS_THEME_ICON) window.FS_THEME_ICON(themeIcon, dark);
  }
  applyTheme(read(THEME_KEY, 'light'));
  if (themeBtn) themeBtn.addEventListener('click', function () {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    write(THEME_KEY, next);
    applyTheme(next);
  });

  const video = document.getElementById('tut-video');
  const audio = document.getElementById('tut-audio');
  const fallback = document.getElementById('tut-audio-fallback');
  const track = document.getElementById('tut-track');
  const titleEl = document.getElementById('tut-title');
  const summaryEl = document.getElementById('tut-summary');
  const durationEl = document.getElementById('tut-duration');
  const transcriptEl = document.getElementById('tut-transcript');
  const playlistEl = document.getElementById('tut-playlist');

  function clock(seconds) {
    const s = Math.round(seconds || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function renderPlaylist() {
    playlistEl.innerHTML = CLIPS.map(function (clip, i) {
      return '<button type="button" class="fs-tut-item' + (i === index ? ' is-active' : '') + '" data-clip="' + i + '">'
        + '<span class="fs-tut-num">' + (i + 1) + '</span>'
        + '<span class="fs-tut-item-main"><strong>' + clip.title + '</strong><span>' + clip.summary + '</span></span>'
        + '<span class="fs-tut-len">' + clock(clip.duration) + '</span>'
        + '</button>';
    }).join('');
    playlistEl.querySelectorAll('[data-clip]').forEach(function (btn) {
      btn.addEventListener('click', function () { select(Number(btn.getAttribute('data-clip'))); });
    });
  }

  function renderTranscript(clip) {
    transcriptEl.innerHTML = clip.captions.map(function (cue) {
      return '<li><span class="fs-tut-cue-time">' + clock(cue.start) + '</span> ' + cue.text + '</li>';
    }).join('');
  }

  function showAudioFallback(clip) {
    if (fallback) fallback.hidden = false;
    if (video) video.hidden = true;
    if (audio) { audio.src = clip.audio; audio.load(); }
  }

  function select(i) {
    if (!CLIPS.length) return;
    index = (i + CLIPS.length) % CLIPS.length;
    const clip = CLIPS[index];
    titleEl.textContent = clip.title;
    summaryEl.textContent = clip.summary;
    durationEl.textContent = clock(clip.duration);
    renderTranscript(clip);
    renderPlaylist();
    if (video) {
      video.hidden = false;
      if (fallback) fallback.hidden = true;
      if (audio) audio.pause();
      if (track) { track.src = clip.captionsTrack; track.track.mode = captionsOn ? 'showing' : 'hidden'; }
      video.src = clip.video;
      video.load();
    }
    if (location.hash !== '#' + clip.id) {
      try { history.replaceState(null, '', '#' + clip.id); } catch (e) {}
    }
    if (window.FS_UX) window.FS_UX.apply();
  }

  if (video) {
    video.addEventListener('error', function () {
      if (!CLIPS.length) return;
      showAudioFallback(CLIPS[index]);
    });
    video.addEventListener('loadeddata', function () {
      if (fallback) fallback.hidden = true;
      video.hidden = false;
    });
  }

  const capBtn = document.getElementById('tut-captions-toggle');
  if (capBtn) capBtn.addEventListener('click', function () {
    captionsOn = !captionsOn;
    capBtn.setAttribute('aria-pressed', captionsOn ? 'true' : 'false');
    capBtn.textContent = 'Captions: ' + (captionsOn ? 'on' : 'off');
    if (track && track.track) track.track.mode = captionsOn ? 'showing' : 'hidden';
  });
  const prev = document.getElementById('tut-prev');
  const next = document.getElementById('tut-next');
  if (prev) prev.addEventListener('click', function () { select(index - 1); });
  if (next) next.addEventListener('click', function () { select(index + 1); });

  const fromHash = CLIPS.findIndex(function (c) { return '#' + c.id === location.hash; });
  renderPlaylist();
  select(fromHash >= 0 ? fromHash : 0);
})();
