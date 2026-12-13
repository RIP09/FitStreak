(function () {
      const STORAGE_ENTRIES_KEY = 'fitstreak_entries_v1';
      const STORAGE_GOAL_KEY = 'fitstreak_goal_v1';

      function toISODate(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
      function addDays(base, offset) {
        const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
        d.setDate(d.getDate() + offset);
        return d;
      }

      const today = new Date();
      const todayISO = toISODate(today);

      const DEFAULT_ENTRIES = [
        { id: 'e1', date: toISODate(addDays(today, -3)), activity: 'Cycling', detail: 'Road Cycling', minutes: 45, energy: 5 },
        { id: 'e2', date: toISODate(addDays(today, -3)), activity: 'Esports', detail: 'BGMI', minutes: 30, energy: 4 },
        { id: 'e3', date: toISODate(addDays(today, -4)), activity: 'Sports', detail: 'Cricket', minutes: 45, energy: 4 },
        { id: 'e4', date: toISODate(addDays(today, -5)), activity: 'Walking', detail: 'Evening Walk', minutes: 35, energy: 4 },
        { id: 'e5', date: toISODate(addDays(today, -5)), activity: 'Yoga', detail: 'Hatha Yoga', minutes: 30, energy: 3 },
        { id: 'e6', date: toISODate(addDays(today, -6)), activity: 'Running', detail: '5K Run', minutes: 25, energy: 5 }
      ];

      const ACTIVITY_CATALOG = {
        Walking: [
          'Brisk Walk', 'Morning Walk', 'Evening Walk', 'Nature Trail Walk', 'Nordic Walking',
          'Power Walking', 'Treadmill Walk', 'Campus Stairs Walk', 'Hill / Trekking Walk', 'Dog Walk'
        ],
        Cycling: [
          'Road Cycling', 'Mountain Biking (MTB)', 'Stationary / Spin Bike', 'Campus Commute Ride',
          'Track Cycling', 'BMX', 'Rollerblading / Inline Skating', 'Skateboarding'
        ],
        Sports: [
          'Cricket', 'Kabaddi', 'Kho-Kho', 'Gilli-Danda', 'Mallakhamb', 'Kushti (Pehlwani)',
          'Lagori (Seven Stones)', 'Langdi', 'Atya-Patya', 'Vallam Kali (Boat Race)', 'Thang-Ta',
          'Silambam', 'Gatka', 'Yubi Lakpi', 'Sqay', 'Roll Ball', 'Sepak Takraw',
          'Badminton', 'Football (Soccer)', 'Field Hockey', 'Ice Hockey', 'Basketball', 'Volleyball',
          'Beach Volleyball', 'Handball', 'Tennis', 'Table Tennis', 'Squash', 'Padel', 'Pickleball',
          'Rugby Union / League', 'American Football', 'Baseball', 'Softball', 'Futsal', 'Water Polo',
          'Lacrosse', 'Netball', 'Polo', 'Ultimate Frisbee', 'Dodgeball', 'Floorball',
          'Swimming', 'Diving', 'Surfing', 'Kayaking', 'Canoeing', 'Rowing', 'Sailing', 'Paddleboarding',
          'Athletics / Track & Field', 'Gymnastics', 'Ice Skating', 'Skiing', 'Snowboarding',
          'Rock Climbing', 'Bouldering', 'Mountaineering', 'Archery', 'Shooting', 'Fencing',
          'Golf', 'Bowling', 'Billiards / Snooker', 'Equestrian / Horse Riding'
        ],
        Esports: [
          'BGMI (Battlegrounds Mobile India)', 'Free Fire MAX', 'Valorant', 'Counter-Strike 2 (CS2)',
          'Call of Duty: Mobile', 'Call of Duty: Warzone', 'EA Sports FC / FIFA', 'NBA 2K',
          'League of Legends', 'Dota 2', 'Mobile Legends: Bang Bang', 'Honor of Kings',
          'Pokemon UNITE', 'Apex Legends', 'Fortnite', 'PUBG: Battlegrounds', 'Overwatch 2',
          'Rainbow Six Siege', 'Rocket League', 'Chess.com / Lichess', 'Tekken 8',
          'Street Fighter 6', 'Mortal Kombat 1', 'Super Smash Bros. Ultimate', 'Gran Turismo / F1 Esports',
          'StarCraft II', 'Hearthstone', 'Clash Royale', 'Brawl Stars'
        ],
        Running: [
          'Jogging', '5K Run', '10K Run', 'Half Marathon Training', 'Sprint Intervals',
          'Track Running', 'Trail Running', 'Cross-Country Run', 'Stair Climbing', 'Skipping / Jump Rope'
        ],
        Yoga: [
          'Surya Namaskar', 'Hatha Yoga', 'Vinyasa Flow', 'Ashtanga Yoga', 'Iyengar Yoga',
          'Kundalini Yoga', 'Power Yoga', 'Yin Yoga', 'Pranayama (Breathwork)', 'Dhyana / Meditation Walk',
          'Tai Chi', 'Qigong', 'Pilates', 'Barre', 'Stretching & Mobility'
        ],
        Fitness: [
          'Bodyweight Workout', 'Calisthenics', 'Strength / Weight Training', 'CrossFit / Functional Fitness',
          'Kettlebell Training', 'HIIT Session', 'Circuit Training', 'Core & Abs', 'Plyometrics', 'Resistance Bands'
        ],
        Dance: [
          'Kalaripayattu', 'Karate', 'Taekwondo', 'Judo', 'Kung Fu / Wushu', 'Muay Thai',
          'Kickboxing', 'Boxing', 'Brazilian Jiu-Jitsu (BJJ)', 'Aikido', 'Capoeira', 'Pencak Silat',
          'Bhangra Fitness', 'Garba / Dandiya Raas', 'Bharatanatyam Practice', 'Kathak Practice',
          'Bollywood Fitness', 'Zumba', 'Hip-Hop Dance', 'Breakdancing (Breaking)', 'Salsa / Bachata',
          'Contemporary Dance', 'Aerobics', 'Step Aerobics'
        ]
      };

      function safeRead(key, fallback) {
        try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
      }
      function safeWrite(key, val) {
        try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
      }

      /* The log starts empty on purpose: nothing is pre-filled, so a first-time
         student (or an organiser) sees their own numbers from the first entry.
         The sample week is opt-in through "Load demo data" and is flagged, so the
         dashboard can always show whether it is looking at demo or real data. */
      const DEMO_FLAG_KEY = 'fitstreak_demo_v1';
      let entries = safeRead(STORAGE_ENTRIES_KEY, []);
      if (!Array.isArray(entries)) entries = [];
      let demoMode = Boolean(safeRead(DEMO_FLAG_KEY, false));
      if (demoMode && entries.length === 0) { demoMode = false; safeWrite(DEMO_FLAG_KEY, false); }
      let weeklyGoal = Number(safeRead(STORAGE_GOAL_KEY, 300)) || 300;
      let examMode = Boolean(safeRead('fitstreak_exam_mode_v1', false));
      let joinedChallenges = safeRead('fitstreak_challenges_v1', []);
      if (!Array.isArray(joinedChallenges)) joinedChallenges = [];
      function getEffectiveGoal() {
        return examMode ? Math.max(60, Math.round(weeklyGoal * 0.5)) : weeklyGoal;
      }
      let activeCategory = 'All';
      let searchQuery = '';
      let fromDateFilter = '';
      let toDateFilter = '';
      let selectedEnergy = 4;
      let pendingBackupOpen = false;

      function loadDemoData() {
        entries = DEFAULT_ENTRIES.map(function (e) { return Object.assign({}, e); });
        demoMode = true;
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        safeWrite(DEMO_FLAG_KEY, true);
      }
      function clearAllData() {
        entries = [];
        demoMode = false;
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        safeWrite(DEMO_FLAG_KEY, false);
      }
      window.FitStreak = {
        loadDemoData: function () { loadDemoData(); renderAll(); },
        clearAllData: function () { clearAllData(); renderAll(); },
        isDemo: function () { return demoMode; }
      };
      let pendingChallengeInvite = null;
      let pendingLogCategory = null;
      /* The homepage and the shared menu hand work over through the URL, so demo,
         reset and backup work from any screen. */
      (function applyUrlAction() {
        try {
          const params = new URLSearchParams(window.location.search);
          if (params.get('demo') === '1') loadDemoData();
          else if (params.get('reset') === '1') clearAllData();
          if (params.get('backup') === '1') pendingBackupOpen = true;
          /* A shared challenge card carries ?challenge=<id>, so opening it joins that group goal. */
          const invite = params.get('challenge');
          if (invite) pendingChallengeInvite = invite;
          /* The multi-sports page hands a category over as ?log=Walking. */
          const logCat = params.get('log');
          if (logCat) pendingLogCategory = logCat;
          if (params.has('demo') || params.has('reset') || params.has('backup') || params.has('challenge') || params.has('log')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        } catch (e) {}
      })();

      const ACTIVITY_ICONS = {
        Walking: 'directions_walk', Cycling: 'directions_bike', Sports: 'sports_basketball', Esports: 'sports_esports',
        Running: 'directions_run', Yoga: 'self_improvement', Fitness: 'fitness_center', Dance: 'sports_martial_arts'
      };
      const CATEGORIES = ['All', 'Walking', 'Cycling', 'Sports', 'Esports', 'Running', 'Yoga', 'Fitness', 'Dance'];

      function formatDisplayDate(iso) {
        if (iso === todayISO) return 'Today';
        if (iso === toISODate(addDays(today, -1))) return 'Yesterday';
        const parts = iso.split('-');
        if (parts.length !== 3) return iso;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }

      function getSevenDayWindowDates() {
        const list = [];
        for (let i = 6; i >= 0; i--) list.push(toISODate(addDays(today, -i)));
        return list;
      }

            // Contest copy: esports sessions are tracked but are not physical activity,
      // so they never count towards active minutes, active days, the goal or the alerts.
      const NON_PHYSICAL_CATEGORIES = ['Esports'];
      function isPhysical(entry) { return NON_PHYSICAL_CATEGORIES.indexOf(entry.activity) === -1; }

function computeStats() {
        const physEntries = entries.filter(isPhysical);
        const windowDates = getSevenDayWindowDates();
        const windowSet = new Set(windowDates);
        const weekEntries = physEntries.filter(e => windowSet.has(e.date));
        const totalMinutes = weekEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const allTimeMinutes = physEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const activeDaysSet = new Set(weekEntries.map(e => e.date));
        const activeDays = activeDaysSet.size;
        const avgEnergyNum = weekEntries.length
          ? weekEntries.reduce((s, e) => s + Number(e.energy || 0), 0) / weekEntries.length
          : 0;
        const avgEnergy = weekEntries.length ? avgEnergyNum.toFixed(1) : '—';

        const sortedDesc = physEntries.slice().sort((a, b) => b.date.localeCompare(a.date));
        let daysSinceLast = null;
        if (sortedDesc.length > 0) {
          const p = sortedDesc[0].date.split('-');
          const lastD = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
          const todayM = new Date(today.getFullYear(), today.getMonth(), today.getDate());
          daysSinceLast = Math.floor((todayM - lastD) / 86400000);
        }

        const allDatesSet = new Set(physEntries.map(e => e.date));
        let streak = 0;
        let offset = allDatesSet.has(todayISO) ? 0 : (allDatesSet.has(toISODate(addDays(today, -1))) ? -1 : null);
        if (offset !== null) {
          while (allDatesSet.has(toISODate(addDays(today, offset)))) { streak++; offset--; }
        }

        const prevWindowSet = new Set();
        for (let i = 13; i >= 7; i--) prevWindowSet.add(toISODate(addDays(today, -i)));
        const prevWeekMinutes = physEntries
          .filter(e => prevWindowSet.has(e.date))
          .reduce((s, e) => s + Number(e.minutes || 0), 0);

        const dayTotals = {};
        physEntries.forEach(e => {
          dayTotals[e.date] = (dayTotals[e.date] || 0) + Number(e.minutes || 0);
        });
        let bestDayMinutes = 0;
        let bestDayDate = '';
        Object.entries(dayTotals).forEach(([d, m]) => {
          if (m > bestDayMinutes) { bestDayMinutes = m; bestDayDate = d; }
        });

        const byActivity = {};
        weekEntries.forEach(e => { byActivity[e.activity] = (byActivity[e.activity] || 0) + Number(e.minutes || 0); });

        const trackedWeekEntries = entries.filter(e => !isPhysical(e) && windowSet.has(e.date));
        const trackedMinutes = trackedWeekEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const byTracked = {};
        trackedWeekEntries.forEach(e => { byTracked[e.activity] = (byTracked[e.activity] || 0) + Number(e.minutes || 0); });

        return { windowDates, activeDaysSet, weekEntries, totalMinutes, prevWeekMinutes, bestDayMinutes, bestDayDate, allTimeMinutes, activeDays, avgEnergy, avgEnergyNum, daysSinceLast, streak, byActivity, trackedWeekEntries, trackedMinutes, byTracked };
      }

      function tr(text) {
        return (window.FS_UX && window.FS_UX.t) ? window.FS_UX.t(text) : text;
      }

      function renderSmartAlerts(stats) {
        const container = document.getElementById('smart-alerts-container');
        const alerts = [];
        if (stats.daysSinceLast === null || stats.daysSinceLast >= 3) {
          alerts.push({
            variant: 'warning', icon: 'directions_run',
            text: stats.daysSinceLast === null ? 'No activity logged yet. Log your first session today!' : 'No activity logged for ' + stats.daysSinceLast + ' days. Time to move!',
            actionLabel: 'Log now'
          });
        } else {
          alerts.push({
            variant: 'info', icon: stats.daysSinceLast === 0 ? 'check_circle' : 'schedule',
            text: stats.daysSinceLast === 0 ? 'Great job moving today! Your activity log is up to date.' : 'Last logged ' + stats.daysSinceLast + ' day(s) ago. Keep your rhythm going!',
            actionLabel: stats.daysSinceLast === 0 ? null : 'Log today'
          });
        }
        const effectiveGoal = getEffectiveGoal();
        const rem = effectiveGoal - stats.totalMinutes;
        alerts.push({
          variant: 'info', icon: rem > 0 ? 'flag' : 'trophy',
          text: rem > 0 ? "You're " + rem + " minutes short of this week's" + (examMode ? ' softened exam-week' : '') + ' goal.' : 'Weekly goal reached! Keep building momentum.',
          actionLabel: null
        });

        container.innerHTML = alerts.map(a => `
          <div role="alert" data-component-id="alert-${a.variant}" data-component-type="alert" data-component-variant="${a.variant}" class="flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded-md ${a.variant === 'warning' ? 'bg-light-tertiary-container text-light-on-tertiary-container' : 'bg-light-secondary-container/90 backdrop-blur-md text-light-on-secondary-container border border-light-outline-variant'}">
            <div class="flex items-center gap-gutter-sm">
              <span class="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">${a.icon}</span>
              <span class="font-body text-body-md" data-design-text-token="body-md">${tr(a.text)}</span>
            </div>
            ${a.actionLabel ? `<button type="button" class="alert-log-trigger px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-md shrink-0 cursor-pointer"><span data-design-text-token="label-md">${a.actionLabel}</span></button>` : ''}
          </div>
        `).join('');

        container.querySelectorAll('.alert-log-trigger').forEach(btn => btn.addEventListener('click', () => openModal(null)));
      }

      function renderKPIs(stats) {
        const effectiveGoal = getEffectiveGoal();
        const examBtn = document.getElementById('exam-mode-toggle-btn');
        const examLabel = document.getElementById('exam-mode-label');
        const periodBadge = document.getElementById('goal-period-badge');
        if (examBtn) {
          examBtn.setAttribute('aria-pressed', examMode ? 'true' : 'false');
          examBtn.className = examMode
            ? 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-tertiary-container text-light-on-tertiary-container border border-light-tertiary font-label text-label-md cursor-pointer'
            : 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer';
        }
        if (examLabel) examLabel.textContent = examMode ? 'Exam Mode ON' : 'Exam-Week Mode';
        if (periodBadge) periodBadge.textContent = examMode ? 'Exam-Week Mode (Streak Protected)' : 'Rolling 7-day week';

        const pct = Math.min(100, Math.round((stats.totalMinutes / effectiveGoal) * 100));
        const circumference = 251.2;
        const offset = circumference - (pct / 100) * circumference;
        document.getElementById('goal-ring-circle').style.strokeDashoffset = String(offset);
        document.getElementById('goal-fraction-text').textContent = stats.totalMinutes + ' / ' + effectiveGoal + ' min';
        document.getElementById('goal-percent-text').textContent = pct + '%';
        document.getElementById('goal-progress-bar').style.width = pct + '%';
        document.getElementById('goal-progress-bar-wrap').setAttribute('aria-valuenow', String(pct));

        const remaining = effectiveGoal - stats.totalMinutes;
        document.getElementById('goal-subtext').textContent = remaining > 0
          ? remaining + ' minutes left to reach your ' + effectiveGoal + '-minute' + (examMode ? ' softened' : '') + ' weekly target.'
          : 'Weekly target achieved! Keep building your streak.';

        document.getElementById('kpi-total-minutes').textContent = stats.totalMinutes + ' min';
        document.getElementById('kpi-session-count').textContent = 'Across ' + stats.weekEntries.length + ' session' + (stats.weekEntries.length === 1 ? '' : 's') + ' in 7 days';
        document.getElementById('kpi-avg-energy').textContent = stats.avgEnergy === '—' ? '—' : stats.avgEnergy + ' / 5';
        document.getElementById('kpi-active-days').textContent = stats.activeDays + ' / 7';
        document.getElementById('streak-text').textContent = stats.streak + '-day streak';

        const dotsEl = document.getElementById('seven-day-dots');
        dotsEl.innerHTML = stats.windowDates.map(iso => {
          const active = stats.activeDaysSet.has(iso);
          const p = iso.split('-');
          const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
          const dayShort = d.toLocaleDateString('en-US', { weekday: 'narrow' });
          const minutes = stats.weekEntries.filter(e => e.date === iso).reduce((s, e) => s + Number(e.minutes || 0), 0);
          const label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }) + ': ' + minutes + ' active minutes';
          return `
            <button type="button" data-day="${iso}" aria-label="${label}" title="${label}" class="day-pick-btn flex flex-col items-center gap-gutter-xs rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
              <span class="w-6 h-6 rounded-full flex items-center justify-center ${active ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-high text-light-on-surface-variant'}">
                <span class="material-symbols-outlined text-body-sm" aria-hidden="true">${active ? 'check' : 'remove'}</span>
              </span>
              <span class="font-label text-label-sm text-light-on-surface-variant">${dayShort}</span>
            </button>
          `;
        }).join('');

        dotsEl.querySelectorAll('.day-pick-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const day = btn.getAttribute('data-day');
            fromDateFilter = day;
            toDateFilter = day;
            document.getElementById('filter-from-date').value = day;
            document.getElementById('filter-to-date').value = day;
            activeCategory = 'All';
            searchQuery = '';
            document.getElementById('search-input').value = '';
            switchTab('history');
            renderAll();
            const card = document.getElementById('history-list');
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
        });
      }

      function renderCoachAndMilestones(stats) {
        const remaining = Math.max(0, getEffectiveGoal() - stats.totalMinutes);
        const topAct = Object.entries(stats.byActivity).sort((a, b) => b[1] - a[1])[0];
        let advice = '';
        if (remaining > 0 && (stats.daysSinceLast === null || stats.daysSinceLast >= 3)) {
          advice = stats.daysSinceLast === null
            ? 'Your log is empty. One 20-minute walk today starts the week, the streak and the ring at the same time.'
            : 'You have ' + remaining + ' active minutes left this week and have been away for ' + stats.daysSinceLast + ' days. A brisk 20-minute walk after tuition today will restart your streak and cut your gap.';
        } else if (remaining > 0) {
          advice = 'You are ' + remaining + ' minutes away from your ' + weeklyGoal + '-min target. ' + (topAct ? topAct[0] + ' is your top activity (' + topAct[1] + ' min) — ' : '') + 'two short 25-min sessions will lock in your weekly goal.';
        } else {
          advice = 'Weekly goal complete! Your average post-workout energy is ' + stats.avgEnergy + '/5. Try a 15-min Yoga recovery session to keep your streak effortless.';
        }
        document.getElementById('coach-advice-text').textContent = advice;

        const quickActions = [
          { label: '+ Quick 20m Walk', act: 'Walking', mins: 20 },
          { label: '+ Quick 30m Cycling', act: 'Cycling', mins: 30 },
          { label: '+ Quick 15m Yoga', act: 'Yoga', mins: 15 }
        ];
        const qaEl = document.getElementById('coach-quick-actions');
        qaEl.innerHTML = quickActions.map(q => `
          <button type="button" data-qa-act="${q.act}" data-qa-mins="${q.mins}" class="qa-btn px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-secondary-container cursor-pointer transition-colors duration-state-change">
            <span data-design-text-token="label-md">${q.label}</span>
          </button>
        `).join('');
        qaEl.querySelectorAll('.qa-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            entries.unshift({
              id: 'e_' + Date.now(),
              date: todayISO,
              activity: btn.getAttribute('data-qa-act'),
              minutes: Number(btn.getAttribute('data-qa-mins')),
              energy: 4
            });
            safeWrite(STORAGE_ENTRIES_KEY, entries);
            renderAll();
          });
        });

        // Streak Badges
        const badges = [
          { title: '3-Day Spark', req: 3, icon: 'bolt', unlocked: stats.streak >= 3 },
          { title: '7-Day Flame', req: 7, icon: 'local_fire_department', unlocked: stats.streak >= 7 },
          { title: '14-Day Pro', req: 14, icon: 'military_tech', unlocked: stats.streak >= 14 }
        ];
        document.getElementById('streak-badges-grid').innerHTML = badges.map(b => `
          <div class="p-gutter-md rounded-md border flex flex-col items-center text-center gap-gutter-xs ${b.unlocked ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container' : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-headline-md" aria-hidden="true">${b.icon}</span>
            <p class="font-label text-label-md">${b.title}</p>
            <span class="font-body text-body-sm">${b.unlocked ? 'Unlocked' : stats.streak + '/' + b.req + ' days'}</span>
          </div>
        `).join('');

        // Milestones
        const milestones = [
          { title: 'First 100 Active Minutes', curr: stats.allTimeMinutes, target: 100 },
          { title: 'Weekly Target Club (' + weeklyGoal + 'm)', curr: stats.totalMinutes, target: weeklyGoal },
          { title: '5 Active Days in a Week', curr: stats.activeDays, target: 5 }
        ];
        document.getElementById('milestones-list').innerHTML = milestones.map(m => {
          const pct = Math.min(100, Math.round((m.curr / m.target) * 100));
          const done = m.curr >= m.target;
          return `
            <div class="p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
              <div class="flex items-center justify-between">
                <span class="font-label text-label-md text-light-on-surface">${m.title}</span>
                <span class="font-mono text-mono-md ${done ? 'text-light-primary' : 'text-light-on-surface-variant'} tabular-nums">${Math.min(m.curr, m.target)}/${m.target}</span>
              </div>
              <div class="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                <div class="h-full rounded-full bg-light-primary" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('');
      }

      function renderChart(stats) {
        const chartEl = document.getElementById('activity-chart');
        const items = Object.entries(stats.byActivity).sort((a, b) => b[1] - a[1]);
        if (items.length === 0) {
          chartEl.innerHTML = `<div class="p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant text-center"><p class="font-body text-body-md text-light-on-surface-variant">No activities logged in the last 7 days yet.</p></div>`;
          return;
        }
        const maxVal = Math.max(...items.map(i => i[1]), 1);
        chartEl.innerHTML = items.map(([name, mins]) => {
          const widthPct = Math.max(8, Math.round((mins / maxVal) * 100));
          const sharePct = Math.round((mins / stats.totalMinutes) * 100);
          return `
            <div class="flex flex-col gap-gutter-xs">
              <div class="flex items-center justify-between gap-gutter-sm">
                <div class="flex items-center gap-gutter-xs">
                  <span class="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">${ACTIVITY_ICONS[name] || 'fitness_center'}</span>
                  <span class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">${name}</span>
                </div>
                <span class="font-mono text-mono-md text-light-on-surface tabular-nums" data-design-text-token="mono-md">${mins} min (${sharePct}%)</span>
              </div>
              <div class="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                <div class="h-full rounded-full bg-light-primary transition-all duration-surface-enter" style="width: ${widthPct}%;"></div>
              </div>
            </div>
          `;
        }).join('');

        const trackedItems = Object.entries(stats.byTracked || {}).sort((a, b) => b[1] - a[1]);
        if (trackedItems.length) {
          chartEl.innerHTML += `
            <div class="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <span class="font-label text-label-md text-light-on-surface-variant">Tracked, not counted as physical activity</span>
              <span class="font-mono text-mono-md text-light-on-surface-variant tabular-nums">${stats.trackedMinutes} min</span>
            </div>
          ` + trackedItems.map(([name, mins]) => `
            <div class="flex flex-col gap-gutter-xs opacity-70">
              <div class="flex items-center justify-between gap-gutter-sm">
                <div class="flex items-center gap-gutter-xs">
                  <span class="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">${ACTIVITY_ICONS[name] || 'fitness_center'}</span>
                  <span class="font-label text-label-lg text-light-on-surface">${name}</span>
                </div>
                <span class="font-mono text-mono-md text-light-on-surface-variant tabular-nums">${mins} min</span>
              </div>
              <div class="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                <div class="h-full rounded-full bg-light-surface-container-highest" style="width: ${Math.max(8, Math.round((mins / Math.max(...trackedItems.map(i => i[1]), 1)) * 100))}%;"></div>
              </div>
            </div>
          `).join('');
        }
      }

      function renderCategoryChips() {
        const chipsEl = document.getElementById('category-chips');
        chipsEl.innerHTML = CATEGORIES.map(cat => {
          const selected = activeCategory === cat;
          return `
            <button type="button" data-category="${cat}" aria-pressed="${selected ? 'true' : 'false'}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer ${selected ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'}">
              <span data-design-text-token="label-md">${cat}</span>
            </button>
          `;
        }).join('');
        chipsEl.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => { activeCategory = btn.getAttribute('data-category'); renderAll(); }));
      }

      function buildRowHTML(item) {
        const icon = ACTIVITY_ICONS[item.activity] || 'fitness_center';
        const titleText = item.detail ? item.activity + ' · ' + item.detail : item.activity;
        return `
          <div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low/90 border border-light-outline-variant">
            <div class="flex items-center gap-gutter-md min-w-0">
              <div class="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-title-lg" aria-hidden="true">${icon}</span>
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-gutter-sm">
                  <h3 class="font-title text-title-md text-light-on-surface" data-design-text-token="title-md">${titleText}</h3>
                  <span class="font-label text-label-md text-light-on-surface-variant bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-0.5 rounded-full" data-design-text-token="label-md">Energy ${item.energy}/5</span>
                  ${isPhysical(item) ? '' : '<span class="font-label text-label-md text-light-tertiary bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-0.5 rounded-full">Tracked · not counted</span>'}
                </div>
                <p class="font-body text-body-sm text-light-on-surface-variant" data-design-text-token="body-sm">${formatDisplayDate(item.date)} (${item.date})</p>
              </div>
            </div>
            <div class="flex items-center gap-gutter-sm shrink-0 ml-auto">
              <span class="font-mono text-mono-md text-light-primary tabular-nums mr-gutter-xs" data-design-text-token="mono-md">${item.minutes} min</span>
              <button type="button" data-edit-id="${item.id}" aria-label="Edit ${titleText}" class="edit-entry-btn inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary cursor-pointer">
                <span class="material-symbols-outlined text-body-lg" aria-hidden="true">edit</span>
              </button>
              <button type="button" data-delete-id="${item.id}" aria-label="Delete ${titleText}" class="delete-entry-btn inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container cursor-pointer">
                <span class="material-symbols-outlined text-body-lg" aria-hidden="true">delete</span>
              </button>
            </div>
          </div>
        `;
      }

      function bindRowActions(rootEl) {
        rootEl.querySelectorAll('.edit-entry-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const found = entries.find(e => e.id === btn.getAttribute('data-edit-id'));
            if (found) openModal(found);
          });
        });
        rootEl.querySelectorAll('.delete-entry-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-delete-id');
            entries = entries.filter(e => e.id !== id);
            safeWrite(STORAGE_ENTRIES_KEY, entries);
            renderAll();
          });
        });
      }

      function renderHistory() {
        const q = searchQuery.toLowerCase();
        const filtered = entries.filter(e => {
          if (activeCategory !== 'All' && e.activity !== activeCategory) return false;
          if (q && !e.activity.toLowerCase().includes(q) && !(e.detail && e.detail.toLowerCase().includes(q))) return false;
          if (fromDateFilter && e.date < fromDateFilter) return false;
          if (toDateFilter && e.date > toDateFilter) return false;
          return true;
        }).sort((a, b) => b.date.localeCompare(a.date));

        const hasFilters = activeCategory !== 'All' || searchQuery || fromDateFilter || toDateFilter;
        document.getElementById('clear-filters-btn').hidden = !hasFilters;
        document.getElementById('history-count-label').textContent = entries.length === 0
          ? 'No saved records yet'
          : 'Showing ' + filtered.length + ' of ' + entries.length + ' saved records, newest first';

        const listEl = document.getElementById('history-list');
        const mirrorEl = document.getElementById('full-history-mirror');

        if (entries.length === 0) {
          const emptyLogHTML = `
            <div class="fs-empty" id="fs-empty-state">
              <span class="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">exercise</span>
              <h3>No sessions saved yet</h3>
              <p>Your log is empty, so every total above stays at zero until you add something. Nothing is pre-filled: the numbers you see are always your own.</p>
              <div class="fs-empty-actions">
                <button type="button" class="fs-btn fs-btn-primary empty-log-btn">Log my first activity</button>
                <button type="button" class="fs-btn fs-btn-ghost empty-demo-btn">Load demo data</button>
              </div>
              <p class="fs-empty-note">Demo data is a sample week of 180 of 300 minutes, so you can see the charts and both alerts without typing anything.</p>
            </div>`;
          listEl.innerHTML = emptyLogHTML;
          mirrorEl.innerHTML = emptyLogHTML;
          [listEl, mirrorEl].forEach(function (root) {
            const logBtn = root.querySelector('.empty-log-btn');
            if (logBtn) logBtn.addEventListener('click', function () { openModal(null); });
            const demoBtn = root.querySelector('.empty-demo-btn');
            if (demoBtn) demoBtn.addEventListener('click', function () { loadDemoData(); renderAll(); });
          });
          return;
        }

        const emptyHTML = `<div class="p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant text-center"><p class="font-body text-body-md text-light-on-surface-variant">No activities match your filters. Try clearing the search.</p></div>`;
        const rowsHTML = filtered.length ? filtered.map(buildRowHTML).join('') : emptyHTML;

        listEl.innerHTML = rowsHTML;
        bindRowActions(listEl);

        mirrorEl.innerHTML = entries.slice().sort((a, b) => b.date.localeCompare(a.date)).map(buildRowHTML).join('');
        bindRowActions(mirrorEl);
      }

      function renderTrends(stats) {
        const diff = stats.totalMinutes - stats.prevWeekMinutes;
        const badge = document.getElementById('trend-delta-badge');
        if (diff > 0) badge.textContent = '+' + diff + ' min vs last week';
        else if (diff < 0) badge.textContent = diff + ' min vs last week';
        else badge.textContent = 'Same as last week';

        document.getElementById('trend-week-compare').textContent = stats.totalMinutes + ' vs ' + stats.prevWeekMinutes + ' min';
        document.getElementById('trend-week-sub').textContent = diff >= 0 ? 'Upward momentum over prior 7 days' : 'Prior 7 days had ' + stats.prevWeekMinutes + ' min';
        document.getElementById('trend-best-day').textContent = stats.bestDayMinutes + ' min';
        document.getElementById('trend-best-day-date').textContent = stats.bestDayDate ? 'Achieved on ' + formatDisplayDate(stats.bestDayDate) : 'Log a session to set a record';
        document.getElementById('trend-all-time').textContent = stats.allTimeMinutes + ' min';
        const physCount = entries.filter(isPhysical).length;
        document.getElementById('trend-all-sessions').textContent = 'Across ' + physCount + ' saved physical session' + (physCount === 1 ? '' : 's');
      }

      const CAMPUS_CHALLENGES = [
        { id: 'c_hostel_streak', title: 'Hostel Block A · 5-Day Streak', meta: 'Demo group · 18 members', target: 5, metric: 'days' },
        { id: 'c_cs_balance', title: 'CS Dept · 180m Weekly Move', meta: 'Demo group · 32 members', target: 180, metric: 'min' },
        { id: 'c_esports_fit', title: 'Esports + Stretch Combo', meta: 'Demo group · 14 members', target: 4, metric: 'sessions' }
      ];

      /* A shared challenge link (?challenge=<id>) joins that group goal on open. */
      if (pendingChallengeInvite) {
        if (CAMPUS_CHALLENGES.some(function (c) { return c.id === pendingChallengeInvite; }) && joinedChallenges.indexOf(pendingChallengeInvite) === -1) {
          joinedChallenges = joinedChallenges.concat([pendingChallengeInvite]);
          safeWrite('fitstreak_challenges_v1', joinedChallenges);
        }
        pendingChallengeInvite = null;
      }

      function renderCampusChallenges(stats) {
        const grid = document.getElementById('campus-challenges-grid');
        if (!grid) return;
        grid.innerHTML = CAMPUS_CHALLENGES.map(ch => {
          const joined = joinedChallenges.includes(ch.id);
          const curr = ch.metric === 'days' ? stats.activeDays : (ch.metric === 'min' ? stats.totalMinutes : stats.weekEntries.length);
          const pct = Math.min(100, Math.round((curr / ch.target) * 100));
          return `
            <div class="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm">
              <div class="flex flex-col gap-gutter-xs">
                <div class="flex items-center justify-between gap-gutter-xs">
                  <span class="font-label text-label-sm text-light-primary dark:text-dark-primary">${ch.meta}</span>
                  <span class="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${Math.min(curr, ch.target)}/${ch.target} ${ch.metric}</span>
                </div>
                <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${ch.title}</h3>
                <div class="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div class="h-full rounded-full bg-light-primary dark:bg-dark-primary" style="width: ${pct}%;"></div>
                </div>
              </div>
              <div class="flex flex-col gap-gutter-xs">
                <button type="button" data-challenge-id="${ch.id}" class="join-challenge-btn w-full py-gutter-xs rounded border font-label text-label-md cursor-pointer ${joined ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary dark:border-dark-primary' : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'}">
                  ${joined ? 'Joined Challenge' : 'Join Challenge'}
                </button>
                <button type="button" data-challenge-share="${ch.id}" class="fs-challenge-share">
                  <span class="material-symbols-outlined text-body-md" aria-hidden="true">ios_share</span>
                  <span>${joined ? 'Share my progress' : 'Share this challenge'}</span>
                </button>
              </div>
            </div>
          `;
        }).join('');

        grid.querySelectorAll('.join-challenge-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const cid = btn.getAttribute('data-challenge-id');
            joinedChallenges = joinedChallenges.includes(cid)
              ? joinedChallenges.filter(x => x !== cid)
              : [...joinedChallenges, cid];
            safeWrite('fitstreak_challenges_v1', joinedChallenges);
            renderAll();
          });
        });

        grid.querySelectorAll('[data-challenge-share]').forEach(btn => {
          btn.addEventListener('click', () => {
            const ch = CAMPUS_CHALLENGES.filter(c => c.id === btn.getAttribute('data-challenge-share'))[0];
            if (!ch || !window.FS_SHARE) return;
            const curr = ch.metric === 'days' ? stats.activeDays : (ch.metric === 'min' ? stats.totalMinutes : stats.weekEntries.length);
            window.FS_SHARE.open({
              challenge: {
                id: ch.id,
                title: ch.title,
                progress: Math.min(curr, ch.target) + '/' + ch.target + ' ' + ch.metric + ' this week'
              }
            });
          });
        });
      }

      const examModeBtn = document.getElementById('exam-mode-toggle-btn');
      if (examModeBtn) {
        examModeBtn.addEventListener('click', () => {
          examMode = !examMode;
          safeWrite('fitstreak_exam_mode_v1', examMode);
          renderAll();
        });
      }

      const copyStreakBtn = document.getElementById('copy-streak-card-btn');
      if (copyStreakBtn) {
        copyStreakBtn.addEventListener('click', () => {
          if (window.FS_SHARE) window.FS_SHARE.open({});
        });
      }

      function renderDemoBanner() {
        const banner = document.getElementById('demo-banner');
        if (!banner) return;
        if (!demoMode) { banner.hidden = true; banner.innerHTML = ''; return; }
        banner.hidden = false;
        banner.innerHTML = '<span class="fs-demo-banner-text"><span class="material-symbols-outlined" aria-hidden="true">science</span><span><strong>Demo data is loaded.</strong> ' + entries.length + ' sample sessions, so the charts and both alerts have something to show. Clear it before you log your own week.</span></span>'
          + '<button type="button" id="demo-banner-clear" class="fs-demo-banner-btn">Clear demo data</button>';
        const clearBtn = banner.querySelector('#demo-banner-clear');
        if (clearBtn) clearBtn.addEventListener('click', function () { clearAllData(); renderAll(); });
      }

      function renderEsportsPanel(stats) {
        const statsEl = document.getElementById('esports-stats');
        if (!statsEl) return;
        const esportsAll = entries.filter(function (e) { return !isPhysical(e); });
        const weekSet = new Set(stats.windowDates);
        const esportsWeek = esportsAll.filter(function (e) { return weekSet.has(e.date); });
        const weekMinutes = esportsWeek.reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
        const allMinutes = esportsAll.reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
        const byTitle = {};
        esportsAll.forEach(function (e) { const t = e.detail || e.activity; byTitle[t] = (byTitle[t] || 0) + Number(e.minutes || 0); });
        const topTitle = Object.entries(byTitle).sort(function (a, b) { return b[1] - a[1]; })[0];
        const lastSession = esportsAll.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
        const tiles = [
          { label: 'Esports this week', value: weekMinutes + ' min', note: esportsWeek.length + (esportsWeek.length === 1 ? ' session' : ' sessions') },
          { label: 'Esports all time', value: allMinutes + ' min', note: esportsAll.length + (esportsAll.length === 1 ? ' session saved' : ' sessions saved') },
          { label: 'Top title', value: topTitle ? topTitle[0] : '\u2014', note: topTitle ? topTitle[1] + ' min logged' : 'Log a session to see it here' },
          { label: 'Last session', value: lastSession ? formatDisplayDate(lastSession.date) : '\u2014', note: lastSession ? (lastSession.detail || lastSession.activity) + ' \u00b7 ' + lastSession.minutes + ' min' : 'No esports sessions yet' }
        ];
        statsEl.innerHTML = tiles.map(function (t) {
          return '<div class="fs-stat"><span class="fs-stat-label">' + t.label + '</span><span class="fs-stat-value">' + t.value + '</span><span class="fs-stat-note">' + t.note + '</span></div>';
        }).join('');
        const noteEl = document.getElementById('esports-balance-note');
        if (noteEl) {
          noteEl.textContent = 'This week: ' + stats.totalMinutes + ' physical minutes counted towards your goal, ' + weekMinutes + ' esports minutes tracked beside it. Only the physical column moves the ring, the streak and the alerts.';
        }
      }

      /* ---- Coach plan: derived from the live week, logged only on a tap ---- */
      function planIdeas(stats) {
        const goal = getEffectiveGoal();
        const remaining = Math.max(0, goal - stats.totalMinutes);
        const top = Object.entries(stats.byActivity).sort((a, b) => b[1] - a[1])[0];
        const ideas = [];
        if (remaining === 0) {
          ideas.push({
            activity: 'Yoga', detail: 'Stretching & Mobility', minutes: 15,
            headline: 'Goal already reached',
            reason: 'Your week is complete. A 15-minute stretch keeps the habit without adding pressure.'
          });
        } else {
          const main = Math.min(60, Math.max(20, Math.round(remaining / 2 / 5) * 5));
          const varied = top && top[0] === 'Walking' ? 'Cycling' : 'Walking';
          ideas.push({
            activity: varied, detail: varied === 'Walking' ? 'Brisk Walk' : 'Road Cycling', minutes: main,
            headline: 'Main session today',
            reason: remaining + ' minutes stand between you and the ' + goal + '-minute goal. ' + main + ' minutes now, and a second short session later, closes it comfortably.'
          });
          ideas.push({
            activity: 'Yoga', detail: 'Surya Namaskar', minutes: 20,
            headline: 'If you are short on time',
            reason: 'Indoor, no equipment, and it still counts: 20 minutes at home is a real session.'
          });
          if (stats.daysSinceLast !== null && stats.daysSinceLast >= 2) {
            ideas.push({
              activity: 'Walking', detail: 'Evening Walk', minutes: 20,
              headline: 'Restart the streak',
              reason: 'You have not logged anything for ' + stats.daysSinceLast + ' days. One 20-minute walk today restarts the streak counter.'
            });
          } else {
            ideas.push({
              activity: 'Fitness', detail: 'Bodyweight Workout', minutes: 25,
              headline: 'Stronger option',
              reason: 'Adds variety to a week that is mostly ' + (top ? top[0].toLowerCase() : 'walking') + ', which is how progress keeps coming.'
            });
          }
        }
        return ideas;
      }

      function renderCoachPlan(stats) {
        const box = document.getElementById('coach-plan');
        if (!box) return;
        const ideas = planIdeas(stats);
        box.innerHTML = ideas.map(function (idea, i) {
          return '<div class="fs-admin-row">'
            + '<span class="material-symbols-outlined" aria-hidden="true">' + (ACTIVITY_ICONS[idea.activity] || 'fitness_center') + '</span>'
            + '<div class="fs-admin-row-main">'
            + '<p class="fs-admin-row-title">' + tr(idea.headline) + ' &middot; ' + idea.activity + ' ' + idea.minutes + ' min</p>'
            + '<p class="fs-admin-row-sub">' + tr(idea.reason) + '</p>'
            + '</div>'
            + '<button type="button" class="fs-btn fs-btn-primary" data-plan-log="' + i + '">Log it</button>'
            + '</div>';
        }).join('');
        box.querySelectorAll('[data-plan-log]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const idea = ideas[Number(btn.getAttribute('data-plan-log'))];
            entries.unshift({
              id: 'e_' + Date.now(),
              date: todayISO,
              activity: idea.activity,
              detail: idea.detail,
              minutes: idea.minutes,
              energy: 4
            });
            safeWrite(STORAGE_ENTRIES_KEY, entries);
            renderAll();
          });
        });
      }

      function weeklyReportText(stats) {
        const goal = getEffectiveGoal();
        const byActivity = Object.entries(stats.byActivity).sort(function (a, b) { return b[1] - a[1]; });
        const esportsWeek = entries.filter(function (e) { return !isPhysical(e) && stats.windowDates.indexOf(e.date) !== -1; });
        const esportsMinutes = esportsWeek.reduce(function (s, e) { return s + Number(e.minutes || 0); }, 0);
        const lines = [
          '# FitStreak weekly report',
          '',
          'Week covered: ' + stats.windowDates[0] + ' to ' + stats.windowDates[stats.windowDates.length - 1],
          'Active minutes: ' + stats.totalMinutes + ' of ' + goal + ' (' + Math.min(100, Math.round((stats.totalMinutes / goal) * 100)) + '%)',
          'Active days: ' + stats.activeDays + ' of 7',
          'Streak: ' + stats.streak + ' day(s)',
          'Best day: ' + stats.bestDayMinutes + ' min' + (stats.bestDayDate ? ' on ' + stats.bestDayDate : ''),
          'Average energy after sessions: ' + stats.avgEnergy + ' / 5',
          '',
          'Physical activity breakdown:',
          byActivity.length ? byActivity.map(function (a) { return '- ' + a[0] + ': ' + a[1] + ' min'; }).join('\n') : '- none yet',
          '',
          'Esports (tracked, never counted as physical activity): ' + esportsMinutes + ' min across ' + esportsWeek.length + ' session(s)',
          '',
          stats.totalMinutes >= goal ? 'Status: weekly goal reached.' : 'Status: ' + (goal - stats.totalMinutes) + ' minutes short of the weekly goal.'
        ];
        return lines.join('\n');
      }

      function renderAutomationPanel(stats) {
        const box = document.getElementById('automation-list');
        if (!box) return;
        const goal = getEffectiveGoal();
        const rows = [
          { icon: 'save', title: 'Auto-save', state: 'On', detail: 'Every entry is written to this browser the moment you save it, and survives a reload.' },
          { icon: 'notifications_active', title: 'Smart alerts', state: 'Live', detail: (stats.daysSinceLast === null || stats.daysSinceLast >= 3) ? 'The inactivity nudge is showing now.' : 'No inactivity nudge needed right now.' },
          { icon: 'flag', title: 'Goal tracking', state: (stats.totalMinutes >= goal ? 'Reached' : (goal - stats.totalMinutes) + ' min left'), detail: 'The ring, the bar and the shortfall line all recompute from your entries.' },
          { icon: 'science', title: 'Demo guard', state: demoMode ? 'Demo loaded' : 'Real data', detail: demoMode ? 'The sample week is flagged, so it is never mistaken for your own data.' : 'No sample data is loaded.' },
          { icon: 'school', title: 'Exam-week protection', state: examMode ? 'On' : 'Off', detail: examMode ? 'The weekly target is halved while exam mode is on.' : 'Turn exam mode on when exams start and the target halves automatically.' },
          { icon: 'route', title: 'Coach plan', state: 'Rebuilt on change', detail: 'The plan above is regenerated from your data every time this screen renders.' },
          { icon: 'cloud_download', title: 'Backup reminder', state: entries.length >= 10 ? 'Due' : entries.length + ' / 10 entries', detail: entries.length >= 10 ? 'You have enough data to be worth exporting. Menu → Backup & export.' : 'A reminder appears once you pass ten saved sessions.' }
        ];
        box.innerHTML = rows.map(function (r) {
          return '<div class="fs-admin-row">'
            + '<span class="material-symbols-outlined" aria-hidden="true">' + r.icon + '</span>'
            + '<div class="fs-admin-row-main"><p class="fs-admin-row-title">' + tr(r.title) + ' &middot; ' + tr(r.state) + '</p>'
            + '<p class="fs-admin-row-sub">' + tr(r.detail) + '</p></div></div>';
        }).join('');
      }

      function renderAll() {
        const stats = computeStats();
        renderDemoBanner();
        renderSmartAlerts(stats);
        renderKPIs(stats);
        renderTrends(stats);
        renderCampusChallenges(stats);
        renderCoachAndMilestones(stats);
        renderChart(stats);
        renderEsportsPanel(stats);
        renderCategoryChips();
        renderHistory();
        renderCoachPlan(stats);
        renderAutomationPanel(stats);
        if (window.FS_UX) window.FS_UX.apply();
      }

      // Glassmorphism Tabs Switching
      function switchTab(target) {
        document.querySelectorAll('.nav-tab-btn').forEach(b => {
          const isTarget = b.getAttribute('data-tab') === target;
          b.className = isTarget
            ? 'nav-tab-btn px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer bg-light-primary text-light-on-primary'
            : 'nav-tab-btn px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-state-change cursor-pointer text-light-on-surface-variant hover:text-light-on-surface';
        });
        document.getElementById('tab-panel-overview').hidden = target !== 'overview';
        document.getElementById('tab-panel-history').hidden = target !== 'history';
        document.getElementById('tab-panel-coach').hidden = target !== 'coach';
      }

      document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          switchTab(btn.getAttribute('data-tab'));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      // Scroll-Reveal Motion
      if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(entriesObs => {
          entriesObs.forEach(en => {
            if (en.isIntersecting) {
              en.target.classList.add('is-visible');
              obs.unobserve(en.target);
            }
          });
        }, { threshold: 0.08 });
        document.querySelectorAll('.reveal-section').forEach(sec => obs.observe(sec));
      } else {
        document.querySelectorAll('.reveal-section').forEach(sec => sec.classList.add('is-visible'));
      }

      // Modal & Form Logic
      const modal = document.getElementById('activity-modal');
      const form = document.getElementById('activity-form');
      const idInput = document.getElementById('entry-id-input');
      const dateInput = document.getElementById('entry-date-input');
      const activitySelect = document.getElementById('entry-activity-select');
      const customActivityInput = document.getElementById('entry-custom-activity-input');
      const minutesInput = document.getElementById('entry-minutes-input');
      const formErrorMsg = document.getElementById('form-error-msg');
      const esportsNote = document.getElementById('esports-note');
      function updateEsportsNote() {
        if (!esportsNote) return;
        esportsNote.hidden = activitySelect.value !== 'Esports';
      }

      function updateEnergyButtons(val) {
        selectedEnergy = val;
        document.querySelectorAll('.energy-btn').forEach(btn => {
          const bv = Number(btn.getAttribute('data-energy'));
          btn.className = bv === val
            ? 'energy-btn py-gutter-sm rounded border border-light-primary font-mono text-mono-md text-light-on-primary bg-light-primary cursor-pointer'
            : 'energy-btn py-gutter-sm rounded border border-light-outline-variant font-mono text-mono-md text-light-on-surface bg-light-surface-container-low cursor-pointer';
        });
      }
      const subactivityWrap = document.getElementById('subactivity-wrap');
      const subactivityMcq = document.getElementById('entry-subactivity-mcq');
      const subactivitySearch = document.getElementById('subactivity-search-input');
      const subactivityCountBadge = document.getElementById('subactivity-count-badge');
      let selectedDetail = '';
      let isEditMode = false;

      function renderMcqOptions(category, filterText, preselect) {
        if (isEditMode || category === 'Custom') {
          subactivityWrap.hidden = true;
          return;
        }
        const list = ACTIVITY_CATALOG[category] || [];
        if (list.length <= 1) {
          subactivityWrap.hidden = true;
          selectedDetail = list[0] || '';
          return;
        }
        subactivityWrap.hidden = false;
        const q = (filterText || '').toLowerCase();
        const filtered = q ? list.filter(item => item.toLowerCase().includes(q)) : list;
        subactivityCountBadge.textContent = filtered.length + ' options';

        if (preselect && filtered.includes(preselect)) {
          selectedDetail = preselect;
        } else if (!filtered.includes(selectedDetail)) {
          selectedDetail = filtered[0] || '';
        }

        if (filtered.length === 0) {
          subactivityMcq.innerHTML = `<p class="col-span-full font-body text-body-sm text-light-on-surface-variant p-gutter-sm">No matching activity. Try another search or choose Other (custom).</p>`;
          selectedDetail = '';
          return;
        }

        subactivityMcq.innerHTML = filtered.map(item => {
          const checked = item === selectedDetail;
          return `
            <button
              type="button"
              role="radio"
              aria-checked="${checked ? 'true' : 'false'}"
              data-mcq-val="${item}"
              class="mcq-opt-btn text-left px-gutter-sm py-gutter-xs rounded border font-label text-label-md transition-colors duration-state-change cursor-pointer ${checked ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low'}"
            >
              <span data-design-text-token="label-md">${item}</span>
            </button>
          `;
        }).join('');

        subactivityMcq.querySelectorAll('.mcq-opt-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            selectedDetail = btn.getAttribute('data-mcq-val');
            renderMcqOptions(category, subactivitySearch.value, selectedDetail);
          });
        });
      }

      document.querySelectorAll('.energy-btn').forEach(b => b.addEventListener('click', () => updateEnergyButtons(Number(b.getAttribute('data-energy')))));
      activitySelect.addEventListener('change', () => {
        customActivityInput.hidden = activitySelect.value !== 'Custom' && !isEditMode;
        subactivitySearch.value = '';
        renderMcqOptions(activitySelect.value, '', null);
        updateEsportsNote();
      });
      subactivitySearch.addEventListener('input', () => {
        renderMcqOptions(activitySelect.value, subactivitySearch.value, null);
      });

      function openModal(entry, prefillMins, presetCategory) {
        formErrorMsg.hidden = true;
        subactivitySearch.value = '';
        if (entry) {
          isEditMode = true;
          document.getElementById('modal-title').textContent = 'Edit activity';
          idInput.value = entry.id;
          dateInput.value = entry.date;
          if (ACTIVITY_CATALOG[entry.activity]) {
            activitySelect.value = entry.activity;
          } else {
            activitySelect.value = 'Custom';
          }
          subactivityWrap.hidden = true;
          customActivityInput.hidden = false;
          customActivityInput.placeholder = 'Activity title (e.g. Cricket, BGMI)';
          customActivityInput.value = entry.detail || entry.activity;
          minutesInput.value = String(entry.minutes);
          updateEnergyButtons(entry.energy || 4);
        } else {
          isEditMode = false;
          const category = presetCategory || 'Sports';
          document.getElementById('modal-title').textContent = category === 'Esports' ? 'Log an esports session' : 'Log activity';
          idInput.value = '';
          dateInput.value = todayISO;
          activitySelect.value = category;
          customActivityInput.hidden = true;
          customActivityInput.placeholder = 'e.g. Rock Climbing, Rowing';
          customActivityInput.value = '';
          renderMcqOptions(category, '', category === 'Esports' ? 'BGMI (Battlegrounds Mobile India)' : 'Cricket');
          minutesInput.value = prefillMins ? String(prefillMins) : '';
          updateEnergyButtons(4);
        }
        updateEsportsNote();
        modal.hidden = false;
      }

      document.getElementById('open-log-modal-btn').addEventListener('click', () => openModal(null));
      if (pendingLogCategory) {
        const cat = pendingLogCategory;
        pendingLogCategory = null;
        setTimeout(function () { openModal(null, null, CATEGORIES.indexOf(cat) === -1 ? 'Walking' : cat); }, 400);
      }
      const logEsportsBtn = document.getElementById('log-esports-btn');
      if (logEsportsBtn) logEsportsBtn.addEventListener('click', () => openModal(null, null, 'Esports'));
      document.getElementById('log-tab-add-btn').addEventListener('click', () => openModal(null));
      document.getElementById('close-modal-btn').addEventListener('click', () => { modal.hidden = true; });
      document.getElementById('cancel-modal-btn').addEventListener('click', () => { modal.hidden = true; });

      form.addEventListener('submit', e => {
        e.preventDefault();
        const dateVal = dateInput.value.trim();
        const isCustom = activitySelect.value === 'Custom';
        const activityVal = isCustom ? customActivityInput.value.trim() : activitySelect.value;
        const detailVal = isEditMode ? (isCustom ? '' : customActivityInput.value.trim()) : (isCustom ? '' : selectedDetail);
        const minsVal = Number(minutesInput.value);

        if (!dateVal) { formErrorMsg.textContent = 'Please select a valid date.'; formErrorMsg.hidden = false; return; }
        if (dateVal > todayISO) { formErrorMsg.textContent = 'Future dates are not allowed.'; formErrorMsg.hidden = false; return; }
        if (!activityVal) { formErrorMsg.textContent = 'Please enter an activity name.'; formErrorMsg.hidden = false; return; }
        if (!Number.isInteger(minsVal) || minsVal <= 0) { formErrorMsg.textContent = 'Enter a positive whole number of active minutes.'; formErrorMsg.hidden = false; return; }

        const existingId = idInput.value;
        if (existingId) {
          entries = entries.map(item => item.id === existingId ? { id: existingId, date: dateVal, activity: activityVal, detail: detailVal, minutes: minsVal, energy: selectedEnergy } : item);
        } else {
          entries.unshift({ id: 'e_' + Date.now(), date: dateVal, activity: activityVal, detail: detailVal, minutes: minsVal, energy: selectedEnergy });
        }
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        modal.hidden = true;
        renderAll();
      });

      // Goal edit
      const goalEditForm = document.getElementById('goal-edit-form');
      const goalInput = document.getElementById('goal-input');
      const goalError = document.getElementById('goal-error');
      document.getElementById('edit-goal-toggle-btn').addEventListener('click', () => {
        goalInput.value = String(weeklyGoal);
        goalError.hidden = true;
        goalEditForm.hidden = !goalEditForm.hidden;
      });
      document.getElementById('goal-cancel-btn').addEventListener('click', () => { goalEditForm.hidden = true; });
      goalEditForm.addEventListener('submit', e => {
        e.preventDefault();
        const val = Number(goalInput.value);
        if (!Number.isFinite(val) || val < 10 || val > 3000) {
          goalError.textContent = 'Enter a weekly goal between 10 and 3000 minutes.';
          goalError.hidden = false;
          return;
        }
        weeklyGoal = Math.round(val);
        safeWrite(STORAGE_GOAL_KEY, weeklyGoal);
        goalEditForm.hidden = true;
        renderAll();
      });

      // Filters
      document.getElementById('search-input').addEventListener('input', e => { searchQuery = e.target.value; renderHistory(); });
      document.getElementById('filter-from-date').addEventListener('change', e => { fromDateFilter = e.target.value; renderHistory(); });
      document.getElementById('filter-to-date').addEventListener('change', e => { toDateFilter = e.target.value; renderHistory(); });
      document.getElementById('clear-filters-btn').addEventListener('click', () => {
        activeCategory = 'All'; searchQuery = ''; fromDateFilter = ''; toDateFilter = '';
        document.getElementById('search-input').value = '';
        document.getElementById('filter-from-date').value = '';
        document.getElementById('filter-to-date').value = '';
        renderAll();
      });

      // Movement Timer
      let timerSeconds = 0;
      let timerInterval = null;
      const timerDisplay = document.getElementById('timer-display');
      const timerToggleBtn = document.getElementById('timer-toggle-btn');
      const timerLogBtn = document.getElementById('timer-log-btn');
      timerToggleBtn.addEventListener('click', () => {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
          timerToggleBtn.querySelector('span').textContent = 'Resume';
        } else {
          timerInterval = setInterval(() => {
            timerSeconds++;
            timerDisplay.textContent = String(Math.floor(timerSeconds / 60)).padStart(2, '0') + ':' + String(timerSeconds % 60).padStart(2, '0');
            if (timerSeconds > 0) timerLogBtn.hidden = false;
          }, 1000);
          timerToggleBtn.querySelector('span').textContent = 'Pause';
        }
      });
      document.getElementById('timer-reset-btn').addEventListener('click', () => {
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        timerSeconds = 0;
        timerDisplay.textContent = '00:00';
        timerToggleBtn.querySelector('span').textContent = 'Start';
        timerLogBtn.hidden = true;
      });
      timerLogBtn.addEventListener('click', () => {
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        const mins = Math.max(1, Math.round(timerSeconds / 60));
        timerSeconds = 0;
        timerDisplay.textContent = '00:00';
        timerToggleBtn.querySelector('span').textContent = 'Start';
        timerLogBtn.hidden = true;
        openModal(null, mins);
      });

      // Dark Mode Toggle
      const THEME_KEY = 'fitstreak_theme_v1';
      const themeToggleBtn = document.getElementById('theme-toggle-btn');
      const themeIcon = document.getElementById('theme-icon');
      function applyTheme(mode) {
        const isDark = mode === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        if (themeIcon) themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
      }
      applyTheme(safeRead(THEME_KEY, 'light'));
      if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
          const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
          safeWrite(THEME_KEY, next);
          applyTheme(next);
        });
      }

      // CSV / JSON Export & Backup Modal
      const backupModal = document.getElementById('backup-modal');
      const backupPreviewBox = document.getElementById('backup-preview-box');
      const backupCopyStatus = document.getElementById('backup-copy-status');
      const restoreInput = document.getElementById('restore-json-input');
      const restoreStatus = document.getElementById('restore-status-msg');

      function toCSV(list) {
        const header = 'date,activity,detail,minutes,energy';
        const rows = list.map(e => [
          e.date,
          '"' + String(e.activity || '').replace(/"/g, '""') + '"',
          '"' + String(e.detail || '').replace(/"/g, '""') + '"',
          Number(e.minutes || 0),
          Number(e.energy || 4)
        ].join(','));
        return [header].concat(rows).join('\n');
      }

      function copyText(str, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(str).then(() => {
            backupCopyStatus.textContent = label + ' copied to clipboard!';
            backupCopyStatus.hidden = false;
          }).catch(() => {
            backupPreviewBox.select();
            backupCopyStatus.textContent = 'Select and copy the ' + label + ' text above.';
            backupCopyStatus.hidden = false;
          });
        } else {
          backupPreviewBox.select();
          backupCopyStatus.textContent = 'Select and copy the ' + label + ' text above.';
          backupCopyStatus.hidden = false;
        }
      }

      const openBackupBtn = document.getElementById('open-backup-btn');
      if (openBackupBtn) {
        openBackupBtn.addEventListener('click', () => {
          backupPreviewBox.value = JSON.stringify(entries, null, 2);
          backupCopyStatus.hidden = true;
          restoreStatus.hidden = true;
          backupModal.hidden = false;
        });
      }
      document.getElementById('close-backup-btn').addEventListener('click', () => { backupModal.hidden = true; });
      if (pendingBackupOpen && openBackupBtn) { pendingBackupOpen = false; openBackupBtn.click(); }
      document.getElementById('copy-csv-btn').addEventListener('click', () => {
        const csv = toCSV(entries);
        backupPreviewBox.value = csv;
        copyText(csv, 'CSV');
      });
      document.getElementById('copy-json-btn').addEventListener('click', () => {
        const json = JSON.stringify(entries, null, 2);
        backupPreviewBox.value = json;
        copyText(json, 'JSON');
      });
      document.getElementById('restore-json-btn').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(restoreInput.value.trim());
          if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Empty');
          const cleaned = parsed.filter(x => x && x.date && x.activity && Number(x.minutes) > 0).map((x, idx) => ({
            id: x.id || 'restored_' + Date.now() + '_' + idx,
            date: String(x.date),
            activity: String(x.activity),
            detail: x.detail ? String(x.detail) : '',
            minutes: Math.round(Number(x.minutes)),
            energy: Number(x.energy) || 4
          }));
          if (cleaned.length === 0) throw new Error('No valid entries');
          entries = cleaned;
          safeWrite(STORAGE_ENTRIES_KEY, entries);
          restoreStatus.textContent = 'Restored ' + cleaned.length + ' activities!';
          restoreStatus.hidden = false;
          backupPreviewBox.value = JSON.stringify(entries, null, 2);
          renderAll();
        } catch (err) {
          restoreStatus.textContent = 'Invalid JSON array. Please check format and try again.';
          restoreStatus.hidden = false;
        }
      });

      const reportBtn = document.getElementById('coach-report-btn');
      if (reportBtn) reportBtn.addEventListener('click', () => {
        const stats = computeStats();
        const text = weeklyReportText(stats);
        const box = document.getElementById('coach-report-box');
        const area = document.getElementById('coach-report-text');
        if (box) box.hidden = false;
        if (area) area.value = text;
        const status = document.getElementById('coach-report-status');
        if (status) { status.hidden = false; status.textContent = 'Report built from ' + entries.length + ' saved records.'; }
      });
      const reportCopy = document.getElementById('coach-report-copy');
      if (reportCopy) reportCopy.addEventListener('click', () => {
        const area = document.getElementById('coach-report-text');
        const status = document.getElementById('coach-report-status');
        if (!area) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(area.value).then(() => {
            if (status) { status.hidden = false; status.textContent = 'Report copied to the clipboard.'; }
          }).catch(() => {
            area.select();
            if (status) { status.hidden = false; status.textContent = 'Select and copy the text above.'; }
          });
        } else {
          area.select();
          if (status) { status.hidden = false; status.textContent = 'Select and copy the text above.'; }
        }
      });
      const reportDownload = document.getElementById('coach-report-download');
      if (reportDownload) reportDownload.addEventListener('click', () => {
        const area = document.getElementById('coach-report-text');
        if (!area) return;
        const blob = new Blob([area.value], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fitstreak-weekly-report-' + todayISO + '.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      });
      const planRefresh = document.getElementById('coach-plan-refresh');
      if (planRefresh) planRefresh.addEventListener('click', () => renderAll());

      // Re-render when the language switch changes, so sentences with numbers translate too.
      document.addEventListener('fs:language', () => renderAll());

      // Escape closes whichever dialog is open.
      document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (!modal.hidden) modal.hidden = true;
        if (backupModal && !backupModal.hidden) backupModal.hidden = true;
      });

      renderAll();
    })();
