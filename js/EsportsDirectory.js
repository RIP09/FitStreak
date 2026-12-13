(function () {
      const STORAGE_ENTRIES_KEY = 'fitstreak_entries_v1';
      const STORAGE_FAVS_KEY = 'fitstreak_fav_esports_v1';
      const STORAGE_THEME_KEY = 'fitstreak_theme_v1';

      function safeRead(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
      function safeWrite(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

      // Theme init
      const savedTheme = safeRead(STORAGE_THEME_KEY, 'light');
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        if (window.FS_THEME_ICON) window.FS_THEME_ICON(document.getElementById('theme-icon'), true);
      }
      document.getElementById('theme-toggle-btn').addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        if (window.FS_THEME_ICON) window.FS_THEME_ICON(document.getElementById('theme-icon'), isDark);
        safeWrite(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
      });

      const TITLES = [
        { name: 'BGMI (Battlegrounds Mobile India)', platform: 'Mobile', region: 'India', genre: 'Battle Royale' },
        { name: 'Free Fire MAX', platform: 'Mobile', region: 'India & Global', genre: 'Battle Royale' },
        { name: 'Valorant', platform: 'PC', region: 'Global', genre: 'Tactical FPS' },
        { name: 'Counter-Strike 2 (CS2)', platform: 'PC', region: 'Global', genre: 'Tactical FPS' },
        { name: 'Call of Duty: Mobile', platform: 'Mobile', region: 'India & Global', genre: 'FPS' },
        { name: 'EA Sports FC / FIFA', platform: 'Console / PC', region: 'Global', genre: 'Sports Sim' },
        { name: 'League of Legends', platform: 'PC', region: 'Global', genre: 'MOBA' },
        { name: 'Dota 2', platform: 'PC', region: 'Global', genre: 'MOBA' },
        { name: 'Pokemon UNITE', platform: 'Mobile / Switch', region: 'India & Global', genre: 'MOBA' },
        { name: 'Chess.com / Lichess', platform: 'Cross-Platform', region: 'India & Global', genre: 'Strategy' },
        { name: 'Rocket League', platform: 'Console / PC', region: 'Global', genre: 'Vehicular Sport' },
        { name: 'Tekken 8', platform: 'Console / PC', region: 'Global', genre: 'Fighting' },
        { name: 'Mobile Legends: Bang Bang', platform: 'Mobile', region: 'Global', genre: 'MOBA' },
        { name: 'Apex Legends', platform: 'PC / Console', region: 'Global', genre: 'Battle Royale' },
        { name: 'Fortnite', platform: 'Cross-Platform', region: 'Global', genre: 'Battle Royale' },
        { name: 'Street Fighter 6', platform: 'Console / PC', region: 'Global', genre: 'Fighting' },
        { name: 'Gran Turismo / F1 Esports', platform: 'Console / PC', region: 'Global', genre: 'Sim Racing' },
        { name: 'Clash Royale', platform: 'Mobile', region: 'India & Global', genre: 'Strategy' }
      ];

      let favs = safeRead(STORAGE_FAVS_KEY, ['BGMI (Battlegrounds Mobile India)', 'Valorant']);
      let platformFilter = 'All';
      let query = '';

      function renderChips() {
        const plats = ['All', 'Mobile', 'PC', 'Console / PC', 'Cross-Platform'];
        const el = document.getElementById('platform-chips');
        el.innerHTML = plats.map(p => {
          const active = platformFilter === p;
          return `<button type="button" data-plat="${p}" class="px-gutter-md py-gutter-xs rounded-full font-label text-label-md cursor-pointer ${active ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary' : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'}">${p}</button>`;
        }).join('');
        el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { platformFilter = b.getAttribute('data-plat'); render(); }));
      }

      function render() {
        renderChips();
        document.getElementById('fav-count-pill').textContent = favs.length + ' pinned';
        const q = query.toLowerCase();
        const list = TITLES.filter(t => {
          if (platformFilter !== 'All' && !t.platform.includes(platformFilter)) return false;
          if (q && !t.name.toLowerCase().includes(q) && !t.genre.toLowerCase().includes(q)) return false;
          return true;
        });

        const grid = document.getElementById('esports-grid');
        grid.innerHTML = list.map(t => {
          const pinned = favs.includes(t.name);
          return `
            <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-low/80 backdrop-blur-md border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
              <div class="flex flex-col gap-gutter-xs">
                <div class="flex items-center justify-between gap-gutter-sm">
                  <span class="font-label text-label-md text-light-primary dark:text-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container px-gutter-sm py-0.5 rounded-full">${t.platform}</span>
                  <span class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${t.region}</span>
                </div>
                <h3 class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate" data-design-text-token="title-lg">${t.name}</h3>
                <p class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${t.genre} · Competitive focus</p>
              </div>
              <footer class="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button type="button" data-pin="${t.name}" class="pin-btn px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md cursor-pointer ${pinned ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container' : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'}">
                  ${pinned ? 'Pinned' : 'Pin title'}
                </button>
                <button type="button" data-log="${t.name}" class="log-esports-btn px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer">
                  + Log 30m
                </button>
              </footer>
            </article>
          `;
        }).join('');

        grid.querySelectorAll('.pin-btn').forEach(b => b.addEventListener('click', () => {
          const name = b.getAttribute('data-pin');
          favs = favs.includes(name) ? favs.filter(x => x !== name) : [...favs, name];
          safeWrite(STORAGE_FAVS_KEY, favs);
          render();
        }));

        grid.querySelectorAll('.log-esports-btn').forEach(b => b.addEventListener('click', () => {
          const name = b.getAttribute('data-log');
          const entries = safeRead(STORAGE_ENTRIES_KEY, []);
          const d = new Date();
          const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
          entries.unshift({ id: 'e_' + Date.now(), date: iso, activity: 'Esports', detail: name, minutes: 30, energy: 4 });
          safeWrite(STORAGE_ENTRIES_KEY, entries);
          const toast = document.getElementById('esports-toast');
          toast.textContent = 'Logged 30 min of Esports · ' + name + ' to your FitStreak history!';
          toast.hidden = false;
        }));
      }

      // 20-20-20 Eye-Rest & Posture-Stretch Timer
      let eyeSec = 1200; // 20:00 focus cycle
      let isBreakCycle = false;
      let eyeInterval = null;
      const eyeDisplay = document.getElementById('eye-timer-display');
      const eyeStartBtn = document.getElementById('eye-timer-start');
      const breakPill = document.getElementById('break-mode-pill');
      const breakHint = document.getElementById('break-hint-text');

      function updateEyeUI() {
        const m = String(Math.floor(eyeSec / 60)).padStart(2, '0');
        const s = String(eyeSec % 60).padStart(2, '0');
        eyeDisplay.textContent = m + ':' + s;
        breakPill.textContent = isBreakCycle ? '20s Eye Rest Active' : 'Focus cycle';
        breakHint.textContent = isBreakCycle
          ? 'Look 20 feet away, blink slowly, and roll your shoulders back!'
          : 'Every 20 min of gaming or coding, look 20 ft away for 20 sec & roll your shoulders.';
      }
      eyeStartBtn.addEventListener('click', () => {
        if (eyeInterval) {
          clearInterval(eyeInterval); eyeInterval = null;
          eyeStartBtn.textContent = 'Resume';
        } else {
          eyeInterval = setInterval(() => {
            eyeSec--;
            if (eyeSec <= 0) {
              isBreakCycle = !isBreakCycle;
              eyeSec = isBreakCycle ? 20 : 1200;
            }
            updateEyeUI();
          }, 1000);
          eyeStartBtn.textContent = 'Pause';
        }
      });
      document.getElementById('eye-timer-break-now').addEventListener('click', () => {
        isBreakCycle = true;
        eyeSec = 20;
        updateEyeUI();
        if (!eyeInterval) eyeStartBtn.click();
      });
      document.getElementById('eye-timer-reset').addEventListener('click', () => {
        if (eyeInterval) { clearInterval(eyeInterval); eyeInterval = null; }
        isBreakCycle = false;
        eyeSec = 1200;
        eyeStartBtn.textContent = 'Start';
        updateEyeUI();
      });
      document.getElementById('eye-log-stretch-btn').addEventListener('click', () => {
        const entries = safeRead(STORAGE_ENTRIES_KEY, []);
        const d = new Date();
        const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        entries.unshift({ id: 'e_' + Date.now(), date: iso, activity: 'Yoga', detail: 'Stretching & Mobility', minutes: 5, energy: 5 });
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        const toast = document.getElementById('esports-toast');
        toast.textContent = 'Logged 5 min Posture & Mobility Stretch to your FitStreak history!';
        toast.hidden = false;
      });

      document.getElementById('esports-search').addEventListener('input', e => { query = e.target.value; render(); });
      render();
    })();
