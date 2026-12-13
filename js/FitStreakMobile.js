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
        { id: 'e2', date: toISODate(addDays(today, -4)), activity: 'Sports', detail: 'Cricket', minutes: 45, energy: 4 },
        { id: 'e3', date: toISODate(addDays(today, -5)), activity: 'Esports', detail: 'BGMI', minutes: 30, energy: 4 },
        { id: 'e4', date: toISODate(addDays(today, -5)), activity: 'Walking', detail: 'Evening Walk', minutes: 35, energy: 4 },
        { id: 'e6', date: toISODate(addDays(today, -5)), activity: 'Yoga', detail: 'Hatha Yoga', minutes: 30, energy: 3 },
        { id: 'e5', date: toISODate(addDays(today, -6)), activity: 'Running', detail: '5K Run', minutes: 25, energy: 5 }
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

      /* Empty by default: the sample week is opt-in, so the numbers on screen are
         always the student's own. The demo flag keeps demo and real data apart. */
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
        loadDemoData: function () { loadDemoData(); render(); },
        clearAllData: function () { clearAllData(); render(); },
        isDemo: function () { return demoMode; }
      };
      (function applyUrlAction() {
        try {
          const params = new URLSearchParams(window.location.search);
          if (params.get('demo') === '1') loadDemoData();
          else if (params.get('reset') === '1') clearAllData();
          if (params.get('backup') === '1') pendingBackupOpen = true;
          if (params.has('demo') || params.has('reset') || params.has('backup')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        } catch (e) {}
      })();

      const ICONS = {
        Walking: 'directions_walk', Cycling: 'directions_bike', Sports: 'sports_basketball', Esports: 'sports_esports',
        Running: 'directions_run', Yoga: 'self_improvement', Fitness: 'fitness_center', Dance: 'sports_martial_arts'
      };
      const CATS = ['All', 'Walking', 'Cycling', 'Sports', 'Esports', 'Running', 'Yoga', 'Fitness', 'Dance'];

            // Contest copy: esports sessions are tracked but are not physical activity,
      // so they never count towards active minutes, active days, the goal or the alerts.
      const NON_PHYSICAL_CATEGORIES = ['Esports'];
      function isPhysical(entry) { return NON_PHYSICAL_CATEGORIES.indexOf(entry.activity) === -1; }

      function renderMobileDemoBanner() {
        const banner = document.getElementById('m-demo-banner');
        if (!banner) return;
        if (!demoMode) { banner.hidden = true; banner.innerHTML = ''; return; }
        banner.hidden = false;
        banner.innerHTML = '<span class="fs-demo-banner-text"><span class="material-symbols-outlined" aria-hidden="true">science</span><span><strong>Demo data is loaded.</strong> ' + entries.length + ' sample sessions. Clear it before you log your own week.</span></span>'
          + '<button type="button" id="m-demo-clear" class="fs-demo-banner-btn">Clear</button>';
        const btn = banner.querySelector('#m-demo-clear');
        if (btn) btn.addEventListener('click', () => { clearAllData(); render(); });
      }

      function renderMobileEsportsCard() {
        const el = document.getElementById('m-esports-stats');
        if (!el) return;
        const windowSet = new Set();
        for (let i = 0; i < 7; i++) windowSet.add(toISODate(addDays(today, -i)));
        const all = entries.filter(e => !isPhysical(e));
        const week = all.filter(e => windowSet.has(e.date));
        const physWeek = entries.filter(isPhysical).filter(e => windowSet.has(e.date));
        const weekMins = week.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const allMins = all.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const physMins = physWeek.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const byTitle = {};
        all.forEach(e => { const t = e.detail || e.activity; byTitle[t] = (byTitle[t] || 0) + Number(e.minutes || 0); });
        const top = Object.entries(byTitle).sort((a, b) => b[1] - a[1])[0];
        el.innerHTML = [
          { l: 'This week', v: weekMins + ' min', n: week.length + (week.length === 1 ? ' session' : ' sessions') },
          { l: 'All time', v: allMins + ' min', n: all.length + ' saved' },
          { l: 'Top title', v: top ? top[0] : '\u2014', n: top ? top[1] + ' min' : 'None yet' }
        ].map(t => '<div class="fs-stat"><span class="fs-stat-label">' + t.l + '</span><span class="fs-stat-value">' + t.v + '</span><span class="fs-stat-note">' + t.n + '</span></div>').join('');
        const note = document.getElementById('m-esports-balance');
        if (note) note.textContent = 'Physical this week: ' + physMins + ' min counted towards the goal, ' + weekMins + ' esports minutes tracked beside it.';
      }

function render() {
        const physEntries = entries.filter(isPhysical);
        const windowSet = new Set();
        for (let i = 0; i < 7; i++) windowSet.add(toISODate(addDays(today, -i)));
        const weekEntries = physEntries.filter(e => windowSet.has(e.date));
        const totalMins = weekEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const allMins = physEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const activeDays = new Set(weekEntries.map(e => e.date)).size;

        const sortedDesc = physEntries.slice().sort((a, b) => b.date.localeCompare(a.date));
        let daysSinceLast = null;
        if (sortedDesc.length > 0) {
          const p = sortedDesc[0].date.split('-');
          const lastD = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
          const todayM = new Date(today.getFullYear(), today.getMonth(), today.getDate());
          daysSinceLast = Math.floor((todayM - lastD) / 86400000);
        }

        const allDates = new Set(physEntries.map(e => e.date));
        let streak = 0;
        let offset = allDates.has(todayISO) ? 0 : (allDates.has(toISODate(addDays(today, -1))) ? -1 : null);
        if (offset !== null) {
          while (allDates.has(toISODate(addDays(today, offset)))) { streak++; offset--; }
        }
        document.getElementById('m-streak-text').textContent = streak + '-day streak';

        const effectiveGoal = getEffectiveGoal();
        const mExamBtn = document.getElementById('m-exam-mode-btn');
        const mExamLabel = document.getElementById('m-exam-mode-label');
        const mGoalBadge = document.getElementById('m-goal-badge');
        if (mExamBtn) {
          mExamBtn.setAttribute('aria-pressed', examMode ? 'true' : 'false');
          mExamBtn.className = examMode
            ? 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-tertiary-container text-light-on-tertiary-container border border-light-tertiary font-label text-label-sm cursor-pointer'
            : 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer';
        }
        if (mExamLabel) mExamLabel.textContent = examMode ? 'Exam ON' : 'Exam Mode';
        if (mGoalBadge) mGoalBadge.textContent = examMode ? 'Exam Mode (Protected)' : 'Weekly goal';

        const alerts = [];
        if (daysSinceLast === null || daysSinceLast >= 3) {
          alerts.push({ v: 'warning', icon: 'directions_run', text: daysSinceLast === null ? 'No activity logged yet. Time to move!' : 'No activity logged for ' + daysSinceLast + ' days. Time to move!' });
        } else {
          alerts.push({ v: 'info', icon: 'check_circle', text: daysSinceLast === 0 ? 'Logged today — keep your streak alive!' : 'Last active ' + daysSinceLast + ' day(s) ago.' });
        }
        const rem = effectiveGoal - totalMins;
        alerts.push({ v: 'info', icon: rem > 0 ? 'flag' : 'trophy', text: rem > 0 ? "You're " + rem + " minutes short of this week's" + (examMode ? ' exam' : '') + ' goal.' : 'Weekly goal reached!' });

        const tr = (window.FS_UX && window.FS_UX.t) ? window.FS_UX.t : function (x) { return x; };
        document.getElementById('m-alerts-container').innerHTML = alerts.map(a => `
          <div role="alert" class="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md ${a.v === 'warning' ? 'bg-light-tertiary-container text-light-on-tertiary-container' : 'bg-light-secondary-container/90 backdrop-blur-md text-light-on-secondary-container border border-light-outline-variant'}">
            <span class="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">${a.icon}</span>
            <span class="font-body text-body-sm" data-design-text-token="body-sm">${tr(a.text)}</span>
          </div>
        `).join('');

        const pct = Math.min(100, Math.round((totalMins / effectiveGoal) * 100));
        document.getElementById('m-goal-ring').style.strokeDashoffset = String(163.36 - (pct / 100) * 163.36);
        document.getElementById('m-goal-fraction').textContent = totalMins + ' / ' + effectiveGoal + ' min';
        document.getElementById('m-goal-pct').textContent = pct + '%';
        document.getElementById('m-goal-bar').style.width = pct + '%';
        document.getElementById('m-kpi-mins').textContent = totalMins + ' min';
        document.getElementById('m-kpi-sessions').textContent = weekEntries.length + ' sessions';
        document.getElementById('m-kpi-days').textContent = activeDays + ' / 7';

        const prevSet = new Set();
        for (let i = 7; i < 14; i++) prevSet.add(toISODate(addDays(today, -i)));
        const prevMins = physEntries.filter(e => prevSet.has(e.date)).reduce((s, e) => s + Number(e.minutes || 0), 0);
        const diff = totalMins - prevMins;
        const dayTotals = {};
        physEntries.forEach(e => { dayTotals[e.date] = (dayTotals[e.date] || 0) + Number(e.minutes || 0); });
        const bestDay = Math.max(0, ...Object.values(dayTotals));
        document.getElementById('m-trend-badge').textContent = (diff >= 0 ? '+' : '') + diff + 'm vs last wk';
        document.getElementById('m-trend-compare').textContent = totalMins + ' vs ' + prevMins + 'm';
        document.getElementById('m-trend-best').textContent = bestDay + ' min';

        const trackedEntries = entries.filter(e => !isPhysical(e) && windowSet.has(e.date));
        const trackedMins = trackedEntries.reduce((s, e) => s + Number(e.minutes || 0), 0);
        const trackedChart = trackedEntries.length
          ? `<div class="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between"><span class="font-label text-label-sm text-light-on-surface-variant">Tracked, not counted</span><span class="font-mono text-mono-md text-light-on-surface-variant tabular-nums">${trackedMins} min</span></div>`
            + trackedEntries.map(e => `<div class="flex items-center justify-between opacity-70"><span class="font-label text-label-md text-light-on-surface">${e.activity}${e.detail ? ' · ' + e.detail : ''}</span><span class="font-mono text-mono-md text-light-on-surface-variant tabular-nums">${e.minutes} min</span></div>`).join('')
          : '';
        const byAct = {};
        weekEntries.forEach(e => { byAct[e.activity] = (byAct[e.activity] || 0) + Number(e.minutes || 0); });
        const chartItems = Object.entries(byAct).sort((a, b) => b[1] - a[1]);
        const maxVal = Math.max(...chartItems.map(i => i[1]), 1);
        document.getElementById('m-chart').innerHTML = chartItems.length ? chartItems.map(([name, mins]) => `
          <div class="flex flex-col gap-gutter-xs">
            <div class="flex items-center justify-between">
              <span class="font-label text-label-md text-light-on-surface" data-design-text-token="label-md">${name}</span>
              <span class="font-mono text-mono-md text-light-on-surface tabular-nums" data-design-text-token="mono-md">${mins} min</span>
            </div>
            <div class="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
              <div class="h-full rounded-full bg-light-primary" style="width: ${Math.max(8, Math.round((mins / maxVal) * 100))}%;"></div>
            </div>
          </div>
        `).join('') + trackedChart : '<p class="font-body text-body-sm text-light-on-surface-variant">No physical activity in the last 7 days.</p>';

        // Coach & Milestones
        document.getElementById('m-coach-text').textContent = rem > 0
          ? 'You have ' + rem + ' minutes left this week. Try a 20-min walk after class today to close the gap!'
          : 'Weekly target reached! Keep your streak alive with a light 15-min stretch.';

        const mList = [
          { title: 'First 100 Active Minutes', curr: allMins, target: 100 },
          { title: 'Weekly Goal (' + weeklyGoal + 'm)', curr: totalMins, target: weeklyGoal },
          { title: '5 Active Days', curr: activeDays, target: 5 }
        ];
        document.getElementById('m-milestones').innerHTML = mList.map(m => `
          <div class="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
            <div class="flex items-center justify-between">
              <span class="font-label text-label-md text-light-on-surface">${m.title}</span>
              <span class="font-mono text-mono-md text-light-primary tabular-nums">${Math.min(m.curr, m.target)}/${m.target}</span>
            </div>
            <div class="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
              <div class="h-full rounded-full bg-light-primary" style="width: ${Math.min(100, Math.round((m.curr / m.target) * 100))}%;"></div>
            </div>
          </div>
        `).join('');

        const mChallengesEl = document.getElementById('m-challenges-list');
        if (mChallengesEl) {
          const chList = [
            { id: 'c_hostel_streak', title: 'Hostel Block A · 5-Day Streak', curr: activeDays, target: 5 },
            { id: 'c_cs_balance', title: 'CS Dept · 180m Weekly Move', curr: totalMins, target: 180 }
          ];
          mChallengesEl.innerHTML = chList.map(ch => {
            const joined = joinedChallenges.includes(ch.id);
            return `
              <div class="p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
                <div class="min-w-0">
                  <p class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">${ch.title}</p>
                  <span class="font-mono text-body-sm text-light-primary dark:text-dark-primary tabular-nums">${Math.min(ch.curr, ch.target)}/${ch.target}</span>
                </div>
                <button type="button" data-m-ch="${ch.id}" class="m-ch-btn shrink-0 px-gutter-sm py-1 rounded border font-label text-label-sm cursor-pointer ${joined ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'}">${joined ? 'Joined' : 'Join'}</button>
              </div>
            `;
          }).join('');
          mChallengesEl.querySelectorAll('.m-ch-btn').forEach(b => b.addEventListener('click', () => {
            const cid = b.getAttribute('data-m-ch');
            joinedChallenges = joinedChallenges.includes(cid) ? joinedChallenges.filter(x => x !== cid) : [...joinedChallenges, cid];
            safeWrite('fitstreak_challenges_v1', joinedChallenges);
            render();
          }));
        }

        renderMobileDemoBanner();
        renderMobileEsportsCard();

        // Chips & History
        const chipsEl = document.getElementById('m-chips');
        chipsEl.innerHTML = CATS.map(c => {
          const sel = activeCategory === c;
          return `<button type="button" data-cat="${c}" class="shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-md cursor-pointer ${sel ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant'}">${c}</button>`;
        }).join('');
        chipsEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { activeCategory = b.getAttribute('data-cat'); render(); }));

        const q = searchQuery.toLowerCase();
        const filtered = entries.filter(e => {
          if (activeCategory !== 'All' && e.activity !== activeCategory) return false;
          if (q && !e.activity.toLowerCase().includes(q) && !(e.detail && e.detail.toLowerCase().includes(q))) return false;
          return true;
        }).sort((a, b) => b.date.localeCompare(a.date));

        document.getElementById('m-history-count').textContent = entries.length === 0 ? 'no records yet' : filtered.length + ' records';

        const mHistoryList = document.getElementById('m-history-list');
        if (entries.length === 0) {
          mHistoryList.innerHTML = `
            <div class="fs-empty" id="m-empty-state">
              <span class="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">exercise</span>
              <h3>No sessions saved yet</h3>
              <p>Your log is empty, so the ring, active days and alerts stay at zero until you add something. Nothing is pre-filled: the numbers are always your own.</p>
              <div class="fs-empty-actions">
                <button type="button" class="fs-btn fs-btn-primary m-empty-log-btn">Log my first activity</button>
                <button type="button" class="fs-btn fs-btn-ghost m-empty-demo-btn">Load demo data</button>
              </div>
              <p class="fs-empty-note">Demo data is a sample week of 180 of 300 minutes.</p>
            </div>`;
          const mEmptyLog = mHistoryList.querySelector('.m-empty-log-btn');
          if (mEmptyLog) mEmptyLog.addEventListener('click', () => openLogModal(null));
          const mEmptyDemo = mHistoryList.querySelector('.m-empty-demo-btn');
          if (mEmptyDemo) mEmptyDemo.addEventListener('click', () => { loadDemoData(); render(); });
          return;
        }

        mHistoryList.innerHTML = filtered.map(item => {
          const titleText = item.detail ? item.activity + ' · ' + item.detail : item.activity;
          return `
          <div class="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-lowest/85 border border-light-outline-variant">
            <div class="flex items-center gap-gutter-sm min-w-0">
              <div class="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">${ICONS[item.activity] || 'fitness_center'}</span>
              </div>
              <div class="min-w-0">
                <p class="font-title text-title-md text-light-on-surface" data-design-text-token="title-md">${titleText}</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">${item.date} · Energy ${item.energy}/5${isPhysical(item) ? '' : ' · <span class="text-light-tertiary">tracked, not counted</span>'}</p>
              </div>
            </div>
            <div class="flex items-center gap-gutter-xs shrink-0">
              <span class="font-mono text-mono-md text-light-primary tabular-nums" data-design-text-token="mono-md">${item.minutes}m</span>
              <button type="button" data-edit="${item.id}" aria-label="Edit ${titleText}" class="m-edit-btn w-8 h-8 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant flex items-center justify-center cursor-pointer">
                <span class="material-symbols-outlined text-body-lg" aria-hidden="true">edit</span>
              </button>
              <button type="button" data-del="${item.id}" aria-label="Delete ${titleText}" class="m-del-btn w-8 h-8 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant flex items-center justify-center cursor-pointer">
                <span class="material-symbols-outlined text-body-lg" aria-hidden="true">delete</span>
              </button>
            </div>
          </div>
        `;
        }).join('');

        mHistoryList.querySelectorAll('.m-del-btn').forEach(b => b.addEventListener('click', () => {
          entries = entries.filter(e => e.id !== b.getAttribute('data-del'));
          safeWrite(STORAGE_ENTRIES_KEY, entries);
          render();
        }));
        mHistoryList.querySelectorAll('.m-edit-btn').forEach(b => b.addEventListener('click', () => {
          const found = entries.find(e => e.id === b.getAttribute('data-edit'));
          if (found) openLogModal(found);
        }));
      }

      // Mobile Glassmorphism Tabs
      document.querySelectorAll('.m-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-mtab');
          document.querySelectorAll('.m-tab-btn').forEach(b => {
            b.className = b === btn
              ? 'm-tab-btn py-gutter-xs rounded-full font-label text-label-md bg-light-primary text-light-on-primary cursor-pointer'
              : 'm-tab-btn py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant cursor-pointer';
          });
          document.getElementById('m-panel-overview').hidden = target !== 'overview';
          document.getElementById('m-panel-history').hidden = target !== 'history';
          document.getElementById('m-panel-coach').hidden = target !== 'coach';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      // Scroll-Reveal Motion
      if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(obsEntries => {
          obsEntries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); }
          });
        }, { threshold: 0.08 });
        document.querySelectorAll('.reveal-section').forEach(s => obs.observe(s));
      } else {
        document.querySelectorAll('.reveal-section').forEach(s => s.classList.add('is-visible'));
      }

      document.getElementById('m-edit-goal-btn').addEventListener('click', () => {
        const gf = document.getElementById('m-goal-form');
        document.getElementById('m-goal-input').value = String(weeklyGoal);
        gf.hidden = !gf.hidden;
      });
      document.getElementById('m-goal-form').addEventListener('submit', e => {
        e.preventDefault();
        const v = Number(document.getElementById('m-goal-input').value);
        if (v >= 10 && v <= 3000) { weeklyGoal = Math.round(v); safeWrite(STORAGE_GOAL_KEY, weeklyGoal); document.getElementById('m-goal-form').hidden = true; render(); }
      });

      const modal = document.getElementById('m-modal');
      function setEnergy(val) {
        selectedEnergy = val;
        document.querySelectorAll('.m-energy-btn').forEach(b => {
          const bv = Number(b.getAttribute('data-energy'));
          b.className = bv === val ? 'm-energy-btn py-gutter-sm rounded border border-light-primary font-mono text-mono-md bg-light-primary text-light-on-primary' : 'm-energy-btn py-gutter-sm rounded border border-light-outline-variant font-mono text-mono-md bg-light-surface-container-low text-light-on-surface';
        });
      }
      const mCatSelect = document.getElementById('m-activity-select');
      const mSubMcq = document.getElementById('m-subactivity-mcq');
      const mSubSearch = document.getElementById('m-subactivity-search');
      const mSubCount = document.getElementById('m-subactivity-count');
      let mSelectedDetail = '';

      function renderMobileMcq(cat, filterText, preselect) {
        const list = ACTIVITY_CATALOG[cat] || [];
        const q = (filterText || '').toLowerCase();
        const filtered = q ? list.filter(i => i.toLowerCase().includes(q)) : list;
        mSubCount.textContent = filtered.length + ' options';
        if (preselect && filtered.includes(preselect)) {
          mSelectedDetail = preselect;
        } else if (!filtered.includes(mSelectedDetail)) {
          mSelectedDetail = filtered[0] || '';
        }
        if (filtered.length === 0) {
          mSubMcq.innerHTML = `<p class="col-span-full font-body text-body-sm text-light-on-surface-variant p-gutter-xs">No matching activity.</p>`;
          mSelectedDetail = '';
          return;
        }
        mSubMcq.innerHTML = filtered.map(item => {
          const checked = item === mSelectedDetail;
          return `<button type="button" role="radio" aria-checked="${checked ? 'true' : 'false'}" data-m-mcq="${item}" class="m-mcq-btn text-left px-gutter-sm py-gutter-xs rounded border font-label text-label-md cursor-pointer ${checked ? 'bg-light-primary text-light-on-primary border-light-primary' : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'}">${item}</button>`;
        }).join('');
        mSubMcq.querySelectorAll('.m-mcq-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            mSelectedDetail = btn.getAttribute('data-m-mcq');
            renderMobileMcq(cat, mSubSearch.value, mSelectedDetail);
          });
        });
      }
      mCatSelect.addEventListener('change', () => {
        const isCustom = mCatSelect.value === 'Custom';
        mCustomInput.hidden = !isCustom;
        document.getElementById('m-subactivity-wrap').hidden = isCustom;
        mSubSearch.value = '';
        if (!isCustom) renderMobileMcq(mCatSelect.value, '', null);
        updateMobileEsportsNote();
      });
      mSubSearch.addEventListener('input', () => renderMobileMcq(mCatSelect.value, mSubSearch.value, null));

      document.querySelectorAll('.m-energy-btn').forEach(b => b.addEventListener('click', () => setEnergy(Number(b.getAttribute('data-energy')))));
      const mEntryIdInput = document.getElementById('m-entry-id');
      const mCustomInput = document.getElementById('m-custom-input');
      function updateMobileEsportsNote() {
        const note = document.getElementById('m-esports-note');
        if (note) note.hidden = mCatSelect.value !== 'Esports';
      }
      function openLogModal(entry, presetCategory) {
        document.getElementById('m-form-error').hidden = true;
        mSubSearch.value = '';
        if (entry) {
          document.getElementById('m-modal-title').textContent = 'Edit session';
          mEntryIdInput.value = entry.id;
          document.getElementById('m-date-input').value = entry.date;
          const known = !!ACTIVITY_CATALOG[entry.activity];
          mCatSelect.value = known ? entry.activity : 'Custom';
          mCustomInput.hidden = known;
          mCustomInput.value = known ? '' : entry.activity;
          document.getElementById('m-subactivity-wrap').hidden = !known;
          mSelectedDetail = known ? (entry.detail || '') : '';
          if (known) renderMobileMcq(entry.activity, '', entry.detail || '');
          document.getElementById('m-minutes-input').value = String(entry.minutes);
          setEnergy(entry.energy || 4);
        } else {
          const cat = presetCategory || 'Sports';
          document.getElementById('m-modal-title').textContent = cat === 'Esports' ? 'Log an esports session' : 'Log a session';
          mEntryIdInput.value = '';
          document.getElementById('m-date-input').value = todayISO;
          document.getElementById('m-minutes-input').value = '';
          mCatSelect.value = cat;
          mCustomInput.hidden = true;
          mCustomInput.value = '';
          document.getElementById('m-subactivity-wrap').hidden = false;
          renderMobileMcq(cat, '', cat === 'Esports' ? 'BGMI (Battlegrounds Mobile India)' : 'Cricket');
          setEnergy(4);
        }
        updateMobileEsportsNote();
        modal.hidden = false;
      }
      document.getElementById('m-open-log-btn').addEventListener('click', () => openLogModal(null));
      const mLogEsportsBtn = document.getElementById('m-log-esports-btn');
      if (mLogEsportsBtn) mLogEsportsBtn.addEventListener('click', () => openLogModal(null, 'Esports'));
      document.getElementById('m-close-modal-btn').addEventListener('click', () => { modal.hidden = true; });
      document.getElementById('m-form').addEventListener('submit', e => {
        e.preventDefault();
        const dv = document.getElementById('m-date-input').value;
        const isCustom = mCatSelect.value === 'Custom';
        const av = isCustom ? mCustomInput.value.trim() : mCatSelect.value;
        const detailVal = isCustom ? '' : mSelectedDetail;
        const mv = Number(document.getElementById('m-minutes-input').value);
        const err = document.getElementById('m-form-error');
        if (!dv || dv > todayISO) { err.textContent = 'Select today or an earlier date.'; err.hidden = false; return; }
        if (!av) { err.textContent = 'Enter an activity name.'; err.hidden = false; return; }
        if (!Number.isInteger(mv) || mv <= 0) { err.textContent = 'Enter a positive whole number of minutes.'; err.hidden = false; return; }
        const editingId = mEntryIdInput.value;
        if (editingId) {
          entries = entries.map(item => item.id === editingId ? { id: editingId, date: dv, activity: av, detail: detailVal, minutes: mv, energy: selectedEnergy } : item);
        } else {
          entries.unshift({ id: 'e_' + Date.now(), date: dv, activity: av, detail: detailVal, minutes: mv, energy: selectedEnergy });
        }
        safeWrite(STORAGE_ENTRIES_KEY, entries);
        modal.hidden = true;
        render();
      });

      // Mobile Dark Mode Toggle
      const THEME_KEY = 'fitstreak_theme_v1';
      const mThemeBtn = document.getElementById('m-theme-btn');
      const mThemeIcon = document.getElementById('m-theme-icon');
      function applyMobileTheme(mode) {
        const isDark = mode === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        if (mThemeIcon) mThemeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
      }
      applyMobileTheme(safeRead(THEME_KEY, 'light'));
      if (mThemeBtn) {
        mThemeBtn.addEventListener('click', () => {
          const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
          safeWrite(THEME_KEY, next);
          applyMobileTheme(next);
        });
      }

      // Mobile CSV / JSON Export & Backup
      const mBackupModal = document.getElementById('m-backup-modal');
      const mBackupPreview = document.getElementById('m-backup-preview');
      const mBackupStatus = document.getElementById('m-backup-status');
      const mRestoreInput = document.getElementById('m-restore-input');
      const mRestoreStatus = document.getElementById('m-restore-status');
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
      function copyMobileText(str, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(str).then(() => {
            mBackupStatus.textContent = label + ' copied!';
            mBackupStatus.hidden = false;
          }).catch(() => {
            mBackupPreview.select();
            mBackupStatus.textContent = 'Select and copy the ' + label + ' text above.';
            mBackupStatus.hidden = false;
          });
        } else {
          mBackupPreview.select();
          mBackupStatus.textContent = 'Select and copy the ' + label + ' text above.';
          mBackupStatus.hidden = false;
        }
      }
      const mBackupBtn = document.getElementById('m-backup-btn');
      if (mBackupBtn) {
        mBackupBtn.addEventListener('click', () => {
          mBackupPreview.value = JSON.stringify(entries, null, 2);
          mBackupStatus.hidden = true;
          mRestoreStatus.hidden = true;
          mBackupModal.hidden = false;
        });
      }
      if (pendingBackupOpen && mBackupBtn) { pendingBackupOpen = false; mBackupBtn.click(); }
      document.getElementById('m-close-backup-btn').addEventListener('click', () => { mBackupModal.hidden = true; });
      document.getElementById('m-copy-csv-btn').addEventListener('click', () => {
        const csv = toCSV(entries);
        mBackupPreview.value = csv;
        copyMobileText(csv, 'CSV');
      });
      document.getElementById('m-copy-json-btn').addEventListener('click', () => {
        const json = JSON.stringify(entries, null, 2);
        mBackupPreview.value = json;
        copyMobileText(json, 'JSON');
      });
      document.getElementById('m-restore-btn').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(mRestoreInput.value.trim());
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
          mRestoreStatus.textContent = 'Restored ' + cleaned.length + ' activities!';
          mRestoreStatus.hidden = false;
          mBackupPreview.value = JSON.stringify(entries, null, 2);
          render();
        } catch (err) {
          mRestoreStatus.textContent = 'Invalid JSON array.';
          mRestoreStatus.hidden = false;
        }
      });

      const mExamBtnEl = document.getElementById('m-exam-mode-btn');
      if (mExamBtnEl) {
        mExamBtnEl.addEventListener('click', () => {
          examMode = !examMode;
          safeWrite('fitstreak_exam_mode_v1', examMode);
          render();
        });
      }
      const mCopyStreakBtn = document.getElementById('m-copy-streak-btn');
      if (mCopyStreakBtn) {
        mCopyStreakBtn.addEventListener('click', () => {
          const status = document.getElementById('m-share-status');
          const text = 'FitStreak Weekly Card | ' + document.getElementById('m-streak-text').textContent + ' | ' + document.getElementById('m-goal-fraction').textContent;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => { if (status) { status.textContent = 'Streak card copied!'; status.hidden = false; } });
          } else if (status) { status.textContent = text; status.hidden = false; }
        });
      }

      function renderMobilePlan() {
        const box = document.getElementById('m-plan');
        if (!box) return;
        const goal = getEffectiveGoal();
        const windowSet = new Set();
        for (let i = 0; i < 7; i++) windowSet.add(toISODate(addDays(today, -i)));
        const weekMins = entries.filter(isPhysical).filter(e => windowSet.has(e.date))
          .reduce((s, e) => s + Number(e.minutes || 0), 0);
        const remaining = Math.max(0, goal - weekMins);
        const ideas = remaining === 0
          ? [{ activity: 'Yoga', detail: 'Stretching & Mobility', minutes: 15, label: 'Goal reached · 15 min stretch to keep the habit' }]
          : [
            { activity: 'Walking', detail: 'Brisk Walk', minutes: Math.min(45, Math.max(20, Math.round(remaining / 2 / 5) * 5)), label: 'Main session' },
            { activity: 'Yoga', detail: 'Surya Namaskar', minutes: 20, label: 'Short on time' }
          ];
        box.innerHTML = ideas.map((idea, i) => '<div class="fs-admin-row">'
          + '<span class="material-symbols-outlined" aria-hidden="true">' + (ICONS[idea.activity] || 'fitness_center') + '</span>'
          + '<div class="fs-admin-row-main"><p class="fs-admin-row-title">' + idea.activity + ' ' + idea.minutes + ' min</p>'
          + '<p class="fs-admin-row-sub">' + idea.label + (remaining ? ' · ' + remaining + ' min left this week' : '') + '</p></div>'
          + '<button type="button" class="fs-btn fs-btn-primary" data-mplan="' + i + '">Log</button></div>').join('');
        box.querySelectorAll('[data-mplan]').forEach(btn => btn.addEventListener('click', () => {
          const idea = ideas[Number(btn.getAttribute('data-mplan'))];
          entries.unshift({ id: 'e_' + Date.now(), date: todayISO, activity: idea.activity, detail: idea.detail, minutes: idea.minutes, energy: 4 });
          safeWrite(STORAGE_ENTRIES_KEY, entries);
          render();
        }));
      }

      document.getElementById('m-search-input').addEventListener('input', e => { searchQuery = e.target.value; render(); });

      const mRenderOriginal = render;
      render = function () {
        mRenderOriginal();
        renderMobilePlan();
        if (window.FS_UX) window.FS_UX.apply();
      };

      document.addEventListener('fs:language', () => render());

      // Escape closes the log dialog.
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
      });

      render();
    })();
