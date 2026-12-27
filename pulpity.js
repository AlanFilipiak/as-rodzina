// ---------- Ramka: dwa pulpity (przesuwane palcem): najważniejsze na pierwszym, reszta funkcji na drugim ----------
(() => {
  if (!window.FRAME) return;
  let page = 0, edit = false, moved = 0;
  // które funkcje są na pierwszym pulpicie (reszta na drugim) – do zmiany przyciskiem „Ułóż”
  const KEY = 'rd_frp2', DEF = ['zakupy', 'obow', 'tabl', 'dom', 'gry', 'sos'];
  const first = () => { try { return JSON.parse(localStorage.getItem(KEY)) || DEF; } catch (e) { return DEF; } };
  // tablica ogłoszeń: jednorazowo dołóż do własnego układu, jeśli jest miejsce
  try { const L = JSON.parse(localStorage.getItem(KEY)); if (L && !localStorage.getItem('rd_tabl')) { if (!L.includes('tabl') && L.length < 6) localStorage.setItem(KEY, JSON.stringify(L.concat('tabl'))); localStorage.setItem('rd_tabl', '1'); } } catch (e) { }
  try { const L = JSON.parse(localStorage.getItem(KEY)); if (L && !localStorage.getItem('rd_wiad')) { if (!L.includes('wiad') && L.length < 6) localStorage.setItem(KEY, JSON.stringify(L.concat('wiad'))); localStorage.setItem('rd_wiad', '1'); } } catch (e) { }
  const save = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) {} };
  const tile = (id, on, e, col, lab, val, sub) => { const b = document.createElement('button'); b.className = 'k sm'; b.dataset.f = id; b.setAttribute('onclick', on);
    b.innerHTML = `<span class="ic" style="background:${col}33;box-shadow:inset 0 0 0 2px ${col}66">${e}</span><div class="lab">${lab}</div><div class="v thin">${val}</div><div class="lab">${sub}</div>`; return b; };

  // wszystkie funkcje ramki jako kafle (żywe liczby bierzemy z kafli narysowanych przez ramkę)
  function collect(d) {
    const T = {}, IDS = { 'AS RODZINA': 'rodzina', ZAKUPY: 'zakupy', 'OBOWIĄZKI': 'obow', GRY: 'gry', DOM: 'dom' };
    d.querySelectorAll(':scope > button.sm').forEach(b => { const id = IDS[(b.querySelector('.lab') || {}).textContent]; if (id) { b.dataset.f = id; b.style.gridColumn = ''; T[id] = b; } });
    const n = typeof live === 'function' ? live('recipes').length : 0;
    T.przepisy = tile('przepisy', 'rcOpen()', window.asIcon ? asIcon('book') : '📖', '#ff8a5c', 'PRZEPIŚNIK', n || 'Otwórz', n ? 'przepisów · gotujemy' : 'przepisy');
    T.przepisy.classList.add('rcbigt');
    T.spiz = tile('spiz', 'spizOpen()', '🥫', '#35c9b0', 'SPIŻARNIA', live('pantry').length || 'Otwórz', 'co jest w domu');
    { const s = window.jobSum ? jobSum() : { open: 0 }; T.tabl = tile('tabl', "frGo('tabl')", '📌', '#f5b064', 'TABLICA', s.zl ? zl(s.zl) : s.open || 'Ogłoszenia', s.open ? s.open + ' ' + plural(s.open, 'zlecenie', 'zlecenia', 'zleceń') + ' do wzięcia' : 'zlecenia za kasę'); }
    { const u = window.ulSum ? ulSum() : { n: 0, open: [] }; T.ulot = tile('ulot', "frGo('ulot')", '🍕', '#ff8a5c', 'ULOTKI', u.open.length ? 'Zamówienie' : 'Zamów', u.open.length ? esc(u.open[0].name) : u.n ? u.n + ' ' + plural(u.n, 'ulotka', 'ulotki', 'ulotek') : 'menu na telefon'); }
    T.sos = tile('sos', 'frSos()', '🆘', '#ff6b4a', 'SOS', 'Pomoc!', 'wezwij rodziców');
    T.wiad = tile('wiad', "wNew()", '💬', '#7db8ff', 'WIADOMOŚĆ', 'Napisz', 'do mamy i taty');
    T.szuk = tile('szuk', "frGo('szuk')", '📱', '#ff8fa3', 'ZNAJDŹ TELEFON', 'Zadzwoń', 'gdzie on jest?');
    T.czas = tile('czas', "frGo('time')", '⏱️', '#7dff8a', 'CZAS', 'Minutnik', 'odliczanie');
    T.pomoc = tile('pomoc', "frGo('help')", '⛑️', '#ff6b4a', 'POMOC', 'Numery', 'i pierwsza pomoc');
    T.tryb = tile('tryb', 'ssShow(true)', '🖼️', '#9d8cff', 'TRYB RAMKI', 'Zdjęcia', 'włącz teraz');
    if (window.frVoice) T.kartka = tile('kartka', 'frVoice()', '🎤', '#f0c14b', 'KARTKA', 'Powiedz', 'napisze na ekranie');
    T.wifi = tile('wifi', "frGo('wifi')", '📶', '#5aa9ff', 'WI-FI', 'Sieć', 'połączenie');
    T.opcje = tile('opcje', "frGo('opts')", '⚙️', '#9a9ba3', 'OPCJE', 'Ustaw', 'ramkę');
    return T;
  }
  { const r = render; let busy = false; render = function () { const x = r.apply(this, arguments); if (!busy && page === 1 && frView === 'home') { busy = true; window.frRender(); busy = false; } return x; }; }
  window.frPage = n => { menuWk = 0; page = n; edit = false; window.frRender(); };
  window.frLayout = () => { edit = !edit; window.frRender(); };

  const r0 = window.frRender;
  window.frRender = function () {
    const x = r0.apply(this, arguments), f = document.querySelector('#fr'), d = f && f.querySelector('.dash');
    document.documentElement.classList.toggle('frP2', frView === 'home' && page === 1);
    if (frView !== 'home' || !d || d.querySelector('.botr')) return x;
    const T = collect(d), one = first().filter(id => T[id]), rest = Object.keys(T).filter(id => !one.includes(id));
    d.querySelectorAll(':scope > .sm').forEach(e => e.remove());
    d.querySelectorAll('.fmode').forEach(e => e.remove());
    const row = document.createElement('div'); row.className = 'botr'; one.forEach(id => row.appendChild(T[id])); d.appendChild(row);
    if (page === 1) {
      d.style.display = 'none';
      const p2 = document.createElement('div'); p2.className = 'dash2';
      p2.innerHTML = `${edit ? '' : `<div class="apph"><h2>🍲 Jadłospis <small>${fmtD(weekDays(menuWk)[0]).slice(0, 6)} – ${fmtD(weekDays(menuWk)[6]).slice(0, 6)}</small></h2><span><button class="hb" onclick="menuWk--;frRender()">‹</button> <button class="hb" onclick="menuWk++;frRender()">›</button></span></div>${menuGrid(weekDays(menuWk), true)}`}<div class="apph"><h2>${edit ? 'Stuknij, co ma być na pierwszym pulpicie' : 'Funkcje ramki'}</h2><button class="hb" onclick="frLayout()">${edit ? 'Gotowe' : 'Ułóż…'}</button></div><div class="appg"></div>`;
      const g = p2.querySelector('.appg');
      (edit ? Object.keys(T) : rest).forEach(id => {
        const b = T[id];
        if (edit) { const on = one.includes(id); b.classList.toggle('on1', on); b.removeAttribute('onclick'); b.addEventListener('click', () => {
          if (!on && one.length >= 6) return toast('Na pierwszym pulpicie mieści się 6 kafli.');
          save(on ? one.filter(y => y !== id) : one.concat(id)); window.frRender(); }); }
        g.appendChild(b);
      });
      g.style.gridTemplateColumns = `repeat(${Math.max(5, Math.ceil(g.children.length / 2))},minmax(0,1fr))`;   // zawsze dwa rzędy
      d.parentNode.appendChild(p2);
    }
    d.parentNode.insertAdjacentHTML('beforeend', `<div class="dots">${[0, 1].map(i => `<button class="${i === page ? 'on' : ''}" onclick="frPage(${i})" aria-label="Pulpit ${i + 1}"><i></i></button>`).join('')}</div>`);
    return x;
  };

  // przesuwanie palcem (i myszą)
  let s = null;
  const scrollsSideways = e => { for (; e && e.id !== 'fr'; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 10 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
  const start = (t, p) => { s = frView === 'home' && t.closest && t.closest('#fr') && !scrollsSideways(t) ? { x: p.clientX, y: p.clientY, at: Date.now() } : null; };
  const end = p => {
    if (!s) return; const dx = p.clientX - s.x, dy = p.clientY - s.y, ok = Date.now() - s.at < 900; s = null;
    if (!ok || Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const n = Math.max(0, Math.min(1, page + (dx < 0 ? 1 : -1))); if (n === page) return;
    moved = Date.now() + 500; window.frPage(n);
  };
  addEventListener('touchstart', e => start(e.target, e.touches[0]), { passive: true });
  addEventListener('touchend', e => end(e.changedTouches[0]), { passive: true });
  addEventListener('mousedown', e => start(e.target, e));
  addEventListener('mouseup', e => end(e));
  // po przesunięciu nie otwieraj kafla, z którego zaczął się gest
  addEventListener('click', e => { if (moved > Date.now()) { e.stopPropagation(); e.preventDefault(); } }, true);
  // po 2 minutach bez dotyku wracamy na pierwszy pulpit
  let idle; ['touchstart', 'mousedown'].forEach(ev => addEventListener(ev, () => { clearTimeout(idle); idle = setTimeout(() => { if (page && frView === 'home') window.frPage(0); }, 12e4); }, { passive: true }));

  setTimeout(() => { if (frView === 'home') window.frRender(); }, 500);

  document.head.insertAdjacentHTML('beforeend', `<style>
#fr .botr{grid-column:1/-1;display:flex;min-height:0;min-width:0}#fr .botr>.k{flex:1 1 0;min-width:0;margin-left:12px}#fr .botr>.k:first-child{margin-left:0}
#fr .rcbigt{background:linear-gradient(150deg,#4a2e22,#2a2b31 75%);box-shadow:inset 0 0 0 1px rgba(255,138,92,.45)}
#fr .rcbigt .ic{background:rgba(255,138,92,.2);color:#ff8a5c;box-shadow:inset 0 0 0 2px rgba(255,138,92,.4)}#fr .rcbigt .ic svg{width:26px;height:26px}
#fr .dots{display:flex;justify-content:center;flex:none;height:22px;margin-top:-8px}#fr .dots button{border:0;background:none;padding:6px 10px}#fr .dots i{display:block;width:10px;height:10px;border-radius:8px;background:rgba(255,255,255,.3)}#fr .dots .on i{width:30px;background:#7dff8a}
html.frP2 #notes,html.frP2 .note{display:none!important}
.dash2{flex:1;min-height:0;overflow:hidden;padding:10px 20px 4px;display:flex;flex-direction:column}.apph{display:flex;align-items:center;justify-content:space-between;padding-right:150px;flex:none}.apph h2{margin:2px 0 8px;font-size:clamp(18px,3.6vh,30px)}
.appg{display:grid;flex:1;min-height:0;grid-template-rows:repeat(2,minmax(0,1fr));grid-gap:10px}
#fr .appg>.k.sm{min-height:0;min-width:0;overflow:hidden;padding:8px 14px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}#fr .appg .ic{width:clamp(26px,5vh,46px);height:clamp(26px,5vh,46px);font-size:clamp(14px,2.7vh,24px);flex:none;margin-bottom:2px}#fr .appg .v{font-size:clamp(18px,4.2vh,40px);line-height:1.15;margin:0;white-space:nowrap}#fr .appg .lab{font-size:clamp(10px,1.9vh,15px);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin:0}
.dash2 .jg{margin-bottom:8px;flex:none}.dash2 .wide .jc{min-height:clamp(44px,8.5vh,84px)}.dash2 .wide .jc button{font-size:clamp(12px,2.2vh,17px)}.dash2 .wide .jc button.empty{font-size:clamp(16px,3vh,26px)}.dash2 .wide .jc button.more{font-size:12px}.apph small{font-size:18px;opacity:.6;font-weight:400}
#fr .appg>.k.sm{margin:0}.appg>.k.on1{box-shadow:inset 0 0 0 3px #7dff8a!important}
@media (orientation:portrait){#fr .botr{flex-wrap:wrap}#fr .botr>.k{flex:1 1 30%;margin:0 0 12px 12px}}
</style>`);
})();
