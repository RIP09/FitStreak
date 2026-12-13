(function () {
      const STORAGE_PRESETS_KEY = 'fitstreak_custom_presets_v1';
      const STORAGE_ENTRIES_KEY = 'fitstreak_entries_v1';
      const STORAGE_THEME_KEY = 'fitstreak_theme_v1';
      function safeRead(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
      function safeWrite(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

      if (safeRead(STORAGE_THEME_KEY, 'light') === 'dark') {
        document.documentElement.classList.add('dark');
        if (window.FS_THEME_ICON) window.FS_THEME_ICON(document.getElementById('theme-icon'), true);
      }
      document.getElementById('theme-toggle-btn').addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        if (window.FS_THEME_ICON) window.FS_THEME_ICON(document.getElementById('theme-icon'), isDark);
        safeWrite(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
      });

      let presets = safeRead(STORAGE_PRESETS_KEY, [
        { id: 'p1', name: 'Evening Cricket', cat: 'Sports', mins: 45 },
        { id: 'p2', name: 'BGMI Ranked Squad', cat: 'Esports', mins: 30 },
        { id: 'p3', name: 'Morning Surya Namaskar', cat: 'Yoga', mins: 20 },
        { id: 'p4', name: 'Campus Badminton', cat: 'Sports', mins: 40 }
      ]);

      function render() {
        document.getElementById('cp-count').textContent = presets.length + ' presets';
        const list = document.getElementById('cp-list');
        list.innerHTML = presets.map(p => `
          <div class="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${p.name}</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${p.cat} · ${p.mins} min default</p>
            </div>
            <div class="flex items-center gap-gutter-xs">
              <button type="button" data-run="${p.id}" class="cp-run-btn px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md cursor-pointer">+ Log</button>
              <button type="button" data-del="${p.id}" aria-label="Remove ${p.name}" class="cp-del-btn w-8 h-8 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center cursor-pointer">
                <span class="material-symbols-outlined text-body-lg" aria-hidden="true">delete</span>
              </button>
            </div>
          </div>
        `).join('');

        list.querySelectorAll('.cp-run-btn').forEach(b => b.addEventListener('click', () => {
          const p = presets.find(x => x.id === b.getAttribute('data-run'));
          if (!p) return;
          const entries = safeRead(STORAGE_ENTRIES_KEY, []);
          const d = new Date();
          const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
          entries.unshift({ id: 'e_' + Date.now(), date: iso, activity: p.cat, detail: p.name, minutes: p.mins, energy: 4 });
          safeWrite(STORAGE_ENTRIES_KEY, entries);
          const t = document.getElementById('cp-toast');
          t.textContent = 'Logged ' + p.mins + ' min of ' + p.name + ' to your history!';
          t.hidden = false;
        }));

        list.querySelectorAll('.cp-del-btn').forEach(b => b.addEventListener('click', () => {
          presets = presets.filter(x => x.id !== b.getAttribute('data-del'));
          safeWrite(STORAGE_PRESETS_KEY, presets);
          render();
        }));
      }

      document.getElementById('custom-preset-form').addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('cp-name').value.trim();
        const cat = document.getElementById('cp-cat').value;
        const mins = Number(document.getElementById('cp-mins').value);
        if (!name || !Number.isInteger(mins) || mins <= 0) return;
        presets.unshift({ id: 'p_' + Date.now(), name, cat, mins });
        safeWrite(STORAGE_PRESETS_KEY, presets);
        document.getElementById('cp-name').value = '';
        render();
      });

      render();
    })();
