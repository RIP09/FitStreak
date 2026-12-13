(function () {
      const THEME_KEY = 'fitstreak_theme_v1';
      function safeRead(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
      function safeWrite(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

      const themeBtn = document.getElementById('theme-toggle-btn');
      const themeIcon = document.getElementById('theme-icon');
      function applyTheme(m) {
        const d = m === 'dark';
        document.documentElement.classList.toggle('dark', d);
        if (window.FS_THEME_ICON) window.FS_THEME_ICON(themeIcon, d);
      }
      applyTheme(safeRead(THEME_KEY, 'light'));
      themeBtn.addEventListener('click', () => {
        const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        safeWrite(THEME_KEY, next);
        applyTheme(next);
      });

      let locked = false;
      const lockedCard = document.getElementById('m-locked-card');
      const adminBody = document.getElementById('m-admin-body');
      const lockLabel = document.getElementById('m-lock-label');
      function setLocked(s) {
        locked = s;
        lockedCard.hidden = !locked;
        adminBody.hidden = locked;
        lockLabel.textContent = locked ? 'Unlock' : 'Lock';
      }
      document.getElementById('m-lock-btn').addEventListener('click', () => setLocked(!locked));
      document.getElementById('m-unlock-btn').addEventListener('click', () => setLocked(false));

      document.querySelectorAll('.m-adm-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          const t = btn.getAttribute('data-m-tab');
          document.querySelectorAll('.m-adm-panel').forEach(p => { p.hidden = p.id !== 'm-tab-' + t; });
          document.querySelectorAll('.m-adm-tab').forEach(b => {
            b.className = b.getAttribute('data-m-tab') === t
              ? 'm-adm-tab shrink-0 px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary cursor-pointer'
              : 'm-adm-tab shrink-0 px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';
          });
        });
      });

      document.getElementById('m-adm-save').addEventListener('click', () => {
        const reg = document.getElementById('m-adm-reg').value;
        const launch = document.getElementById('m-adm-launch').value;
        safeWrite('fitstreak_admin_pricing_v1', { regPro: Number(reg), launchPro: Number(launch) });
        document.getElementById('m-adm-saved').textContent = 'Saved: Launch ₹' + launch + ' / Regular ₹' + reg;
      });
    })();
