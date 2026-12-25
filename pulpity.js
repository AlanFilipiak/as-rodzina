// ---------- Ramka: dwa pulpity (przesuwane palcem) i duży kafel Przepiśnika ----------
(() => {
  if (!window.FRAME) return;
  let page = 0, edit = false, APPS = null, moved = 0;
  const KEY = 'rd_frapps';
  const chosen = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) {} };
  const can = () => !!(N && N.appsList);
  function apps() { if (!APPS && can()) { try { APPS = JSON.parse(N.appsList()); } catch (e) { APPS = []; } } return APPS || []; }

  function page2() {
    const L = chosen(), all = L.length ? apps() : [];
    const tiles = L.map(p => all.find(a => a.p === p)).filter(Boolean).map(a => `<button class="k apk" onclick="frApp('${a.p}')"><img src="${a.i}" alt=""><span>${esc(a.n)}</span>${edit ? '<em>✕</em>' : ''}</button>`).join('');
    return `<div class="dash2"><div class="apph"><h2>Aplikacje</h2>${L.length ? `<button class="hb" onclick="frAppEdit()">${edit ? 'Gotowe' : 'Usuń…'}</button>` : ''}</div>
      <div class="appg">${tiles}<button class="k apk add" onclick="frAppPick()"><b>＋</b><span>Dodaj aplikację</span></button></div></div>`;
  }
  window.frApp = p => { if (moved > Date.now()) return; if (edit) { save(chosen().filter(x => x !== p)); return window.frRender(); } page = 0; setTimeout(() => window.frRender(), 800); N.appOpen(p); };
  window.frAppEdit = () => { edit = !edit; window.frRender(); };
  window.frAppPick = () => {
    if (!can()) return toast('Dodawanie aplikacji działa w AS Ramka na ramce (zainstaluj nową wersję).');
    APPS = null; const L = chosen(), list = apps().slice().sort((a, b) => a.n.localeCompare(b.n, 'pl'));
    sheet(`<h2>Które aplikacje dodać?</h2><div class="appg pick">${list.map(a => `<button class="apk${L.includes(a.p) ? ' on' : ''}" onclick="frAppTog(this,'${a.p}')"><img src="${a.i}" alt=""><span>${esc(a.n)}</span></button>`).join('')}</div><button class="b pri" style="width:100%;margin-top:10px" onclick="closeSheet();frRender()">Gotowe</button>`);
  };
  window.frAppTog = (el, p) => { const L = chosen(), i = L.indexOf(p); if (i < 0) L.push(p); else L.splice(i, 1); save(L); el.classList.toggle('on', i < 0); };
  window.frPage = n => { page = n; edit = false; window.frRender(); };

  const r0 = window.frRender;
  window.frRender = function () {
    const x = r0.apply(this, arguments), f = document.querySelector('#fr'), d = f && f.querySelector('.dash');
    document.documentElement.classList.toggle('frP2', frView === 'home' && page === 1);
    if (frView !== 'home' || !d) return x;
    // dolny rząd: równe kafle + Przepiśnik
    if (!d.querySelector('.botr')) {
      const sm = [...d.querySelectorAll(':scope > .sm')], row = document.createElement('div'); row.className = 'botr';
      sm.forEach(e => { e.style.gridColumn = ''; row.appendChild(e); });
      const n = (typeof live === 'function' ? live('recipes').length : 0);
      const b = document.createElement('button'); b.className = 'k sm rcbigt'; b.setAttribute('onclick', 'rcOpen()');
      b.innerHTML = `<span class="ic">${window.asIcon ? asIcon('book') : '📖'}</span><div class="lab">PRZEPIŚNIK</div><div class="v thin">${n || 'Otwórz'}</div><div class="lab">${n ? 'przepisów · gotujemy' : 'przepisy'}</div>`;
      row.insertBefore(b, row.querySelector('.duo'));
      d.appendChild(row);
      const old = d.querySelector('.rcf0'); if (old) old.remove();
    }
    if (page === 1) { d.style.display = 'none'; d.insertAdjacentHTML('afterend', page2()); }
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
.dash2{flex:1;min-height:0;overflow:auto;padding:14px 20px}.apph{display:flex;align-items:center;justify-content:space-between;padding-right:150px}.apph h2{margin:4px 0 14px;font-size:30px}
.appg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));grid-gap:14px}
.appg .apk{position:relative;display:flex!important;flex-direction:column;align-items:center;justify-content:center;min-height:170px;text-align:center!important;font:inherit;font-size:20px;color:inherit}
.appg .apk img{width:80px;height:80px;margin-bottom:10px}.appg .apk b{font-size:56px;font-weight:300;line-height:1}
.appg .apk em{position:absolute;top:8px;right:12px;font-style:normal;color:#ff6b4a;font-size:26px}.appg .add{border:2px dashed #55565e!important}
.appg.pick{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));max-height:55vh;overflow:auto}.appg.pick .apk{min-height:130px;font-size:15px;border:2px solid var(--ln);border-radius:18px;background:var(--chip)}.appg.pick .apk img{width:56px;height:56px}.appg.pick .apk.on{border-color:#7dff8a;background:rgba(125,255,138,.14)}
@media (orientation:portrait){#fr .botr{flex-wrap:wrap}#fr .botr>.k{flex:1 1 30%;margin:0 0 12px 12px}}
</style>`);
})();
