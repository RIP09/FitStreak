(function () {
      const THEME_KEY = 'fitstreak_theme_v1';
      const GOAL_KEY = 'fitstreak_goal_v1';
      function safeRead(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
      function safeWrite(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

      // Theme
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

      // Match the dashboard route used by the shared menu.
      const dashboard = /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent)
        || window.matchMedia('(max-width: 767px)').matches
        ? '../fitstreak-mobile/FitStreakMobile.html' : '../fitstreak-desktop/FitStreakDashboard.html';
      document.querySelectorAll('a[href*="FitStreakDashboard"]').forEach(a => { a.href = dashboard; });

      // Onboarding Stepper
      let step = 1;
      function setStep(s) {
        step = Math.max(1, Math.min(4, s));
        document.getElementById('ob-step-pill').textContent = 'Step ' + step + ' of 4';
        for (let i = 1; i <= 4; i++) {
          document.getElementById('ob-panel-' + i).hidden = i !== step;
        }
        document.querySelectorAll('.ob-step-dot').forEach(b => {
          const bs = Number(b.getAttribute('data-ob-step'));
          if (bs === step) b.setAttribute('aria-current', 'step');
          else b.removeAttribute('aria-current');
          b.className = bs === step
            ? 'ob-step-dot px-gutter-sm py-gutter-xs rounded-full font-label text-label-md cursor-pointer bg-light-primary text-light-on-primary'
            : 'ob-step-dot px-gutter-sm py-gutter-xs rounded-full font-label text-label-md cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant';
        });
        document.getElementById('ob-prev-btn').disabled = step === 1;
        document.getElementById('ob-next-btn').textContent = step === 4 ? 'Finish Tutorial' : 'Next Step';
      }
      document.querySelectorAll('.ob-step-dot').forEach(b => b.addEventListener('click', () => setStep(Number(b.getAttribute('data-ob-step')))));
      document.getElementById('ob-prev-btn').addEventListener('click', () => setStep(step - 1));
      document.getElementById('ob-next-btn').addEventListener('click', () => {
        if (step < 4) setStep(step + 1);
        else { safeWrite('fitstreak_onboarded_v1', true); window.location.href = dashboard; }
      });

      setStep(1);

      // Goal Presets in Step 1
      const goalSavedEl = document.getElementById('ob-goal-saved');
      const currentGoal = Number(safeRead(GOAL_KEY, 300)) || 300;
      goalSavedEl.textContent = 'Current target: ' + currentGoal + ' min/week';
      document.querySelectorAll('.ob-goal-btn').forEach(b => {
        b.addEventListener('click', () => {
          const g = Number(b.getAttribute('data-preset-goal'));
          safeWrite(GOAL_KEY, g);
          goalSavedEl.textContent = 'Saved target: ' + g + ' min/week';
        });
      });
    })();
