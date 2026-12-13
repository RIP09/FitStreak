(function () {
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

      const GROUPS = {
        'Indian Traditional': [
          { name: 'Kabaddi', cat: 'Sports', desc: 'Traditional Indian contact & agility sport — builds sprint bursts, breath control, and teamwork.' },
          { name: 'Kho-Kho', cat: 'Sports', desc: 'High-speed tag and chasing sport popular across Indian schools and campuses.' },
          { name: 'Mallakhamb', cat: 'Sports', desc: 'Ancient Indian gymnastic discipline on a vertical wooden pole or rope.' },
          { name: 'Kalaripayattu', cat: 'Dance', desc: 'Kerala’s classical martial art combining flexibility, balance, and dynamic footwork.' },
          { name: 'Kushti (Pehlwani)', cat: 'Sports', desc: 'Traditional Indian grappling and full-body strength conditioning.' },
          { name: 'Gilli-Danda', cat: 'Sports', desc: 'Classic outdoor street & village sport improving hand-eye coordination.' },
          { name: 'Lagori (Seven Stones)', cat: 'Sports', desc: 'Energetic Indian team throwing and dodging game.' },
          { name: 'Silambam', cat: 'Dance', desc: 'Tamil traditional staff-fencing martial art for wrist speed and agility.' },
          { name: 'Gatka', cat: 'Dance', desc: 'Traditional Punjabi martial art emphasizing rhythm, reflexes, and stamina.' },
          { name: 'Vallam Kali (Boat Race)', cat: 'Sports', desc: 'Synchronized rowing endurance from Kerala’s backwaters.' },
          { name: 'Surya Namaskar', cat: 'Yoga', desc: '12-posture Indian sun salutation sequence for full-body mobility.' },
          { name: 'Bhangra Fitness', cat: 'Dance', desc: 'High-cardio Punjabi folk dance workout.' }
        ],
        'Global Sports': [
          { name: 'Cricket', cat: 'Sports', desc: 'All-format batting, bowling, and fielding cardio.' },
          { name: 'Football (Soccer)', cat: 'Sports', desc: '90-minute endurance, agility, and passing drills.' },
          { name: 'Badminton', cat: 'Sports', desc: 'Fast-twitch racket rallies for reflexes and footwork.' },
          { name: 'Basketball', cat: 'Sports', desc: 'Court sprints, vertical jumps, and full-body coordination.' },
          { name: 'Pickleball', cat: 'Sports', desc: 'Accessible paddle sport surging across campuses worldwide.' },
          { name: 'Padel', cat: 'Sports', desc: 'Fast-paced doubles racket sport played in an enclosed court.' },
          { name: 'Swimming', cat: 'Sports', desc: 'Low-impact full-body cardiovascular conditioning.' },
          { name: 'Table Tennis', cat: 'Sports', desc: 'Precision spin rallies and rapid reaction training.' },
          { name: 'Rock Climbing', cat: 'Sports', desc: 'Grip strength, problem-solving, and core endurance.' }
        ],
        'Mind-Body & Martial': [
          { name: 'Pranayama (Breathwork)', cat: 'Yoga', desc: 'Guided breathing exercises to calm exam stress and boost focus.' },
          { name: 'Ashtanga Yoga', cat: 'Yoga', desc: 'Structured, athletic flow linking breath and movement.' },
          { name: 'Tai Chi', cat: 'Yoga', desc: 'Slow, deliberate Chinese martial movement for balance.' },
          { name: 'Qigong', cat: 'Yoga', desc: 'Mindful posture and breath coordination.' },
          { name: 'Capoeira', cat: 'Dance', desc: 'Afro-Brazilian martial art blending acrobatics, dance, and music.' },
          { name: 'Muay Thai', cat: 'Dance', desc: 'High-intensity striking art building core and leg power.' },
          { name: 'Bharatanatyam Practice', cat: 'Dance', desc: 'Classical Indian dance building leg stamina and posture.' }
        ]
      };

      let activeGroup = 'Indian Traditional';
      let selectedItem = GROUPS['Indian Traditional'][0];
      let query = '';

      function render() {
        const tabsEl = document.getElementById('mcq-group-tabs');
        tabsEl.innerHTML = Object.keys(GROUPS).map(g => {
          const active = activeGroup === g;
          return `<button type="button" data-grp="${g}" class="px-gutter-md py-gutter-xs rounded-full font-label text-label-md cursor-pointer ${active ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary' : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'}">${g}</button>`;
        }).join('');
        tabsEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
          activeGroup = b.getAttribute('data-grp');
          selectedItem = GROUPS[activeGroup][0];
          render();
        }));

        const q = query.toLowerCase();
        const items = GROUPS[activeGroup].filter(i => !q || i.name.toLowerCase().includes(q));
        const grid = document.getElementById('mcq-options-grid');
        grid.innerHTML = items.map(item => {
          const checked = selectedItem && selectedItem.name === item.name;
          return `
            <button type="button" role="radio" aria-checked="${checked ? 'true' : 'false'}" data-name="${item.name}" class="mcq-card text-left p-gutter-md rounded-md border flex flex-col gap-gutter-xs cursor-pointer ${checked ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary' : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'}">
              <span class="font-title text-title-md">${item.name}</span>
              <span class="font-body text-body-sm opacity-80">${item.cat}</span>
            </button>
          `;
        }).join('');

        grid.querySelectorAll('.mcq-card').forEach(b => b.addEventListener('click', () => {
          const n = b.getAttribute('data-name');
          selectedItem = GROUPS[activeGroup].find(x => x.name === n);
          render();
        }));

        if (selectedItem) {
          document.getElementById('selected-title').textContent = selectedItem.name;
          document.getElementById('selected-desc').textContent = selectedItem.desc;
        }
      }

      document.getElementById('mcq-log-form').addEventListener('submit', e => {
        e.preventDefault();
        const mins = Number(document.getElementById('mcq-mins').value);
        if (!selectedItem || !Number.isInteger(mins) || mins <= 0) return;
        const entries = safeRead(STORAGE_ENTRIES_KEY, []);
        const d = new Date();
        const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        entries.unshift({ id: 'e_' + Date.now(), date: iso, activity: selectedItem.cat, detail: selectedItem.name, minutes: mins, energy: 4 });
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        const msg = document.getElementById('mcq-saved-msg');
        msg.textContent = 'Logged ' + mins + ' min of ' + selectedItem.name + '!';
        msg.hidden = false;
      });

      document.getElementById('mcq-search').addEventListener('input', e => { query = e.target.value; render(); });
      render();
    })();
