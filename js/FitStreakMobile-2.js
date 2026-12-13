(function () {
      const H_KEY = 'fitstreak_hydration_v1';
      const todayKey = new Date().toISOString().slice(0, 10);
      function readH() { try { const d = JSON.parse(localStorage.getItem(H_KEY) || '{}'); return d.date === todayKey ? Number(d.count || 0) : 0; } catch (e) { return 0; } }
      function writeH(c) { try { localStorage.setItem(H_KEY, JSON.stringify({ date: todayKey, count: c })); } catch (e) {} }
      let count = readH();
      const el = document.getElementById('m-hydration-count');
      function update() { if (el) el.textContent = count + '/8'; }
      document.getElementById('m-hydration-plus').addEventListener('click', () => { count = Math.min(16, count + 1); writeH(count); update(); });
      document.getElementById('m-hydration-minus').addEventListener('click', () => { count = Math.max(0, count - 1); writeH(count); update(); });
      update();
    })();
