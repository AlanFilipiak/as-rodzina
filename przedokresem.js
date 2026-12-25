// ---------- 3 dni przed przewidywanym okresem: podpaski i czekolada Goplana na listę zakupów ----------
(() => {
  if (window.FRAME) return;
  const WHAT = [['pad', 'Podpaski', 'Chemia'], ['czek', 'Czekolada Goplana', 'Słodycze i przekąski']];
  function check() {
    const added = [];
    women().forEach(k => {
      const s = cyS(k); if (!+s.shopPad) return;
      const r = cyAnalyze(k); if (!r.cur) return;
      const since = r.td - r.cur.s;                       // dni od początku ostatniego okresu
      if (since < r.avg - 3 || since > r.avg + 10) return; // za wcześnie albo dane nieaktualne
      WHAT.forEach(([key, name, cat]) => {
        const id = 'cyz_' + k.id + '_' + r.cur.s + '_' + key;   // raz na cykl, także przy dwóch telefonach
        if (byId('shop', id)) return;
        if (live('shop').some(x => !x.done && x.name.toLowerCase() === name.toLowerCase())) return;
        put('shop', { id, name, qty: '', shop: '', cat, done: 0 }); added.push(name);
      });
    });
    if (added.length) { toast('🛒 Dopisano do zakupów: ' + added.join(', ')); render(); }
  }
  window.cyShopCheck = check;
  setTimeout(check, 9000); setInterval(check, 30 * 6e4);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 6000); });
  { const p0 = pushCycle; pushCycle = function () { setTimeout(check, 1500); return p0.apply(this, arguments); }; }
})();
