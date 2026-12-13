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

      // Lock / Unlock Admin Console
      let locked = false;
      const lockedPanel = document.getElementById('admin-locked-panel');
      const workspace = document.getElementById('admin-workspace');
      const lockLabel = document.getElementById('lock-btn-label');
      const lockBadge = document.getElementById('admin-lock-badge');

      function setLocked(state) {
        locked = state;
        lockedPanel.hidden = !locked;
        workspace.hidden = locked;
        lockLabel.textContent = locked ? 'Unlock Console' : 'Lock Console';
        lockBadge.hidden = locked;
      }
      document.getElementById('toggle-lock-btn').addEventListener('click', () => setLocked(!locked));
      document.getElementById('unlock-btn').addEventListener('click', () => setLocked(false));

      // Admin Tabs
      document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-admin-tab');
          document.querySelectorAll('.admin-panel').forEach(p => { p.hidden = p.id !== 'tab-' + target; });
          document.querySelectorAll('.admin-tab-btn').forEach(b => {
            b.className = b.getAttribute('data-admin-tab') === target
              ? 'admin-tab-btn px-gutter-md py-gutter-xs rounded-full font-label text-label-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary cursor-pointer'
              : 'admin-tab-btn px-gutter-md py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';
          });
        });
      });

      // Save Pricing Config
      document.getElementById('adm-save-pricing-btn').addEventListener('click', () => {
        const cfg = {
          launchActive: document.getElementById('launch-active-toggle').checked,
          regPro: Number(document.getElementById('adm-reg-pro').value),
          launchPro: Number(document.getElementById('adm-launch-pro').value),
          regClub: Number(document.getElementById('adm-reg-club').value),
          launchClub: Number(document.getElementById('adm-launch-club').value)
        };
        safeWrite('fitstreak_admin_pricing_v1', cfg);
        document.getElementById('adm-pricing-saved').textContent = 'Saved: Launch ' + (cfg.launchActive ? 'Active' : 'Paused') + ' (Pro ₹' + cfg.launchPro + ' / Reg ₹' + cfg.regPro + ').';
      });
    })();
