// ---------- Ramka: intymna część zdrowia tylko po PIN-ie (goście i dzieci bawią się ramką) ----------
(() => {
  if (!window.FRAME) return;
  const COLS = ['cycle', 'poop', 'whist'];   // kalendarzyk, wypróżnienia, historia zdrowia
  let until = 0;
  const open = () => Date.now() < until;
  window.hiddenCol = c => !open() && COLS.includes(c);
  // PIN ustawia się w telefonie (Ramka w domu); bez niego nic nie odblokujemy
  const pin = () => { const r = byId('frame', 'frame'), b = N && N.healthPin ? N.healthPin() : ''; return (r && r.hpin) || (b ? pinHash(b) : ''); };
  function ask(ok) {
    if (open()) return ok();
    if (!pin()) return toast('Te dane są ukryte. Ustaw PIN w telefonie: Ramka w domu → PIN do prywatnych danych.', 6000);
    pinAsk('Prywatne – PIN', [pin()], () => { until = Date.now() + 2 * 6e4; ok(); });
  }
  function lock() {
    if (!until) return;
    until = 0;
    if (pages.some(p => ['cycle', 'person', 'child', 'flow'].includes(p.t))) { pages = []; closeSheet(); }
    render();
  }
  { const o = openP; openP = function (p) { const a = arguments; return p && p.t === 'cycle' ? ask(() => o.apply(this, a)) : o.apply(this, a); }; }
  { const d = window.poopDlg; if (d) window.poopDlg = function () { const a = arguments; ask(() => { render(); d.apply(this, a); }); }; }
  window.frPriv = () => ask(() => render());

  // na stronie osoby zamiast listy wypróżnień kłódka
  if (PAGES.person) { const r = PAGES.person.r; PAGES.person.r = function (p) {
    const h = r.apply(this, arguments); if (open()) return h;
    const t = document.createElement('div'); t.innerHTML = h;
    t.querySelectorAll('.card').forEach(c => { const n = c.querySelector('h2'); if (n && /Wypróżnienia/.test(n.textContent)) c.innerHTML = '<h2>🔒 Prywatne</h2><button class="b" style="width:100%" onclick="frPriv()">Pokaż po PIN-ie</button>'; });
    return t.innerHTML;
  }; }
  // żadnych przypomnień z kalendarzyka na ramce
  { const e = window.extraAlarms; window.extraAlarms = now => (e ? e(now) : []).filter(x => !/^(cy|wh)/.test(String(x.id))); }

  // zamknij po 2 minutach albo po powrocie na pulpit ramki / tryb zdjęć
  setInterval(() => { if (until && !open()) lock(); }, 5000);
  { const r = window.frRender; window.frRender = function () { if (frView === 'home') until = 0; return r.apply(this, arguments); }; }
  { const s = window.ssShow; if (s) window.ssShow = function () { lock(); return s.apply(this, arguments); }; }
})();
