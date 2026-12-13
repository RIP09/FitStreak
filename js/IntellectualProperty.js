(function () {
      const THEME_KEY = 'fitstreak_theme_v1';
      function safeRead(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
      function safeWrite(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
      const themeBtn = document.getElementById('theme-toggle-btn');
      const themeIcon = document.getElementById('theme-icon');
      function applyTheme(m) { const d = m === 'dark'; document.documentElement.classList.toggle('dark', d); if (window.FS_THEME_ICON) window.FS_THEME_ICON(themeIcon, d); }
      applyTheme(safeRead(THEME_KEY, 'light'));
      themeBtn.addEventListener('click', () => { const n = document.documentElement.classList.contains('dark') ? 'light' : 'dark'; safeWrite(THEME_KEY, n); applyTheme(n); });

      const H_KEY = 'fitstreak_hydration_v1';
      const todayKey = new Date().toISOString().slice(0, 10);
      function readH() { try { const d = JSON.parse(localStorage.getItem(H_KEY) || '{}'); return d.date === todayKey ? Number(d.count || 0) : 0; } catch (e) { return 0; } }
      function writeH(c) { try { localStorage.setItem(H_KEY, JSON.stringify({ date: todayKey, count: c })); } catch (e) {} }
      let count = readH();
      const el = document.getElementById('hydration-count');
      function update() { if (el) el.textContent = count + ' / 8'; }
      document.getElementById('hydration-plus').addEventListener('click', () => { count = Math.min(16, count + 1); writeH(count); update(); });
      document.getElementById('hydration-minus').addEventListener('click', () => { count = Math.max(0, count - 1); writeH(count); update(); });
      update();
    })();
