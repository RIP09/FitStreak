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

      // Pricing state
      let billing = 'monthly';
      let currency = 'INR';
      const prices = {
        INR: {
          monthly: { free: '₹0', regPro: '₹299/mo', launchPro: '₹99', regClub: '₹1,499/mo', launchClub: '₹699', unit: '/ month' },
          annual:  { free: '₹0', regPro: '₹3,588/yr', launchPro: '₹890', regClub: '₹17,988/yr', launchClub: '₹6,290', unit: '/ year' }
        },
        USD: {
          monthly: { free: '$0', regPro: '$4.99/mo', launchPro: '$1.99', regClub: '$19.99/mo', launchClub: '$8.99', unit: '/ month' },
          annual:  { free: '$0', regPro: '$59.88/yr', launchPro: '$17.90', regClub: '$239.88/yr', launchClub: '$79.90', unit: '/ year' }
        }
      };

      function renderPrices() {
        const p = prices[currency][billing];
        document.getElementById('price-free').textContent = p.free;
        document.getElementById('reg-pro').textContent = p.regPro;
        document.getElementById('launch-pro').textContent = p.launchPro;
        document.getElementById('period-pro').textContent = p.unit;
        document.getElementById('reg-club').textContent = p.regClub;
        document.getElementById('launch-club').textContent = p.launchClub;
        document.getElementById('period-club').textContent = p.unit;

        const mBtn = document.getElementById('bill-monthly');
        const aBtn = document.getElementById('bill-annual');
        mBtn.className = billing === 'monthly'
          ? 'px-gutter-md py-gutter-xs rounded-full font-label text-label-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary cursor-pointer'
          : 'px-gutter-md py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';
        aBtn.className = billing === 'annual'
          ? 'px-gutter-md py-gutter-xs rounded-full font-label text-label-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary cursor-pointer'
          : 'px-gutter-md py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';

        const iBtn = document.getElementById('curr-inr');
        const uBtn = document.getElementById('curr-usd');
        iBtn.className = currency === 'INR'
          ? 'px-gutter-sm py-gutter-xs rounded-full font-label text-label-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container cursor-pointer'
          : 'px-gutter-sm py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';
        uBtn.className = currency === 'USD'
          ? 'px-gutter-sm py-gutter-xs rounded-full font-label text-label-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container cursor-pointer'
          : 'px-gutter-sm py-gutter-xs rounded-full font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer';
      }

      document.getElementById('bill-monthly').addEventListener('click', () => { billing = 'monthly'; renderPrices(); });
      document.getElementById('bill-annual').addEventListener('click', () => { billing = 'annual'; renderPrices(); });
      document.getElementById('curr-inr').addEventListener('click', () => { currency = 'INR'; renderPrices(); });
      document.getElementById('curr-usd').addEventListener('click', () => { currency = 'USD'; renderPrices(); });
      renderPrices();

      document.querySelectorAll('.select-plan-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const plan = btn.getAttribute('data-plan');
          const p = prices[currency][billing];
          const priceStr = plan === 'Pro Student' ? p.launchPro + p.unit : p.launchClub + p.unit;
          safeWrite('fitstreak_selected_plan_v1', { plan, billing, currency, priceStr });
          const box = document.getElementById('plan-status');
          document.getElementById('plan-status-text').textContent = 'Demo selection saved on this device: ' + plan + ' (' + priceStr + ', ' + currency + '). This build takes no payment and creates no account.';
          box.hidden = false;
        });
      });

      // Hydration dock
      const H_KEY = 'fitstreak_hydration_v1';
      const todayKey = new Date().toISOString().slice(0, 10);
      function readH() { try { const d = JSON.parse(localStorage.getItem(H_KEY) || '{}'); return d.date === todayKey ? Number(d.count || 0) : 0; } catch (e) { return 0; } }
      function writeH(c) { try { localStorage.setItem(H_KEY, JSON.stringify({ date: todayKey, count: c })); } catch (e) {} }
      let count = readH();
      const el = document.getElementById('hydration-count');
      function updateH() { if (el) el.textContent = count + ' / 8'; }
      document.getElementById('hydration-plus').addEventListener('click', () => { count = Math.min(16, count + 1); writeH(count); updateH(); });
      document.getElementById('hydration-minus').addEventListener('click', () => { count = Math.max(0, count - 1); writeH(count); updateH(); });
      updateH();
    })();
