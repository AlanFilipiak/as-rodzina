// ========== AS Ramka – ekran ramki (FotoCube 15,6") + obowiązki z punktami (też w AS Rodzina) ==========
window.FRAME = /[?&]ramka=1/.test(location.search) || !!(N && N.isFrame && N.isFrame());

// ---------- obowiązki, punkty, nagrody (wspólne dla telefonu i ramki) ----------
// chores: {name, who: id dziecka/osoby | 'adults' | 'all', pts, rep: 'daily'|'week'|'once', days:[1..7], date, ico}
// done: {chore, who, date, pts}   rewards: {name, cost, ico}   claims: {reward, who, date, cost}
const CH_ICO = ['🧹', '🛏️', '🍽️', '🧺', '🐶', '🪴', '🗑️', '📚', '🦷', '🧸', '👕', '🚿', '🛒', '🍳', '🚗', '⭐'];
const RDOW = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const rDow = d => (toDate(d).getDay() + 6) % 7 + 1;   // 1 = poniedziałek
const isAdult = k => k.adult || (ageOf(k.birth) || { y: 0 }).y >= 18;
function whoName(w) { return w === 'all' ? 'Wspólne' : w === 'adults' ? 'Dorośli' : kidName(w); }
function choresFor(day) {
  const dw = rDow(day);
  return live('chores').filter(c => c.rep === 'once' ? c.date === day : c.rep === 'week' ? (c.days || []).includes(dw) : true);
}
const doneOf = (cid, day) => live('done').filter(x => x.chore === cid && x.date === day);
// kary: zadanie z godziną „do” niewykonane na czas → minus punkty (liczone, nie zapisywane – bez dubli)
function pens(id, fromDay) {
  const now = new Date(), td = today(), nm = now.getHours() * 60 + now.getMinutes(); let p = 0;
  live('chores').filter(c => c.due && +c.pen && c.who === id).forEach(c => {
    const d = new Date(); d.setDate(d.getDate() - 30); let st = dstr(d); if (c.from && c.from > st) st = c.from; if (fromDay && fromDay > st) st = fromDay;
    for (let x = toDate(st); dstr(x) <= td; x.setDate(x.getDate() + 1)) { const ds = dstr(x);
      if (ds === td) { const [h, m] = c.due.split(':').map(Number); if (nm < h * 60 + m) continue; }
      if (!choresFor(ds).some(y => y.id === c.id)) continue;
      if (!doneOf(c.id, ds).length) p += +c.pen; }
  });
  return p;
}
function overdue(c, day) { if (!c.due || day !== today() || doneOf(c.id, day).length) return false; const n = new Date(), [h, m] = c.due.split(':').map(Number); return n.getHours() * 60 + n.getMinutes() >= h * 60 + m; }
function points(id) {
  return -pens(id) + live('done').filter(x => x.who === id).reduce((a, x) => a + (+x.pts || 0), 0) - live('claims').filter(x => x.who === id).reduce((a, x) => a + (+x.cost || 0), 0);
}
function weekPts(id) { const t = new Date(); t.setDate(t.getDate() - 6); const f = dstr(t); return live('done').filter(x => x.who === id && x.date >= f).reduce((a, x) => a + (+x.pts || 0), 0) - pens(id, f); }
function streak(id) {   // ile dni z rzędu ktoś coś odhaczył
  let n = 0; const d = new Date(); if (!live('done').some(x => x.who === id && x.date === dstr(d))) d.setDate(d.getDate() - 1);
  while (live('done').some(x => x.who === id && x.date === dstr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function tickChore(cid, day) {
  const c = byId('chores', cid); if (!c) return;
  const ds = doneOf(cid, day);
  const finish = who => {
    const mine = ds.find(x => x.who === who);
    if (mine) { del('done', mine.id); toast('Cofnięto'); }
    else { put('done', { chore: cid, who, date: day, pts: +c.pts || 1 }); cheer(who, +c.pts || 1); }
    refreshAll();
  };
  if (c.who === 'all' || c.who === 'adults') {
    if (ds.length && c.who === 'adults') return finish(ds[0].who);
    pickPerson('Kto zrobił: ' + c.name + '?', finish);
  } else finish(c.who);
}
function cheer(who, pts) {
  const e = document.createElement('div'); e.className = 'cheer';
  e.innerHTML = `<b>+${pts} ⭐</b><span>Brawo, ${esc(kidName(who))}!</span>`;
  for (let i = 0; i < 18; i++) e.innerHTML += `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s;background:hsl(${Math.random() * 360},80%,60%)"></i>`;
  document.body.appendChild(e); setTimeout(() => e.remove(), 2200);
}
function choreDlg(id) {
  const c = id ? byId('chores', id) : { rep: 'daily', pts: 1, who: 'all', days: [], ico: '⭐' };
  const ppl = [['all', 'Wspólne (ktokolwiek)'], ['adults', 'Dorośli']].concat(kids().map(k => [k.id, k.name]));
  sheet(`<h2>${id ? 'Edytuj' : 'Nowe'} zadanie</h2>
  <div class="icos">${CH_ICO.map(i => `<button class="ico${c.ico === i ? ' on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
  <label>Co trzeba zrobić<input id="cN" value="${esc(c.name || '')}" placeholder="np. Pościel łóżko"></label>
  <label>Dla kogo<select id="cW">${ppl.map(p => `<option value="${p[0]}"${c.who === p[0] ? ' selected' : ''}>${esc(p[1])}</option>`).join('')}</select></label>
  <div class="row2" style="justify-content:flex-start"><label style="flex:1">Do godziny (opcjonalnie)<input id="cT" type="time" value="${c.due || ''}"></label><label style="flex:1;margin-left:10px">Kara za brak ⭐<input id="cX" type="number" min="0" max="50" value="${c.pen || 0}"></label></div>
  <label>Punkty ⭐<input id="cP" type="number" min="0" max="100" value="${c.pts}"></label>
  <label>Kiedy<select id="cR"><option value="daily"${c.rep === 'daily' ? ' selected' : ''}>Codziennie</option><option value="week"${c.rep === 'week' ? ' selected' : ''}>W wybrane dni</option><option value="once"${c.rep === 'once' ? ' selected' : ''}>Jednorazowo</option></select></label>
  <div id="cDays" class="days">${RDOW.map((d, i) => `<button class="chip${(c.days || []).includes(i + 1) ? ' on' : ''}" data-d="${i + 1}">${d}</button>`).join('')}</div>
  <label id="cDt">Dzień<input id="cD" type="date" value="${c.date || today()}"></label>
  <div class="row2">${id ? `<button class="b danger" id="cDel">Usuń</button>` : ''}<button class="b pri" id="cOk">Zapisz</button></div>`);
  let ico = c.ico || '⭐', days = (c.days || []).slice();
  const vis = () => { $('#cDays').style.display = $('#cR').value === 'week' ? '' : 'none'; $('#cDt').style.display = $('#cR').value === 'once' ? '' : 'none'; };
  vis(); $('#cR').onchange = vis;
  $$('#sheet .ico').forEach(b => b.onclick = () => { ico = b.dataset.i; $$('#sheet .ico').forEach(x => x.classList.toggle('on', x === b)); });
  $$('#cDays .chip').forEach(b => b.onclick = e => { e.stopPropagation(); const d = +b.dataset.d; days = days.includes(d) ? days.filter(x => x !== d) : days.concat(d); b.classList.toggle('on', days.includes(d)); });
  if (id) $('#cDel').onclick = () => { del('chores', id); closeSheet(); refreshAll(); };
  $('#cOk').onclick = () => {
    const name = $('#cN').value.trim(); if (!name) return toast('Wpisz nazwę');
    put('chores', Object.assign(c, { name, ico, who: $('#cW').value, pts: +$('#cP').value || 0, rep: $('#cR').value, days, date: $('#cD').value, due: $('#cT').value, pen: +$('#cX').value || 0, from: c.from || today() }));
    closeSheet(); refreshAll();
  };
}
function rewardDlg(id) {
  const r = id ? byId('rewards', id) : { cost: 20, ico: '🎁' };
  sheet(`<h2>${id ? 'Edytuj' : 'Nowa'} nagroda</h2>
  <div class="icos">${['🎁', '🍦', '🎮', '📺', '🍕', '🎬', '🧸', '🚲', '🏊', '💰', '🌙', '🎨'].map(i => `<button class="ico${r.ico === i ? ' on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
  <label>Nagroda<input id="rN" value="${esc(r.name || '')}" placeholder="np. 30 min bajki, lody, wyjście na basen"></label>
  <label>Koszt ⭐<input id="rC" type="number" min="1" value="${r.cost}"></label>
  <div class="row2">${id ? `<button class="b danger" id="rDel">Usuń</button>` : ''}<button class="b pri" id="rOk">Zapisz</button></div>`);
  let ico = r.ico || '🎁';
  $$('#sheet .ico').forEach(b => b.onclick = () => { ico = b.dataset.i; $$('#sheet .ico').forEach(x => x.classList.toggle('on', x === b)); });
  if (id) $('#rDel').onclick = () => { del('rewards', id); closeSheet(); refreshAll(); };
  $('#rOk').onclick = () => { const name = $('#rN').value.trim(); if (!name) return toast('Wpisz nagrodę'); put('rewards', Object.assign(r, { name, ico, cost: +$('#rC').value || 1 })); closeSheet(); refreshAll(); };
}
function claimReward(id) {
  const r = byId('rewards', id);
  pickPerson('Kto odbiera: ' + r.name + '?', who => {
    const p = points(who); if (p < r.cost) return toast(`${kidName(who)} ma ${p} ⭐ – brakuje ${r.cost - p}`);
    put('claims', { reward: id, who, date: today(), cost: r.cost }); cheer(who, -r.cost); toast(`🎁 ${kidName(who)}: ${r.name}`); refreshAll();
  });
}
// tablica dnia: kolumny osób + Dorośli + Wspólne
function choreBoard(day, big) {
  const list = choresFor(day), ks = kids();
  const cols = ks.filter(k => !isAdult(k)).map(k => [k.id, k.name]).concat([['adults', 'Dorośli'], ['all', 'Wspólne']]);
  const ch = c => { const ds = doneOf(c.id, day), ok = ds.length > 0;
    return `<button class="chore${ok ? ' ok' : ''}${!ok && overdue(c, day) ? ' late' : ''}" onclick="tickChore('${c.id}','${day}')" oncontextmenu="choreDlg('${c.id}');return false"><i>${c.ico || '⭐'}</i><span>${esc(c.name)}${ok && (c.who === 'all' || c.who === 'adults') ? `<small>${esc(ds.map(x => kidName(x.who)).join(', '))}</small>` : ''}</span><b>${ok ? '✓' : overdue(c, day) ? '−' + (c.pen || 0) : '+' + (c.pts || 0)}</b>${!ok && c.due ? `<small class="due${overdue(c, day) ? ' late' : ''}">⏰ ${c.due}</small>` : ''}</button>`; };
  let h = `<div class="board${big ? ' bigb' : ''}">`;
  cols.forEach(([id, nm]) => {
    const mine = list.filter(c => c.who === id); const done = mine.filter(c => doneOf(c.id, day).length).length;
    const pts = id === 'adults' || id === 'all' ? '' : `<em>${points(id)} ⭐${streak(id) > 1 ? ' · 🔥' + streak(id) : ''}</em>`;
    h += `<div class="bcol"><h3>${esc(nm)} ${pts}</h3>${mine.length ? `<div class="cbar"><i style="width:${Math.round(done / mine.length * 100)}%"></i></div>` : ''}${mine.map(ch).join('') || '<p class="mut">—</p>'}</div>`;
  });
  return h + '</div>';
}
PAGES.chores = {
  title: () => 'Obowiązki i nagrody',
  r: () => {
    const ks = kids();
    let h = `<div class="card"><div class="rowb"><h2>Dziś</h2><button class="b pri" onclick="choreDlg()">＋ Zadanie</button></div>${choreBoard(today())}<p class="mut">Dotknij, by odhaczyć (drugi raz – cofnij). Przytrzymaj, by edytować.</p></div>`;
    h += `<div class="card"><h2>⭐ Punkty</h2>${ks.map(k => `<div class="prow" onclick="openP({t:'kidp',id:'${k.id}'})"><b>${avatar(k, 30)} ${esc(k.name)} ›</b><span>${points(k.id)} ⭐</span><small class="mut">ten tydzień +${weekPts(k.id)}${streak(k.id) > 1 ? ' · 🔥 ' + streak(k.id) + ' dni z rzędu' : ''}</small></div>`).join('')}</div>`;
    h += `<div class="card"><div class="rowb"><h2>🎁 Nagrody</h2><button class="b" onclick="rewardDlg()">＋ Nagroda</button></div>${live('rewards').sort((a, b) => a.cost - b.cost).map(r => `<div class="prow"><b>${r.ico || '🎁'} ${esc(r.name)}</b><span>${r.cost} ⭐</span><button class="b sm pri" onclick="claimReward('${r.id}')">Odbierz</button><button class="b sm" onclick="rewardDlg('${r.id}')">✎</button></div>`).join('') || '<p class="mut">Dodaj nagrody, na które dzieci zbierają gwiazdki.</p>'}</div>`;
    h += `<div class="card"><h2>Wszystkie zadania</h2>${live('chores').map(c => `<div class="prow" onclick="choreDlg('${c.id}')"><b>${c.ico || '⭐'} ${esc(c.name)}</b><span>${esc(whoName(c.who))}</span><small class="mut">${c.rep === 'daily' ? 'codziennie' : c.rep === 'week' ? (c.days || []).map(d => RDOW[d - 1]).join(' ') : c.date} · ${c.pts} ⭐</small></div>`).join('') || '<p class="mut">Brak zadań.</p>'}</div>`;
    return h;
  }
};
{ const vm0 = vMore; vMore = function () { return `<div class="card"><button class="b pri" style="width:100%" onclick="openP({t:'chores'})">⭐ Obowiązki, punkty i nagrody</button></div>` + vm0(); }; }
function refreshAll() { if (window.FRAME && frView) frRender(); else render(); }

// ---------- style wspólne ----------
document.head.insertAdjacentHTML('beforeend', `<style>
.icos{display:grid;grid-template-columns:repeat(8,1fr);grid-gap:6px;margin:6px 0}.ico{font-size:22px;padding:6px;border-radius:10px;border:2px solid transparent;background:var(--chip)}.ico.on{border-color:var(--pri)}
.days{margin:4px 0}.days .chip{margin:0 4px 4px 0}
.board{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));grid-gap:10px;margin:8px 0}
.bcol{background:var(--chip);border-radius:14px;padding:8px}.bcol h3{margin:2px 2px 6px;font-size:15px;display:flex;justify-content:space-between}.bcol h3 em{font-style:normal;color:var(--warn)}
.cbar{height:6px;border-radius:3px;background:var(--ln);margin:0 2px 6px;overflow:hidden}.cbar i{display:block;height:100%;background:var(--ok);transition:width .4s}
.chore{display:flex;align-items:center;width:100%;text-align:left;background:var(--card);border:0;border-radius:12px;padding:8px;margin-bottom:6px;color:var(--tx);font:inherit}
.chore i{font-style:normal;font-size:20px;margin-right:8px}.chore span{flex:1}.chore small{display:block;color:var(--mut);font-size:11px}.chore b{color:var(--pri);margin-left:6px}
.chore.late{box-shadow:inset 0 0 0 2px #ff6b4a}.chore .due{margin-left:6px;color:var(--mut);font-size:12px;white-space:nowrap}.chore .due.late{color:#ff6b4a;font-weight:700}.chore.ok{opacity:.6}.chore.ok span{text-decoration:line-through}.chore.ok b{color:var(--ok)}
.board.bigb .chore{padding:14px 12px;font-size:19px}.board.bigb .chore i{font-size:28px}.board.bigb .bcol h3{font-size:20px}
.prow{display:flex;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--ln)}.prow b{flex:1}.prow span{margin:0 10px;font-weight:700;color:var(--warn)}.prow small{width:100%}.prow .b{margin-left:6px}
.rowb{display:flex;justify-content:space-between;align-items:center}.row2{display:flex;justify-content:flex-end;margin-top:10px}.row2 .b{margin-left:8px}
.cheer{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:chf 2.2s forwards}
.cheer b{font-size:72px;color:#f59e0b;text-shadow:0 4px 20px #0006}.cheer span{font-size:28px;font-weight:700;color:#fff;text-shadow:0 2px 10px #000}
.cheer i{position:absolute;top:-20px;width:12px;height:18px;border-radius:3px;animation:conf 2s linear forwards}
@keyframes conf{to{transform:translateY(110vh) rotate(720deg)}}@keyframes chf{0%{opacity:0;transform:scale(.6)}15%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0}}
</style>`);

// =================== tryb RAMKI ===================
let frView = null;
if (window.FRAME) {
  document.documentElement.classList.add('ramka');
  S.rCity = S.rCity || { n: 'Giżycko', lat: 54.0383, lon: 21.7666 };
  if (!S.me) S.me = 'Ramka';
  if (!S.rDrive) S.rDrive = 'https://drive.google.com/drive/folders/1C1fXvBjt7fvFrzc3Wj2LGArtEsvJEZti';   // folder zdjęć rodziny (domyślny)
  if (S.rIdle == null) S.rIdle = 5;          // minut bez dotyku → wygaszacz
  if (S.rSlide == null) S.rSlide = 12;       // sekund na zdjęcie
  if (!S.rOff) S.rOff = { on: true, from: '00:00', to: '06:30' };
  if (S.rOff.from === '22:30' && !S.rOffMig) { S.rOff.from = '00:00'; S.rOffMig = 1; }
  if (!S.rCals) S.rCals = [];                // [{id,name,color,on}]
  saveAll();

  // --- Chromium 83 (WebView ramki) nie zna „gap” we flexie: dokładamy marginesy ---
  (function flexGapShim() {
    const t = document.createElement('div'); t.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute';
    t.innerHTML = '<div></div><div></div>'; document.body.appendChild(t); const ok = t.scrollHeight === 1; t.remove(); if (ok) return;
    let css = '';
    for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; }
      for (const r of rs) { const st = r.style; if (!st || !r.selectorText) continue;
        const disp = st.display, g = st.getPropertyValue('gap') || st.getPropertyValue('column-gap') || st.getPropertyValue('row-gap'); if (!g || !/flex/.test(disp || '')) continue;
        const gg = g.split(' '), rg = gg[0], cg = gg[1] || gg[0];
        const col = /column/.test(st.flexDirection || ''), wrap = /wrap/.test(st.flexWrap || st.flexFlow || '');
        css += r.selectorText.split(',').map(s => s + '>*:not(:last-child)').join(',') + `{${col ? 'margin-bottom:' + rg : 'margin-right:' + cg}}`;
        if (wrap && !col) css += r.selectorText.split(',').map(s => s + '>*').join(',') + `{margin-bottom:${rg}}`;
      } }
    document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
  })();

  document.head.insertAdjacentHTML('beforeend', `<style>
html.ramka{font-size:18px}
html.ramka.frOn #ov{align-items:center;background:#000a}
html.ramka.frOn #sheet{--card:#1b1c20;--tx:#f2f2f4;--mut:#9a9ba3;--chip:#2a2b31;--ln:#33343b;--bg:#2a2b31;background:#1b1c20;color:#f2f2f4;border-radius:28px;max-width:980px;padding:24px 28px;box-shadow:0 20px 60px #000a}
html.ramka.frOn #sheet input,html.ramka.frOn #sheet select,html.ramka.frOn #sheet textarea{background:#2a2b31;color:#f2f2f4;border-color:#3a3b42}html.ramka.frOn #sheet{font-size:20px}html.ramka.frOn #sheet h2{font-size:28px}html.ramka.frOn #sheet input,html.ramka.frOn #sheet select{font-size:22px;padding:12px 14px}html.ramka.frOn #sheet .b{font-size:20px;padding:12px 18px}
html.ramka.frOn #sheet .b{background:#2a2b31;color:#f2f2f4}html.ramka.frOn #sheet .b.pri{background:#2f7d4f;color:#fff}html.ramka.frOn #sheet h2{color:#f2f2f4}
.pk2{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-gap:14px;margin:10px 0}
.pkb{border:0;border-radius:22px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:16px 8px;display:flex;flex-direction:column;align-items:center;position:relative}.pkb b{font-size:20px;font-weight:500;margin-top:8px}
.pkb.sel{box-shadow:inset 0 0 0 3px #7dff8a;background:#253128}.pkb.sel::after{content:'✓';position:absolute;top:8px;right:12px;color:#7dff8a;font-size:24px;font-weight:900}

#frBg{position:fixed;top:0;left:0;right:0;bottom:0;z-index:29;background:linear-gradient(135deg,#202734,#121317 60%,#2a1f26);overflow:hidden}#frBg img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;filter:blur(36px) brightness(.55);transform:scale(1.15);opacity:0;transition:opacity 2s}#frBg img.on{opacity:1}
#fr{background:rgba(27,28,32,.82)!important}#fr .thin{font-family:Roboto,'Segoe UI',sans-serif;font-weight:300;letter-spacing:-1px}
#fr .dash{flex:1;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:1.15fr 1fr .78fr;grid-gap:12px;padding:14px;min-height:0}
#fr .k{background:#2a2b31;border-radius:22px;padding:18px 20px;color:#f2f2f4;border:0;font:inherit;text-align:left;overflow:hidden;min-height:0;display:block}
#fr .lab{color:#9a9ba3;font-size:15px;letter-spacing:.3px}#fr .t2{font-size:24px;margin:2px 0 4px}
#fr .wxk{grid-column:1/3}#fr .wxk .row{display:flex;align-items:center;justify-content:space-between}#fr .xl{font-size:110px;line-height:1}#fr .wi{font-size:70px}
#fr .fc{display:flex;margin-top:12px}#fr .fc>div{flex:1;text-align:center}#fr .fc b{display:block;font-size:30px;font-weight:400}#fr .fc span{font-size:17px}#fr .fc i{font-style:normal;color:#9a9ba3;margin-left:6px}
#fr .clkk{grid-column:3/6;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
#fr .clkk .clk{font-family:Roboto,sans-serif;font-weight:300;color:#7dff8a;text-shadow:0 0 18px rgba(125,255,138,.45);font-size:calc(190px * var(--clk));line-height:1;letter-spacing:-4px}
#fr .amb{color:#f5b544;font-size:30px;margin-top:8px}
#fr .calk{grid-column:6/7;grid-row:1/3}#fr .dh2{margin:10px 0 4px;text-transform:uppercase;font-size:13px}#fr .ev2{display:flex;align-items:flex-start;font-size:16px;padding:3px 0}#fr .ev2 i{width:4px;align-self:stretch;border-radius:2px;margin-right:8px;flex:none}#fr .ev2 b{font-weight:400;color:#9a9ba3;width:48px;flex:none}
#fr .pplk{grid-column:1/6;display:flex;align-items:center;justify-content:space-around;padding:10px}
#fr .pp{border:0;background:none;color:#f2f2f4;font:inherit;display:flex;flex-direction:column;align-items:center;flex:1}#fr .pp .av{box-shadow:0 0 0 3px #3a3b42;margin-bottom:6px}#fr .pp b{font-size:22px;font-weight:500}
#fr .pb{width:70%;height:5px;border-radius:3px;background:#3a3b42;margin-top:6px;overflow:hidden}#fr .pb i{display:block;height:100%;background:#7dff8a}
#fr .sm{display:flex;flex-direction:column;justify-content:space-between}#fr .sm .v{font-size:44px;line-height:1.1}#fr .sm .lab:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fr .ic{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:50%;font-size:24px;margin-bottom:4px}
#fr .duo{display:grid;grid-template-columns:1fr 1fr;grid-gap:8px;padding:12px}#fr .duo.q4{grid-template-rows:1fr 1fr;padding:10px}#fr .duo.q4 .ic{width:38px;height:38px;font-size:20px;margin-bottom:2px}#fr .duo.q4 .lab{font-size:13px}#fr .duo button{border:0;border-radius:16px;background:#33343b;color:#f2f2f4;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center}
@media (orientation:portrait){#fr .dash{grid-template-columns:repeat(3,1fr);grid-template-rows:auto auto 1fr auto auto}#fr .wxk{grid-column:1/2}#fr .clkk{grid-column:2/4}#fr .calk{grid-column:1/4;grid-row:auto}#fr .pplk{grid-column:1/4;flex-wrap:wrap}#fr .clkk .clk{font-size:calc(120px * var(--clk))}#fr .xl{font-size:80px}}
html.ramka #ov{z-index:50}html.ramka #toast{z-index:95}
#fr{position:fixed;top:0;left:0;right:0;bottom:0;z-index:30;background:transparent;--card:#2a2b31;--tx:#f2f2f4;--mut:#9a9ba3;--chip:#33343b;--ln:#3a3b42;--bg:#1b1c20;color:var(--tx);display:flex;flex-direction:column;overflow:hidden}
#fr .top{display:flex;align-items:center;padding:14px 26px 8px}
#fr{--clk:1}#fr .clk{font-size:calc(74px * var(--clk));font-weight:800;letter-spacing:-2px;line-height:1}#fr .dte{margin-left:18px;font-size:calc(22px * var(--clk));line-height:1.25}#fr .dte b{display:block;font-size:26px;text-transform:capitalize}
#fr .wx{margin-left:auto;display:flex;align-items:center}#fr .wx .now{font-size:46px;font-weight:700;margin-right:18px}#fr .wx .now i{font-style:normal;margin-right:6px}
#fr .wd{text-align:center;margin-left:14px;font-size:15px;color:var(--mut)}#fr .wd b{display:block;font-size:24px}#fr .wd span{color:var(--tx);font-weight:600}
#fr .bday{margin:0 26px 8px;padding:12px 20px;border-radius:18px;background:linear-gradient(90deg,#f59e0b,#ef6c5a,#a855f7);color:#fff;font-size:26px;font-weight:800;display:flex;align-items:center}
#fr .bday small{font-size:17px;font-weight:600;margin-left:auto;opacity:.9}
#fr .soon{margin:0 26px 8px;color:var(--mut);font-size:17px}
#fr .homeOLD{flex:1;display:grid;grid-template-columns:1.25fr 1fr 1fr;grid-template-rows:1fr 1.15fr .62fr;grid-gap:16px;padding:8px 26px 22px;min-height:0}
#fr .tile{border:0;border-radius:24px;background:var(--card);color:var(--tx);box-shadow:0 2px 10px #0001;padding:18px 20px;text-align:left;font:inherit;display:flex;flex-direction:column;overflow:hidden;min-height:0}
#fr .tile h2{margin:0 0 8px;font-size:26px;display:flex;align-items:center}#fr .tile h2 i{font-style:normal;font-size:34px;margin-right:10px}
#fr .tile.cal{grid-row:1/4}#fr .tile.pl{grid-column:2/4}#fr .tile.pl .board{margin:4px 0 0}#fr .tile.pl .chore{padding:6px 8px;font-size:16px}#fr .tile .sub{color:var(--mut);font-size:17px}
#fr .tile.c1{background:linear-gradient(135deg,#1e4d78,#2b7a9e);color:#fff}#fr .tile.c2{background:linear-gradient(135deg,#dc2626,#ef6c5a);color:#fff}#fr .tile.c3{background:linear-gradient(135deg,#16a34a,#0d9488);color:#fff}
#fr .tile.pl .bcol{background:#ffffff26}#fr .tile.pl .bcol h3{color:#fff}#fr .tile.pl .bcol h3 em{color:#fde68a}#fr .tile.c1 .sub,#fr .tile.c2 .sub,#fr .tile.c3 .sub{color:#fffd}
#fr .ev{display:flex;padding:7px 0;border-bottom:1px solid var(--ln);font-size:18px}#fr .ev b{width:74px;flex:none;color:var(--mut);font-weight:600}#fr .ev i{width:6px;border-radius:3px;margin-right:10px;flex:none}
#fr .dh{margin:10px 0 2px;font-weight:800;font-size:16px;color:var(--pri);text-transform:capitalize}
#fr .sosb{margin-left:26px;width:84px;height:84px;border-radius:50%;border:4px solid #fff;background:#dc2626;color:#fff;font:inherit;font-size:24px;font-weight:900;box-shadow:0 4px 16px #dc262688;align-self:center}#fr .ppl{display:flex;margin-left:22px}#fr .ppl button{border:0;background:none;color:var(--tx);font:inherit;font-size:15px;font-weight:700;margin-right:14px;display:flex;flex-direction:column;align-items:center;position:relative}#fr .ppl .av{border:3px solid var(--card);box-shadow:0 3px 12px #0003;margin-bottom:3px}#fr .ppl em{position:absolute;top:0;right:-6px;font-style:normal;background:#f59e0b;color:#fff;border-radius:10px;padding:1px 6px;font-size:12px}
#fr .pgrid{grid-template-columns:1fr 1fr;grid-gap:16px}#fr .pbox{padding:16px 20px;font-size:19px}#fr .pbox h3{font-size:22px}#fr .lgrid{font-size:17px}#fr .phead h2{font-size:40px}#fr .phead .pts{font-size:22px}#fr .pbox .chore{padding:12px;font-size:19px}
#fr .ppl2{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));grid-gap:14px;padding:4px 26px 14px}
#fr .pc{border:0;border-radius:24px;background:var(--card);color:var(--tx);font:inherit;padding:12px 8px;display:flex;flex-direction:column;align-items:center;box-shadow:0 2px 10px #0002}
#fr .pc .av{margin-bottom:6px;box-shadow:0 3px 12px #0003}#fr .pc b{font-size:24px}#fr .pc .pts{color:#f59e0b;font-weight:800;font-size:20px}#fr .pc small{color:var(--mut);font-size:14px}#fr .pc .cbar{width:80%;margin:6px 0 2px}#fr .pc.ad b{font-size:19px}
#fr .home2{flex:1;display:grid;grid-template-columns:1.3fr 1fr 1fr;grid-gap:16px;padding:0 26px 22px;min-height:0}
#fr .home2 .cal{grid-row:auto}#fr .tile.c4{background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff}#fr .tile.c4 .sub{color:#fffd}#fr .home2 .side{display:grid;grid-template-rows:1fr 1fr 1fr 1fr;grid-gap:16px;min-height:0}#fr .home2 .big{font-size:64px;font-weight:900;line-height:1.1}
#fr .cnt{margin-left:auto;background:var(--acc);color:#fff;border-radius:14px;padding:0 10px;font-size:20px}
#fr .gear{margin-left:12px;width:64px;height:64px;border-radius:50%;border:0;background:var(--chip);font-size:30px;align-self:center}
#fr .sosb{margin-left:22px!important}
@media (orientation:portrait){#fr .top{flex-wrap:wrap}#fr .wx{margin-left:0;width:100%;order:5;margin-top:8px}#fr .ppl2{grid-template-columns:repeat(3,1fr)}
 #fr .home2{grid-template-columns:1fr 1fr;grid-template-rows:1.4fr 1fr}#fr .home2 .cal{grid-column:1/3}#fr .home2 .side{grid-template-rows:none}}
#fr .fcube{margin-left:10px;align-self:center;width:54px;height:54px;border-radius:16px;border:0;background:var(--chip);color:var(--mut);font-size:11px;opacity:.75;line-height:1.1}
#fr .fcube b{display:block;font-size:22px}
#fr .vw{flex:1;overflow:auto;padding:0 26px 26px}
#fr .vbar{display:flex;align-items:center;padding:12px 26px}#fr .vbar h1{margin:0 0 0 14px;font-size:30px}#fr .vbar .sp{margin-left:auto}
#fr .hb{border:0;border-radius:16px;background:var(--chip);color:var(--tx);font:inherit;font-size:20px;padding:12px 18px;margin-left:8px}
#fr .hb.pri{background:var(--pri);color:#fff}
#fr .calc{display:inline-block;padding:8px 14px;border-radius:20px;margin:0 8px 8px 0;border:2px solid var(--c);font-size:17px;background:transparent;color:var(--tx)}#fr .calc.on{background:var(--c);color:#fff}
#fr .wk{display:grid;grid-template-columns:repeat(7,1fr);grid-gap:10px}#fr .wk>div{background:var(--card);border-radius:16px;padding:10px;min-height:300px}
#fr .wk h4{margin:0 0 6px;font-size:17px;text-transform:capitalize}#fr .wk .td{outline:3px solid var(--pri)}
#fr .e2{border-left:5px solid var(--c);background:var(--chip);border-radius:8px;padding:5px 7px;margin-bottom:6px;font-size:15px}#fr .e2 b{display:block;font-size:13px;color:var(--mut)}
#fr .mo{display:grid;grid-template-columns:repeat(7,1fr);grid-gap:6px}#fr .mo>div{background:var(--card);border-radius:10px;padding:6px;min-height:104px;font-size:13px;overflow:hidden}#fr .mo .x{opacity:.4}#fr .mo .td{outline:3px solid var(--pri)}
#fr .mo .d{font-weight:800;font-size:16px}#fr .mo .m{border-left:3px solid var(--c);padding-left:4px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fr .opt{background:var(--card);border-radius:18px;padding:16px 20px;margin-bottom:14px}#fr .opt h2{margin:0 0 10px}#fr .opt label{display:block;margin:8px 0}
#fr .opt input,#fr .opt select{font-size:18px}
#frBack{position:fixed;right:14px;top:10px;z-index:40;border:0;border-radius:18px;background:var(--pri);color:#fff;font:inherit;font-size:20px;font-weight:700;padding:12px 20px;box-shadow:0 3px 14px #0004;display:none}
#ss{position:fixed;top:0;left:0;right:0;bottom:0;z-index:90;background:#000;display:none}
#ss img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity 1.6s}#ss img.on{opacity:1}
#ss .bg{object-fit:cover;filter:blur(30px) brightness(.45);transform:scale(1.1)}
#ss .ov{position:absolute;left:34px;bottom:30px;color:#f2f2f4;font-size:26px;background:rgba(27,28,32,.72);border-radius:28px;padding:18px 28px}#ss .ov .c{display:block;font-family:Roboto,sans-serif;font-weight:300;color:#7dff8a;text-shadow:0 0 18px rgba(125,255,138,.45);line-height:1;font-size:calc(120px * var(--clk,1))}#ss .ov .a{color:#f5b544;font-size:30px}#ss .ov .w{color:#9a9ba3;margin-left:16px;font-size:28px}#ss .ov b{display:block;font-size:calc(84px * var(--clk,1));font-weight:800;line-height:1}
#ss .bd{position:absolute;top:30px;left:0;right:0;text-align:center;color:#fff;font-size:44px;font-weight:800;text-shadow:0 3px 16px #000}
#ss.night .ov{background:none;padding:0;bottom:auto}#ss.night .ov .c{color:#3a3a3a;text-shadow:none;font-size:64px}#ss.night .ov .a,#ss.night .ov .w,#ss.night .bd{display:none}#ss.night img{display:none}
</style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="frBg"><img id="bg0"><img id="bg1"></div><div id="fr"></div><button id="frBack" onclick="frGo(\'home\')">⌂ Ramka</button><div id="ss"><img class="bg" id="ssB"><img id="ss0"><img id="ss1"><div class="bd" id="ssBd"></div><div class="ov" id="ssO"></div></div>');

  const pl = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
  const hm = d => d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });

  // --- pogoda (Open-Meteo, bez klucza) ---
  const WX = { 0: ['☀️', 'Słonecznie'], 1: ['🌤️', 'Przeważnie słonecznie'], 2: ['⛅', 'Częściowe zachmurzenie'], 3: ['☁', 'Pochmurno'], 45: ['☁', 'Mgła'], 48: ['☁', 'Szadź'], 51: ['🌦️', 'Mżawka'], 53: ['🌦️', 'Mżawka'], 55: ['🌧️', 'Mżawka'], 56: ['🌧️', 'Marznąca mżawka'], 57: ['🌧️', 'Marznąca mżawka'], 61: ['🌦️', 'Słaby deszcz'], 63: ['🌧️', 'Deszcz'], 65: ['🌧️', 'Ulewa'], 66: ['🌧️', 'Marznący deszcz'], 67: ['🌧️', 'Marznący deszcz'], 71: ['🌨️', 'Słaby śnieg'], 73: ['🌨️', 'Śnieg'], 75: ['❄️', 'Śnieżyca'], 77: ['🌨️', 'Ziarna śniegu'], 80: ['🌦️', 'Przelotny deszcz'], 81: ['🌧️', 'Przelotny deszcz'], 82: ['⛈️', 'Nawalny deszcz'], 85: ['🌨️', 'Przelotny śnieg'], 86: ['❄️', 'Przelotny śnieg'], 95: ['⛈️', 'Burza'], 96: ['⛈️', 'Burza z gradem'], 99: ['⛈️', 'Burza z gradem'] };
  let wx = ST.get('rWx', null);
  async function loadWx() {
    try {
      const c = S.rCity, u = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FWarsaw&forecast_days=4`;
      wx = await (await fetch(u)).json(); wx.at = Date.now(); ST.set('rWx', wx); if (frView === 'home') frRender();
    } catch (e) { }
  }
  function wxHtml() {
    if (!wx || !wx.current) return `<div class="wx"><span class="sub">${esc(S.rCity.n)} – pogoda się wczytuje…</span></div>`;
    const c = wx.current, w = WX[c.weather_code] || ['🌡️', ''], d = wx.daily;
    let h = `<div class="wx"><div class="now"><i>${w[0]}</i>${Math.round(c.temperature_2m)}°<div class="sub" style="font-size:15px;font-weight:500">${esc(S.rCity.n)} · ${w[1]} · odczuw. ${Math.round(c.apparent_temperature)}°</div></div>`;
    for (let i = 1; i < 4; i++) h += `<div class="wd">${RDOW[rDow(d.time[i]) - 1]}<b>${(WX[d.weather_code[i]] || ['🌡️'])[0]}</b><span>${Math.round(d.temperature_2m_max[i])}°</span> / ${Math.round(d.temperature_2m_min[i])}°${d.precipitation_probability_max[i] > 30 ? `<br>💧${d.precipitation_probability_max[i]}%` : ''}</div>`;
    return h + '</div>';
  }

  // --- kalendarz Google (przez skrypt arkusza) + urodziny z AS Rodzina ---
  let ev = ST.get('rEv', []), calOff = (S.rCalOff || []), calMode = 'week', calOfs = 0;
  async function loadEv() {
    const ids = S.rCals.filter(c => c.on).map(c => c.id); if (!S.url || !ids.length) return;
    const f = new Date(); f.setDate(f.getDate() - 35); const t = new Date(); t.setDate(t.getDate() + 70);
    const r = await post(S.url, { key: S.key, action: 'events', ids, from: f.getTime(), to: t.getTime() });
    if (r && r.ok) { ev = r.events || []; ST.set('rEv', ev); if (frView === 'home' || frView === 'cal') frRender(); }
  }
  const calColor = id => (S.rCals.find(c => c.id === id) || {}).color || '#2b7a9e';
  function bdays(from, to) {   // urodziny jako wydarzenia całodniowe
    const out = []; kids().forEach(k => { if (!k.birth) return; const b = toDate(k.birth);
      for (let y = from.getFullYear(); y <= to.getFullYear(); y++) { const d = new Date(y, b.getMonth(), b.getDate()); if (d >= from && d < to) out.push({ cal: '_bd', t: '🎂 ' + k.name + ' – ' + (y - b.getFullYear()) + ' ' + pl(y - b.getFullYear(), 'rok', 'lata', 'lat'), s: d.getTime(), e: d.getTime() + 864e5, all: 1 }); } });
    return out;
  }
  function evRange(from, to) {
    const ig = String(S.rIgnore == null ? 'supl, witamin' : S.rIgnore).toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
    return ev.filter(e => !calOff.includes(e.cal) && e.e > from.getTime() && e.s < to.getTime() && !ig.some(w => String(e.t).toLowerCase().includes(w))).concat(bdays(from, to)).sort((a, b) => (b.all || 0) - (a.all || 0) || a.s - b.s);
  }
  const evDay = d => { const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(a.getTime() + 864e5);
    // zajęcia dzieci z AS Rodzina (Plan tygodnia) jako wydarzenia
    const acts = (typeof actsOn === 'function' ? actsOn(dstr(a)) : []).map(x => { const [hh, mm] = (x.time || '').split(':'); const s = new Date(a); if (hh) s.setHours(+hh, +mm || 0); else s.setHours(0);
      return { cal: '_act', t: (x.child ? kidName(x.child) + ': ' : '') + x.name, s: s.getTime(), e: s.getTime() + 36e5, all: hh ? 0 : 1, loc: x.place }; });
    return evRange(a, b).concat(acts).sort((p, q) => (q.all || 0) - (p.all || 0) || p.s - q.s); };
  const evCol = e => e.cal === '_bd' ? '#f59e0b' : e.cal === '_act' ? '#0d9488' : calColor(e.cal);

  // --- urodziny dziś / wkrótce ---
  function bdayInfo() {
    const n = new Date(), t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()); let now = [], soon = [];
    kids().forEach(k => { if (!k.birth) return; const b = toDate(k.birth); let d = new Date(n.getFullYear(), b.getMonth(), b.getDate()); if (d < t0) d.setFullYear(d.getFullYear() + 1);
      const dd = Math.round((d - t0) / 864e5), age = d.getFullYear() - b.getFullYear(); if (dd === 0) now.push([k, age]); else if (dd <= 7) soon.push([k, age, dd]); });
    return { now, soon };
  }

  // --- widoki ---
  const ic = (e, c) => `<span class="ic" style="background:${c}33;box-shadow:inset 0 0 0 2px ${c}66">${e}</span>`;
  function vHome() {
    const n = new Date(), bi = bdayInfo(), td = today(), ks = kids();
    const c = wx && wx.current, w = c ? (WX[c.weather_code] || ['🌡️', '']) : null, d = wx && wx.daily;
    // pogoda
    let h = `<div class="dash"><div class="k wxk" onclick="frGo('cal')"><div class="lab">${esc(S.rCity.n)}</div>${c ? `<div class="row"><span class="thin xl">${Math.round(c.temperature_2m)}°</span><span class="wi">${w[0]}</span></div><div class="t2">${w[1]}</div><div class="lab">odczuwalna ${Math.round(c.apparent_temperature)}° · wiatr ${Math.round(c.wind_speed_10m)} km/h</div>
      <div class="fc">${[1, 2, 3].map(i => `<div><span class="lab">${RDOW[rDow(d.time[i]) - 1]}</span><b>${(WX[d.weather_code[i]] || ['🌡️'])[0]}</b><span>${Math.round(d.temperature_2m_max[i])}°<i>${Math.round(d.temperature_2m_min[i])}°</i></span></div>`).join('')}</div>` : '<div class="lab">pogoda się wczytuje…</div>'}</div>`;
    // zegar
    const nx = evRange(n, new Date(n.getTime() + 2 * 864e5)).filter(e => !e.all && e.s > n.getTime())[0];
    h += `<div class="k clkk"><div class="clk" id="frClk">${hm(n)}</div><div class="amb">${n.toLocaleDateString('pl-PL', { weekday: 'short' }).replace('.', '')}. ${n.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })}${alNext() ? ` &nbsp;·&nbsp; ⏰ ${alNext()}` : ''}</div>${nx ? `<div class="lab" style="font-size:20px;margin-top:6px">📅 ${hm(new Date(nx.s))} ${esc(nx.t)}</div>` : ''}${bi.now.length ? `<div class="amb" style="margin-top:6px">🎉 Sto lat, ${esc(bi.now.map(x => x[0].name).join(' i '))}! 🎂</div>` : ''}</div>`;
    // kalendarz
    let ce = ''; for (let i = 0; i < 3; i++) { const dd = new Date(); dd.setDate(dd.getDate() + i); const L = evDay(dd);
      ce += `<div class="lab dh2">${i === 0 ? 'Dziś' : i === 1 ? 'Jutro' : dd.toLocaleDateString('pl-PL', { weekday: 'long' })}</div>` + (L.length ? L.slice(0, 4).map(e => `<div class="ev2"><i style="background:${evCol(e)}"></i><b>${e.all ? '•' : hm(new Date(e.s))}</b><span>${esc(e.t)}</span></div>`).join('') : '<div class="ev2 lab">—</div>'); }
    h += `<div class="k calk" onclick="frGo('cal')"><div class="lab">KALENDARZ</div>${ce}${bi.soon.length ? `<div class="lab" style="margin-top:8px;color:#f5b544">🎈 ${bi.soon.map(([k, a, dd]) => esc(k.name) + ' za ' + dd + ' d.').join(', ')}</div>` : ''}</div>`;
    // osoby
    const ord = ks.filter(k => !isAdult(k)).concat(ks.filter(isAdult));
    h += `<div class="k pplk">${ord.map(k => { const ch = choresFor(td).filter(x => x.who === k.id), dn = ch.filter(x => doneOf(x.id, td).length).length;
      return `<button class="pp" onclick="frGo('p:${k.id}')">${avatar(k, 96)}<b>${esc(k.name)}</b><span class="lab">${isAdult(k) ? '&nbsp;' : points(k.id) + ' ⭐' + (ch.length ? ` · ${dn}/${ch.length}` : '')}</span>${ch.length && !isAdult(k) ? `<div class="pb"><i style="width:${Math.round(dn / ch.length * 100)}%"></i></div>` : ''}</button>`; }).join('') || (S.url ? '<div class="lab">Dodaj osoby w telefonie: AS Rodzina → Ramka w domu</div>' : '<div class="lab" style="color:#ff6b4a;font-size:20px">⚠️ Ramka nie jest połączona z arkuszem – wgraj konfigurację (ramka.bat)</div>')}</div>`;
    // małe kafle
    const shop = live('shop').filter(x => !x.done), ch = choresFor(td), chd = ch.filter(x => doneOf(x.id, td).length).length;
    const sm = (on, e, col, lab, val, sub) => `<button class="k sm" onclick="${on}">${ic(e, col)}<div class="lab">${lab}</div><div class="v thin">${val}</div>${sub ? `<div class="lab">${sub}</div>` : ''}</button>`;
    h += sm("frRodzina()", '🏠', '#5aa9ff', 'AS RODZINA', 'Otwórz', 'zdrowie · leki · wyjazdy')
      + sm("frRodzina('shop')", '🛒', '#f5b544', 'ZAKUPY', shop.length || '0', shop.slice(0, 2).map(x => esc(x.name)).join(', ') || 'lista pusta')
      + sm("frGo('plan')", '⭐', '#7dff8a', 'OBOWIĄZKI', ch.length ? chd + '/' + ch.length : '—', 'odhaczone dziś')
      + sm("frGames()", '🎮', '#b38cff', 'GRY', 'Graj', 'memory · koło · warcaby')
      + sm("frGo('dom')", '💡', '#f5d547', 'DOM', domSum(), 'światła · czujniki')
      + `<div class="k sm duo q4"><button onclick="frSos()">${ic('🆘', '#ff6b4a')}<span class="lab" style="color:#ff6b4a">SOS</span></button><button onclick="frGo('time')">${ic('⏱️', '#7dff8a')}<span class="lab">CZAS</span></button><button onclick="frRodzina('sos')">${ic('⛑️', '#ff6b4a')}<span class="lab">POMOC</span></button><button onclick="frGo('opts')">${ic('⚙️', '#9a9ba3')}<span class="lab">OPCJE</span></button></div>`;
    return h + '</div>';
  }
  const bar = (t, extra = '') => `<div class="vbar"><button class="hb pri" onclick="frGo('home')">⌂</button><h1>${t}</h1><span class="sp"></span>${extra}</div>`;
  function vCal() {
    const chips = S.rCals.filter(c => c.on).map(c => `<button class="calc${calOff.includes(c.id) ? '' : ' on'}" style="--c:${c.color}" onclick="frCalT('${c.id}')">${esc(c.name)}</button>`).join('');
    let h = bar('Kalendarz', `<button class="hb" onclick="frCalM(-1)">‹</button><button class="hb" onclick="frCalM(0)">Dziś</button><button class="hb" onclick="frCalM(1)">›</button><button class="hb${calMode === 'week' ? ' pri' : ''}" onclick="frCalMode('week')">Tydzień</button><button class="hb${calMode === 'month' ? ' pri' : ''}" onclick="frCalMode('month')">Miesiąc</button><button class="hb" onclick="frEvRefresh()">↻</button><button class="hb" onclick="calHelp()">＋ Dodaj kalendarz</button>`);
    h += `<div class="vw"><div>${chips || '<span class="sub">Wybierz kalendarze w Opcjach.</span>'}</div>`;
    const td = today();
    if (calMode === 'week') {
      const m = new Date(); m.setDate(m.getDate() - (rDow(td) - 1) + calOfs * 7);
      h += '<div class="wk">'; for (let i = 0; i < 7; i++) { const d = new Date(m); d.setDate(m.getDate() + i);
        h += `<div class="${dstr(d) === td ? 'td' : ''}"><h4>${d.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' })}</h4>${evDay(d).map(e => `<div class="e2" style="--c:${evCol(e)}"><b>${e.all ? 'cały dzień' : hm(new Date(e.s)) + '–' + hm(new Date(e.e))}</b>${esc(e.t)}${e.loc ? `<b>📍 ${esc(e.loc)}</b>` : ''}</div>`).join('')}</div>`; }
      h += '</div>';
    } else {
      const f = new Date(); f.setDate(1); f.setMonth(f.getMonth() + calOfs); const mon = f.getMonth();
      h += `<h2 style="text-transform:capitalize">${f.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}</h2><div class="mo">${RDOW.map(d => `<b style="text-align:center">${d}</b>`).join('')}`;
      const s = new Date(f); s.setDate(1 - (rDow(dstr(f)) - 1));
      for (let i = 0; i < 42; i++) { const d = new Date(s); d.setDate(s.getDate() + i); if (i >= 35 && d.getMonth() !== mon) break;
        const L = evDay(d); h += `<div class="${d.getMonth() !== mon ? 'x' : ''}${dstr(d) === td ? ' td' : ''}"><div class="d">${d.getDate()}</div>${L.slice(0, 4).map(e => `<div class="m" style="--c:${evCol(e)}">${e.all ? '' : hm(new Date(e.s)) + ' '}${esc(e.t)}</div>`).join('')}${L.length > 4 ? `<div class="sub">+${L.length - 4}</div>` : ''}</div>`; }
      h += '</div>';
    }
    return h + '</div>';
  }
  function vPlan() {
    const td = today(), L = evDay(new Date());
    let h = bar('Plan dnia i obowiązki', `<button class="hb" onclick="choreDlg()">＋ Zadanie</button><button class="hb" onclick="rewardDlg()">＋ Nagroda</button>`);
    h += `<div class="vw"><div class="opt"><h2>📅 Dziś w kalendarzu</h2>${L.length ? L.map(e => `<div class="ev"><i style="background:${evCol(e)}"></i><b>${e.all ? 'cały d.' : hm(new Date(e.s))}</b>${esc(e.t)}</div>`).join('') : '<div class="sub">Nic zaplanowanego</div>'}</div>`;
    h += `<div class="opt"><h2>⭐ Obowiązki na dziś</h2>${choreBoard(td, true)}<div class="sub">Dotknij, by odhaczyć. Przytrzymaj, by edytować.</div></div>`;
    const R = live('rewards').sort((a, b) => a.cost - b.cost);
    h += `<div class="opt"><h2>🎁 Nagrody</h2>${R.map(r => `<button class="hb" onclick="claimReward('${r.id}')" oncontextmenu="rewardDlg('${r.id}');return false">${r.ico || '🎁'} ${esc(r.name)} · ${r.cost}⭐</button>`).join('') || '<div class="sub">Dodaj nagrody, na które dzieci zbierają gwiazdki.</div>'}</div></div>`;
    return h;
  }
  function vOpts() {
    const th = S.theme || 'auto', o = S.rOff;
    let h = bar('Opcje ramki', `<button class="hb pri" onclick="N&&N.sysSettings('android.settings.SETTINGS')">⚙️ Ustawienia Androida</button>`) + '<div class="vw">';
    h += `<div class="opt"><h2>📅 Kalendarze Google</h2><p class="sub">Pobierz listę kalendarzy z konta, na którym działa skrypt arkusza (także kalendarze udostępnione, np. żony). Zaznacz, które zgrywać – na ekranie kalendarza włączysz/wyłączysz je chipami u góry.</p>
      <button class="hb pri" onclick="frCals()">Pobierz listę kalendarzy</button>
      <button class="hb" onclick="calHelp()">＋ Dodaj kalendarz (np. żony)</button>
      <label>Ukryj wydarzenia zawierające (po przecinku)<input value="${esc(S.rIgnore == null ? 'supl, witamin' : S.rIgnore)}" onchange="S.rIgnore=this.value;saveAll();frRender()"></label>
      <div id="frCalL">${S.rCals.map((c, i) => `<label><input type="checkbox" ${c.on ? 'checked' : ''} onchange="S.rCals[${i}].on=this.checked;saveAll();loadEvSoon()"> <span style="color:${c.color}">●</span> ${esc(c.name)}</label>`).join('')}</div></div>`;
    h += `<div class="opt"><h2>🌤️ Pogoda</h2><label>Miejscowość<input id="frCity" value="${esc(S.rCity.n)}"></label><button class="hb" onclick="frCity()">Zapisz miejscowość</button></div>`;
    h += `<div class="opt"><h2>🖼️ Wygaszacz – zdjęcia</h2>
      <label>Po ilu minutach bez dotyku<input type="number" min="1" max="120" value="${S.rIdle}" onchange="S.rIdle=+this.value||5;saveAll()"></label>
      <label>Sekund na zdjęcie<input type="number" min="4" max="300" value="${S.rSlide}" onchange="S.rSlide=+this.value||12;saveAll()"></label>
      <label><input type="checkbox" ${o.on ? 'checked' : ''} onchange="S.rOff.on=this.checked;saveAll()"> Wyłącz ekran w nocy (czarny ekran, dotknij by obudzić)</label>
      <label>Od<input type="time" value="${o.from}" onchange="S.rOff.from=this.value;saveAll()"></label><label>Do<input type="time" value="${o.to}" onchange="S.rOff.to=this.value;saveAll()"></label>
      <label>Folder ze zdjęciami na Dysku Google (link)<input value="${esc(S.rDrive || '')}" placeholder="https://drive.google.com/drive/folders/..." onchange="S.rDrive=this.value.trim();saveAll();drvSync(true)"></label>
      <label><input type="checkbox" ${S.rLocal ? 'checked' : ''} onchange="S.rLocal=this.checked;saveAll();phReset()"> Pokazuj też zdjęcia z pamięci ramki (DCIM, Pictures, Download)</label>
      <button class="hb" onclick="drvSync(true)">⟳ Pobierz zdjęcia z Dysku teraz</button>
      <p class="sub">Zdjęcia z Dysku + folder „AS Ramka” w pamięci ramki. Znaleziono: <b id="frPhN">…</b></p>
      <button class="hb" onclick="frPhPerm()">Zezwól na zdjęcia</button><button class="hb" onclick="ssShow(true)">Pokaż wygaszacz teraz</button></div>`;
    h += `<div class="opt"><h2>🆘 SOS</h2><label>Adresy e-mail do alarmu (po przecinku)<input value="${esc(S.rSos || '')}" onchange="S.rSos=this.value.trim();saveAll()"></label></div>`;
    h += `<div class="opt"><h2>🎨 Motyw</h2>${[['light', '☀️ Jasny'], ['dark', '🌙 Ciemny'], ['auto', '🌗 Automatyczny']].map(([k, l]) => `<button class="hb${th === k ? ' pri' : ''}" onclick="S.theme='${k}';saveAll();applyTheme();frRender()">${l}</button>`).join('')}</div>`;
    h += `<div class="opt"><h2>🔄 Aktualizacje i system</h2><p class="sub">Wersja: ${esc(appVer())}. Ramka szuka na Dysku plików <b>AS-Ramka-X.Y.apk</b> (przez skrypt arkusza).</p>
      <label>Folder z aktualizacjami (link do Dysku)<input id="frUpd" value="${esc(S.updLink || UPD_LINK)}" onchange="S.updLink=this.value.trim();saveAll()"></label>
      <button class="hb pri" onclick="frUpd()">Sprawdź aktualizację</button><button class="hb" onclick="frRodzina('more')">Połączenie z arkuszem</button><button class="hb" onclick="N&&N.sysSettings('android.settings.HOME_SETTINGS')">Ekran główny (AS Ramka / FotoCube)</button><button class="hb" onclick="N&&N.sysSettings('android.settings.SETTINGS')">Ustawienia Androida</button><button class="hb" onclick="frFotoCube()">FotoCube</button></div>`;
    h += `<div class="opt"><h2>🔄 Ułożenie ramki</h2>${[['l', 'Poziomo'], ['p', 'Pionowo']].map(([k, l]) => `<button class="hb${(S.rOri || 'l') === k ? ' pri' : ''}" onclick="S.rOri='${k}';saveAll();N&&N.orient&&N.orient('${k}');frRender()">${l}</button>`).join('')}</div>`;
    h += `<div class="opt"><h2>🛠️ Połączenie z komputerem (adb)</h2><p class="sub">Adres ramki w sieci: <b>${esc(N && N.ip ? N.ip() : '?')}</b>. Port do <code>adb connect</code> zobaczysz w „Debugowanie bezprzewodowe” (zmienia się po restarcie ramki).</p>
      <button class="hb pri" onclick="N&&N.sysSettings('android.settings.APPLICATION_DEVELOPMENT_SETTINGS')">Opcje programisty → Debugowanie bezprzewodowe</button><button class="hb" onclick="N&&N.sysSettings('android.settings.WIFI_SETTINGS')">Wi-Fi</button>
      <p class="sub">Nowe wersje AS Ramka nie wymagają komputera: wrzuć AS-Ramka-X.Y.apk do folderu z programami na Dysku i kliknij „Sprawdź aktualizację”.</p></div>`;
    return h + '</div>';
  }
  window.frRender = function () {
    const f = $('#fr');
    if (!frView) { document.documentElement.classList.remove('frOn'); f.style.display = 'none'; $('#frBg').style.display = 'none'; $('#frBack').style.display = 'block'; return; }
    document.documentElement.classList.add('frOn'); f.style.display = 'flex'; $('#frBg').style.display = ''; $('#frBack').style.display = 'none';
    f.innerHTML = frView === 'dom' ? vDom() : frView === 'time' ? vTime() : frView === 'dot' ? vDot() : frView === 'ttt' ? vTtt() : frView === 'chk' ? vChk() : frView === 'wheel' ? vWheel() : frView === 'mem' ? vMem() : frView === 'cal' ? vCal() : frView === 'plan' ? vPlan() : frView === 'opts' ? vOpts() : frView.startsWith('p:') ? bar(esc(kidName(frView.slice(2)))) + '<div class="vw">' + personHtml(frView.slice(2), true) + '</div>' : vHome();
    if (frView === 'opts') setTimeout(() => { const e = $('#frPhN'); if (e) e.textContent = phList().length; }, 50);
  };
  window.frGo = v => { closeSheet(); frView = v; frRender(); if (v === 'cal' || v === 'home') loadEvSoon(); };
  window.frRodzina = t => { frView = null; frRender(); if (t === 'sos') { go('dash'); setTimeout(() => window.openP && PAGES.icefam ? openP({ t: 'icefam' }) : 0, 50); } else go(t || 'dash'); };
  window.frFotoCube = () => { if (!N || !N.launch('com.housebrain.album')) toast('Nie znaleziono aplikacji FotoCube'); };
  window.frCalT = id => { calOff = calOff.includes(id) ? calOff.filter(x => x !== id) : calOff.concat(id); S.rCalOff = calOff; saveAll(); frRender(); };
  window.frCalM = d => { calOfs = d ? calOfs + d : 0; frRender(); };
  window.frCalMode = m => { calMode = m; calOfs = 0; frRender(); };
  window.frEvRefresh = () => { toast('Odświeżam…'); loadEv(); };
  let evT = null; window.loadEvSoon = () => { clearTimeout(evT); evT = setTimeout(loadEv, 400); };
  window.frCals = async () => {
    if (!S.url) return toast('Najpierw połącz z arkuszem (AS Rodzina → Więcej)');
    toast('Pobieram kalendarze…'); const r = await post(S.url, { key: S.key, action: 'cals' });
    if (!r || !r.ok) return toast('Kalendarze: ' + ((r && (r.err || r.error)) || 'brak odpowiedzi'), 6000);
    S.rCals = r.cals.map(c => ({ id: c.id, name: c.name, color: c.color, on: (S.rCals.find(x => x.id === c.id) || { on: c.own }).on })); saveAll(); frRender(); loadEv();
  };
  window.frCity = async () => {
    const q = $('#frCity').value.trim(); if (!q) return;
    try { const r = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pl&name=' + encodeURIComponent(q))).json();
      const g = r.results && r.results[0]; if (!g) return toast('Nie znaleziono miejscowości');
      S.rCity = { n: g.name, lat: g.latitude, lon: g.longitude }; saveAll(); toast('Pogoda: ' + g.name); loadWx(); } catch (e) { toast('Brak internetu'); }
  };
  window.frPhPerm = () => { if (N && N.askPhotos) N.askPhotos(); setTimeout(() => { phCache = null; frRender(); }, 4000); };

  // --- wygaszacz ze zdjęć + nocne wyłączenie ---
  let phCache = null, phAt = 0, ssOn = false, ssI = 0, ssT = null, last = Date.now(), ssBuf = 0;
  window.phReset = () => { phCache = null; };
  function phList() {
    if (phCache && Date.now() - phAt < 36e5) return phCache;
    try { phCache = N && N.photos ? JSON.parse(N.photos()) : []; } catch (e) { phCache = []; }
    if (!S.rLocal) phCache = phCache.filter(p => /\/files\/ph\/|\/AS Ramka\//.test(p));   // tylko Dysk + folder „AS Ramka”
    for (let i = phCache.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [phCache[i], phCache[j]] = [phCache[j], phCache[i]]; }
    phAt = Date.now(); return phCache;
  }
  const mins = s => { const [a, b] = s.split(':'); return +a * 60 + +b; };
  function isNight() { const o = S.rOff; if (!o || !o.on) return false; const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), f = mins(o.from), t = mins(o.to); return f < t ? m >= f && m < t : m >= f || m < t; }
  let nPos = 0;
  function ssOv() {
    const n = new Date(), bi = bdayInfo(), o = $('#ssO'), c = wx && wx.current;
    o.innerHTML = `<span class="c">${hm(n)}</span><span class="a">${n.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</span>${c ? `<span class="w">${(WX[c.weather_code] || [''])[0]} ${Math.round(c.temperature_2m)}° ${esc(S.rCity.n)}</span>` : ''}`;
    $('#ssBd').textContent = bi.now.length ? '🎉 Sto lat, ' + bi.now.map(x => x[0].name).join(' i ') + '! 🎂' : '';
    // noc: mała szara godzina, przesuwana co 3 min (ochrona ekranu)
    if ($('#ss').classList.contains('night')) { if (Date.now() - nPos > 18e4) { nPos = Date.now(); o.style.left = (5 + Math.random() * 75) + '%'; o.style.top = (5 + Math.random() * 80) + '%'; } }
    else { o.style.left = ''; o.style.top = ''; }
  }
  function ssNext() {
    const L = phList(); if (!L.length || isNight()) return;
    const p = 'https://' + location.host + '/ph' + L[ssI++ % L.length].split('/').map(encodeURIComponent).join('/');
    const nx = $('#ss' + (ssBuf ^ 1)), cu = $('#ss' + ssBuf);
    nx.onload = () => { nx.classList.add('on'); cu.classList.remove('on'); $('#ssB').src = p; $('#ssB').classList.add('on'); ssBuf ^= 1; };
    nx.onerror = () => setTimeout(ssNext, 300); nx.src = p;
  }
  window.ssShow = force => {
    if (ssOn) return; ssOn = true; closeSheet(); const s = $('#ss'); s.style.display = 'block';
    const night = isNight(); s.classList.toggle('night', night); if (night && N && N.bright) N.bright(0.01);
    ssOv(); ssNext(); clearInterval(ssT); ssT = setInterval(() => { ssOv(); const nn = isNight(); if (nn !== s.classList.contains('night')) { s.classList.toggle('night', nn); if (N && N.bright) N.bright(nn ? 0.01 : -1); } if (!nn) ssNext(); }, S.rSlide * 1000);
  };
  function ssHide() { if (!ssOn) return; ssOn = false; clearInterval(ssT); $('#ss').style.display = 'none'; if (N && N.bright) N.bright(-1); frView = 'home'; frRender(); }
  const wake = e => { last = Date.now(); if (ssOn) { ssHide(); e.preventDefault(); e.stopPropagation(); } };
  ['touchstart', 'mousedown', 'keydown'].forEach(t => document.addEventListener(t, wake, true));
  $('#ss').addEventListener('click', e => e.stopPropagation(), true);

  // --- zegar i odświeżanie ---
  setInterval(() => {
    const c = $('#frClk'); if (c) c.textContent = hm(new Date());
    if (!ssOn && (Date.now() - last > S.rIdle * 6e4 || isNight() && Date.now() - last > 6e4)) ssShow();
    if (!ssOn && !frView && Date.now() - last > 3 * 6e4) { frView = 'home'; frRender(); }   // z AS Rodzina wraca sama na ekran ramki
  }, 5000);
  setInterval(() => { if (frView === 'home' && !$('#ov.on')) frRender(); }, 6e4);
  setInterval(loadWx, 30 * 6e4); setInterval(loadEv, 15 * 6e4);
  // ---- sterowanie ramką z telefonu: rekord 'frame' (ustawienia + polecenia) ----
  const RK = ['rAlarms', 'rLock', 'rIgnore', 'rWheels', 'rOri', 'rIdle', 'rSlide', 'rOff', 'rCals', 'rCalOff', 'rCity', 'theme', 'rClock', 'rDrive', 'rSos'];
  const rSig = () => JSON.stringify(RK.map(k => S[k]));
  let forceNight = false;
  function frApply() {
    const rec = byId('frame', 'frame');
    if (rec && (rec.u || 0) > (S.rFrU || 0)) {
      RK.forEach(k => { if (rec[k] !== undefined) S[k] = rec[k]; }); S.rFrU = rec.u; if (N && N.orient) N.orient(S.rOri || 'l'); S.rFrSig = rSig(); calOff = S.rCalOff || []; saveAll(); applyTheme();
      const c = rec.cmd; if (c && c.ts > (S.rCmdTs || 0)) { S.rCmdTs = c.ts; saveAll(); if (Date.now() - c.ts < 6e5) {
        if (c.t === 'ss') ssShow(true); else if (c.t === 'off') { forceNight = true; ssShow(true); } else if (c.t === 'home') { if (ssOn) ssHide(); frGo('home'); } else if (c.t === 'reload') location.reload(); else if (c.t === 'cal') loadEv(); } }
      loadEvSoon(); if (!ssOn) frRender();
    }
    $('#fr').style.setProperty('--clk', S.rClock || 1); document.documentElement.style.setProperty('--clk', S.rClock || 1);
  }
  function frPush() {
    if (!S.url || S.rFrSig === rSig()) return;
    const rec = byId('frame', 'frame') || { id: 'frame' }; RK.forEach(k => rec[k] = S[k]); rec.seen = Date.now(); rec.ver = appVer();
    put('frame', rec); S.rFrU = rec.u; S.rFrSig = rSig(); saveAll();
  }
  { const sa = saveAll; saveAll = function () { sa(); clearTimeout(window.__frP); window.__frP = setTimeout(frPush, 2000); }; }
  { const r1 = render; render = function () { r1(); frApply(); }; }
  setInterval(() => { if (!syncing) sync(false); }, 20000);   // ramka sprawdza arkusz co 20 s
  setInterval(() => { const rec = byId('frame', 'frame'); if (rec && S.url && Date.now() - (rec.seen || 0) > 15 * 6e4) { rec.seen = Date.now(); put('frame', rec); S.rFrU = rec.u; saveAll(); } }, 6e4);   // „ramka online”
  // nocne wymuszenie z telefonu trwa do dotknięcia
  { const n0 = isNight; isNight = function () { return forceNight || n0(); }; }
  document.addEventListener('touchstart', () => { forceNight = false; }, true); document.addEventListener('mousedown', () => { forceNight = false; }, true);

  // ---- zdjęcia z Dysku Google ----
  let drvQ = [], drvBusy = false;
  window.drvSync = async manual => {
    if (!S.rDrive || !S.url || !N || !N.phSave || drvBusy) { if (manual && !S.rDrive) toast('Wklej link do folderu'); return; }
    drvBusy = true;
    try {
      const r = await post(S.url, { key: S.key, action: 'phlist', folder: S.rDrive });
      if (!r || !r.ok) { if (manual) toast('Dysk: ' + ((r && r.err) || 'błąd') + ' – zaktualizuj Rodzina.gs'); return; }
      const want = r.ph.map(p => p.id + '_' + p.t + '.jpg'), have = JSON.parse(N.phNames());
      have.filter(n => !want.includes(n)).forEach(n => N.phDel(n));
      drvQ = r.ph.filter(p => !have.includes(p.id + '_' + p.t + '.jpg'));
      if (manual) toast(drvQ.length ? 'Pobieram ' + drvQ.length + ' zdjęć z Dysku…' : 'Zdjęcia z Dysku aktualne (' + want.length + ')');
      while (drvQ.length) { const p = drvQ.shift(); const d = await post(S.url, { key: S.key, action: 'ph', id: p.id }); if (d && d.ok) N.phSave(p.id + '_' + p.t + '.jpg', d.data); }
      phCache = null;
    } finally { drvBusy = false; }
  };
  setTimeout(() => drvSync(false), 8000); setInterval(() => drvSync(false), 30 * 6e4);

  // ---- SOS ----
  window.frSos = () => {
    sheet(`<h2 style="color:#dc2626;font-size:30px">🆘 Wysłać SOS?</h2><p style="font-size:20px">Rodzice dostaną alarm na telefon i e-mail.</p><div class="row2"><button class="b" style="font-size:22px;padding:16px 26px" onclick="closeSheet()">Anuluj</button><button class="b" style="font-size:22px;padding:16px 26px;background:#dc2626;color:#fff" onclick="frSosGo()">TAK, WYŚLIJ</button></div><p class="mut" style="margin-top:14px">W nagłym zagrożeniu życia dzwoń 112.</p>`);
  };
  window.frSosGo = async () => {
    closeSheet(); put('alerts', { t: 'SOS z ramki', at: Date.now(), by: 'ramka' }); sync(false);
    const r = S.rSos ? await post(S.url, { key: S.key, action: 'sos', to: S.rSos }) : { ok: true };
    toast(r && r.ok ? '🆘 SOS wysłany' : 'SOS zapisany, e-mail nie poszedł: ' + ((r && r.err) || ''));
  };

  // ---- Memory ze zdjęciami (Dysk + pamięć ramki) ----
  let mem = null;
  const EMO = ['🐶', '🐱', '🦊', '🐻', '🐼', '🐸', '🦁', '🐵', '🦄', '🐙', '🦋', '🐞', '🍓', '🍉', '🚗', '🚀', '⚽', '🎈'];
  window.memStart = () => {
    sheet(`<h2>🧠 Memory</h2><p>Ile par?</p><div class="btns">${[6, 8, 12].map(n => `<button class="b pri" style="font-size:22px;padding:14px 22px" onclick="memSize(${n})">${n} par</button>`).join('')}</div>`);
  };
  window.memSize = n => {
    const ks = kids();
    sheet(`<h2>Kto gra?</h2><p class="mut">Zaznacz 1–4 osoby, potem Start.</p><div class="pk2">${ks.map(k => `<button class="pkb" data-id="${k.id}" onclick="this.classList.toggle('sel')">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}</div>
      <div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="memGo(${n})">Start ▶</button></div>`);
  };
  window.memGo = n => {
    const pl = [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id).slice(0, 4); closeSheet();
    const ph = phList().slice(); for (let i = ph.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ph[i], ph[j]] = [ph[j], ph[i]]; }
    const faces = []; for (let i = 0; i < n; i++) faces.push(ph[i] ? { img: 'https://' + location.host + '/ph' + ph[i].split('/').map(encodeURIComponent).join('/') } : { emo: EMO[i % EMO.length] });
    const cards = faces.concat(faces).map((f, i) => Object.assign({ k: i % n, open: 0, done: 0 }, f));
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    mem = { cards, pl: pl.length ? pl : [null], turn: 0, sc: {}, sel: [], lock: false, n, moves: 0 }; frGo('mem');
  };
  window.memTap = i => {
    const m = mem, c = m.cards[i]; if (m.lock || c.open || c.done) return;
    c.open = 1; m.sel.push(i); frRender();
    if (m.sel.length === 2) { m.moves++; const [a, b] = m.sel.map(x => m.cards[x]); m.lock = true;
      setTimeout(() => { const who = m.pl[m.turn];
        if (a.k === b.k) { a.done = b.done = 1; m.sc[who] = (m.sc[who] || 0) + 1; }
        else { a.open = b.open = 0; m.turn = (m.turn + 1) % m.pl.length; }
        m.sel = []; m.lock = false; frRender();
        if (m.cards.every(x => x.done)) memEnd(); }, a.k === b.k ? 500 : 1100); }
  };
  function memEnd() {
    const m = mem, best = Math.max(...m.pl.map(p => m.sc[p] || 0)), win = m.pl.filter(p => (m.sc[p] || 0) === best);
    win.filter(Boolean).forEach(w => { put('done', { chore: 'gra', who: w, date: today(), pts: 2 }); cheer(w, 2); });
    setTimeout(() => sheet(`<h2>🏆 ${win[0] ? esc(win.map(kidName).join(' i ')) + ' – brawo!' : 'Brawo! Wszystkie pary w ' + m.moves + ' ruchach'}</h2>${win[0] ? '<p>+2 ⭐ za wygraną</p>' : ''}<div class="row2"><button class="b" onclick="closeSheet();frGo('home')">Koniec</button><button class="b pri" onclick="closeSheet();memStart()">Jeszcze raz</button></div>`), 900);
  }
  function vMem() {
    const m = mem, cols = m.n <= 6 ? 4 : m.n <= 8 ? 4 : 6;
    let h = bar('Memory', m.pl.filter(Boolean).map((p, i) => `<span class="mpl${i === m.turn ? ' on' : ''}">${avatar(byId('children', p), 44)} ${m.sc[p] || 0}</span>`).join('') + `<button class="hb" onclick="memStart()">Nowa gra</button>`);
    h += `<div class="vw"><div class="mgrid" style="grid-template-columns:repeat(${cols},1fr)">${m.cards.map((c, i) => `<button class="mc${c.open || c.done ? ' up' : ''}${c.done ? ' ok' : ''}" onclick="memTap(${i})">${c.open || c.done ? (c.img ? `<img src="${c.img}">` : `<span>${c.emo}</span>`) : '<b>?</b>'}</button>`).join('')}</div></div>`;
    return h;
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
#fr .mgrid{display:grid;grid-gap:12px;height:calc(100vh - 110px)}#fr .mc{border:0;border-radius:18px;background:linear-gradient(135deg,#7c3aed,#2b7a9e);color:#fff;font:inherit;overflow:hidden;padding:0;position:relative;min-height:0}
#fr .mc b{font-size:56px;opacity:.7}#fr .mc.up{background:var(--card)}#fr .mc img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover}#fr .mc span{font-size:72px}#fr .mc.ok{opacity:.55;box-shadow:inset 0 0 0 5px var(--ok)}
#fr .mpl{display:inline-flex;align-items:center;margin-right:14px;font-size:24px;font-weight:800;padding:4px 10px;border-radius:30px}#fr .mpl .av{margin-right:6px}#fr .mpl.on{background:#f59e0b;color:#fff}
</style>`);

  window.frGames = () => sheet(`<h2>🎮 Gry</h2><div class="btns"><button class="b pri" style="font-size:24px;padding:18px 26px" onclick="closeSheet();memStart()">🧠 Memory</button><button class="b pri" style="font-size:24px;padding:18px 26px;background:#db2777" onclick="closeSheet();whStart()">🎡 Koło losowania</button><button class="b pri" style="font-size:24px;padding:18px 26px;background:#0ea5e9" onclick="pick2('ttt')">⭕ Kółko i krzyżyk</button><button class="b pri" style="font-size:24px;padding:18px 26px;background:#65a30d" onclick="pick2('chk')">⚫ Warcaby</button><button class="b pri" style="font-size:24px;padding:18px 26px;background:#f59e0b" onclick="pick2('dot')">⬚ Kropki i kreski</button></div>`);
  // ---- wybór 2 graczy ----
  window.pick2 = g => sheet(`<h2>Kto gra? (2 osoby)</h2><div class="pk2">${kids().map(k => `<button class="pkb" data-id="${k.id}" onclick="pk2tog(this)">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}</div>
    <div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="g2go('${g}')">Start ▶</button></div>`);
  window.pk2tog = b => { b.classList.toggle('sel'); const s = [...document.querySelectorAll('#sheet .pkb.sel')]; if (s.length > 2) s.filter(x => x !== b)[0].classList.remove('sel'); };
  window.g2go = g => { const p = [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id).slice(0, 2); closeSheet(); while (p.length < 2) p.push(null); if (g === 'ttt') tttNew(p); else if (g === 'dot') dotNew(p); else chkNew(p); };
  const pName = (p, i) => p ? kidName(p) : 'Gracz ' + (i + 1);
  const pAv = (p, sz) => p ? avatar(byId('children', p), sz) : '';
  function g2win(p) { if (p) { put('done', { chore: 'gra', who: p, date: today(), pts: 2 }); cheer(p, 2); } }
  // ---- kółko i krzyżyk ----
  let ttt = null;
  window.tttNew = p => { p = p || ttt.p; ttt = { p, b: Array(9).fill(''), t: 0, end: '', sc: (ttt && ttt.p.join() === p.join()) ? ttt.sc : [0, 0] }; frGo('ttt'); };
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  window.tttTap = i => { const g = ttt; if (g.end || g.b[i]) return; g.b[i] = g.t ? 'O' : 'X';
    const w = LINES.find(l => l.every(x => g.b[x] === g.b[i]));
    if (w) { g.end = 'w'; g.win = w; g.sc[g.t]++; g2win(g.p[g.t]); } else if (g.b.every(Boolean)) g.end = 'd'; else g.t ^= 1; frRender(); };
  function vTtt() { const g = ttt;
    const hd = [0, 1].map(i => `<span class="mpl${!g.end && g.t === i ? ' on' : ''}">${pAv(g.p[i], 44)} ${i ? '⭕' : '❌'} ${esc(pName(g.p[i], i))} · ${g.sc[i]}</span>`).join('');
    return bar('Kółko i krzyżyk', hd + `<button class="hb" onclick="tttNew()">Nowa runda</button>`) + `<div class="vw" style="text-align:center"><div class="ttt">${g.b.map((v, i) => `<button class="${g.win && g.win.includes(i) ? 'w' : ''}" onclick="tttTap(${i})">${v === 'X' ? '❌' : v === 'O' ? '⭕' : ''}</button>`).join('')}</div>
      <div style="font-size:38px;font-weight:800;margin-top:14px">${g.end === 'w' ? '🏆 Wygrywa ' + esc(pName(g.p[g.t], g.t)) + '!' : g.end === 'd' ? 'Remis 🤝' : 'Ruch: ' + esc(pName(g.p[g.t], g.t)) + (g.t ? ' ⭕' : ' ❌')}</div></div>`; }
  // ---- warcaby (8×8, bicie obowiązkowe, damka na dalekie pola) ----
  let ck = null;
  window.chkNew = p => { p = p || ck.p; const b = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) b.push((x + y) % 2 && y < 3 ? 'b' : (x + y) % 2 && y > 4 ? 'w' : '');
    ck = { p, b, t: 'w', sel: -1, chain: -1, end: '' }; frGo('chk'); };
  const own = (v, t) => v && v.toLowerCase() === t, isK = v => v === 'W' || v === 'B';
  const DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  function movesOf(i, onlyCap) { const g = ck, v = g.b[i], t = v.toLowerCase(), x0 = i % 8, y0 = i >> 3, fw = t === 'w' ? -1 : 1, caps = [], mv = [];
    DIRS.forEach(([dx, dy]) => { let x = x0 + dx, y = y0 + dy;
      if (isK(v)) { while (x >= 0 && x < 8 && y >= 0 && y < 8 && !g.b[y * 8 + x]) { mv.push({ to: y * 8 + x }); x += dx; y += dy; }
        if (x >= 0 && x < 8 && y >= 0 && y < 8 && g.b[y * 8 + x] && !own(g.b[y * 8 + x], t)) { const cap = y * 8 + x; x += dx; y += dy;
          while (x >= 0 && x < 8 && y >= 0 && y < 8 && !g.b[y * 8 + x]) { caps.push({ to: y * 8 + x, cap }); x += dx; y += dy; } } }
      else { if (x >= 0 && x < 8 && y >= 0 && y < 8) { const j = y * 8 + x;
        if (!g.b[j] && dy === fw) mv.push({ to: j });
        else if (g.b[j] && !own(g.b[j], t)) { const x2 = x + dx, y2 = y + dy; if (x2 >= 0 && x2 < 8 && y2 >= 0 && y2 < 8 && !g.b[y2 * 8 + x2]) caps.push({ to: y2 * 8 + x2, cap: j }); } } } });
    return caps.length || onlyCap ? caps : mv; }
  const anyCap = t => ck.b.some((v, i) => own(v, t) && movesOf(i, true).length);
  function legal(i) { const g = ck; if (!own(g.b[i], g.t)) return []; if (g.chain >= 0) return i === g.chain ? movesOf(i, true) : []; const c = anyCap(g.t); const m = movesOf(i, c); return c ? m.filter(x => x.cap !== undefined) : m; }
  window.chkTap = i => { const g = ck; if (g.end) return;
    if (own(g.b[i], g.t) && g.chain < 0) { g.sel = legal(i).length ? i : -1; return frRender(); }
    if (g.sel < 0) return; const m = legal(g.sel).find(x => x.to === i); if (!m) return;
    g.b[i] = g.b[g.sel]; g.b[g.sel] = ''; if (m.cap !== undefined) g.b[m.cap] = '';
    const y = i >> 3; let crowned = false; if (g.b[i] === 'w' && y === 0) { g.b[i] = 'W'; crowned = true; } if (g.b[i] === 'b' && y === 7) { g.b[i] = 'B'; crowned = true; }
    if (m.cap !== undefined && !crowned && movesOf(i, true).length) { g.chain = i; g.sel = i; return frRender(); }
    g.chain = -1; g.sel = -1; g.t = g.t === 'w' ? 'b' : 'w';
    const can = g.b.some((v, j) => own(v, g.t) && legal(j).length);
    if (!can) { g.end = g.t === 'w' ? 'b' : 'w'; g2win(g.p[g.end === 'w' ? 0 : 1]); }
    frRender(); };
  window.__ck = () => ({ ck, legal });
  // ---- kropki i kreski (5×5 kwadratów) ----
  let dt = null; const DN = 5, DC = ['#5aa9ff', '#ff6b4a'];
  window.dotNew = p => { p = p || dt.p; dt = { p, h: {}, v: {}, box: {}, t: 0, sc: [0, 0], end: false }; frGo('dot'); };
  window.dotTap = (k, id) => { const g = dt; if (g.end || g[k][id] !== undefined) return; g[k][id] = g.t; let got = 0;
    for (let r = 0; r < DN; r++) for (let c = 0; c < DN; c++) { const b = r + '_' + c; if (g.box[b] !== undefined) continue;
      if (g.h[r + '_' + c] !== undefined && g.h[(r + 1) + '_' + c] !== undefined && g.v[r + '_' + c] !== undefined && g.v[r + '_' + (c + 1)] !== undefined) { g.box[b] = g.t; g.sc[g.t]++; got++; } }
    if (!got) g.t ^= 1;
    if (Object.keys(g.box).length === DN * DN) { g.end = true; if (g.sc[0] !== g.sc[1]) g2win(g.p[g.sc[0] > g.sc[1] ? 0 : 1]); }
    frRender(); };
  function vDot() { const g = dt, sz = Math.min(innerHeight - 170, innerWidth - 80), u = sz / (DN * 5 + 1);
    const hd = [0, 1].map(i => `<span class="mpl${!g.end && g.t === i ? ' on' : ''}" style="${!g.end && g.t === i ? 'background:' + DC[i] : ''}">${pAv(g.p[i], 44)} ${esc(pName(g.p[i], i))} · ${g.sc[i]}</span>`).join('');
    let h = `<div class="dots" style="width:${sz}px;height:${sz}px;grid-template-columns:repeat(${DN},${u}px ${4 * u}px) ${u}px;grid-template-rows:repeat(${DN},${u}px ${4 * u}px) ${u}px">`;
    for (let R = 0; R <= 2 * DN; R++) for (let C = 0; C <= 2 * DN; C++) { const r = R >> 1, c = C >> 1;
      if (R % 2 === 0 && C % 2 === 0) h += '<i class="dt"></i>';
      else if (R % 2 === 0) { const id = r + '_' + c, o = g.h[id]; h += `<b class="ln h${o !== undefined ? ' on' : ''}" style="${o !== undefined ? 'background:' + DC[o] : ''}" onclick="dotTap('h','${id}')"></b>`; }
      else if (C % 2 === 0) { const id = r + '_' + c, o = g.v[id]; h += `<b class="ln v${o !== undefined ? ' on' : ''}" style="${o !== undefined ? 'background:' + DC[o] : ''}" onclick="dotTap('v','${id}')"></b>`; }
      else { const o = g.box[r + '_' + c]; h += `<span class="bx" style="${o !== undefined ? 'background:' + DC[o] + '55' : ''}">${o !== undefined && g.p[o] ? avatar(byId('children', g.p[o]), Math.round(u * 2.4)) : ''}</span>`; } }
    h += '</div>';
    const res = g.end ? (g.sc[0] === g.sc[1] ? 'Remis 🤝' : '🏆 Wygrywa ' + esc(pName(g.p[g.sc[0] > g.sc[1] ? 0 : 1], g.sc[0] > g.sc[1] ? 0 : 1)) + '!') : 'Ruch: ' + esc(pName(g.p[g.t], g.t)) + ' – zamknięty kwadrat = ruch jeszcze raz';
    return bar('Kropki i kreski', hd + `<button class="hb" onclick="dotNew()">Nowa gra</button>`) + `<div class="vw" style="text-align:center">${h}<div style="font-size:${g.end ? 38 : 20}px;font-weight:700;margin-top:8px;color:${g.end ? '#f2f2f4' : '#9a9ba3'}">${res}</div></div>`; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .dots{display:inline-grid;margin-top:6px}#fr .dots .dt{background:#f2f2f4;border-radius:50%;z-index:2}
#fr .dots .ln{background:#33343b;border-radius:6px;cursor:pointer;position:relative}#fr .dots .ln.h{height:12px;align-self:center}#fr .dots .ln.v{width:12px;justify-self:center}#fr .dots .ln::after{content:'';position:absolute;top:-14px;left:-6px;right:-6px;bottom:-14px}#fr .dots .ln.v::after{top:-6px;bottom:-6px;left:-14px;right:-14px}
#fr .dots .bx{display:flex;align-items:center;justify-content:center;border-radius:8px;margin:3px}#fr .dots .bx .av{box-shadow:0 0 0 2px #fff6}</style>`);
  function vChk() { const g = ck, L = g.sel >= 0 ? legal(g.sel).map(x => x.to) : [];
    const cnt = t => g.b.filter(v => own(v, t)).length;
    const hd = [['w', 0], ['b', 1]].map(([t, i]) => `<span class="mpl${!g.end && g.t === t ? ' on' : ''}">${pAv(g.p[i], 44)} ${t === 'w' ? '⚪' : '⚫'} ${esc(pName(g.p[i], i))} · ${cnt(t)}</span>`).join('');
    const sz = Math.min(innerHeight - 150, innerWidth - 60);
    return bar('Warcaby', hd + `<button class="hb" onclick="chkNew()">Nowa gra</button>`) + `<div class="vw" style="text-align:center"><div class="chk" style="width:${sz}px;height:${sz}px">${g.b.map((v, i) => `<button class="${((i % 8) + (i >> 3)) % 2 ? 'd' : 'l'}${i === g.sel ? ' s' : ''}${L.includes(i) ? ' m' : ''}" onclick="chkTap(${i})">${v ? `<i class="${v.toLowerCase()}${isK(v) ? ' k' : ''}"></i>` : ''}</button>`).join('')}</div>
      ${g.end ? `<div style="font-size:38px;font-weight:800;margin-top:10px">🏆 Wygrywa ${esc(pName(g.p[g.end === 'w' ? 0 : 1], g.end === 'w' ? 0 : 1))}!</div>` : anyCap(g.t) ? '<div class="lab" style="font-size:20px;margin-top:8px">Bicie jest obowiązkowe</div>' : ''}</div>`; }
  document.head.insertAdjacentHTML('beforeend', `<style>
#fr .ttt{display:inline-grid;grid-template-columns:repeat(3,min(26vh,200px));grid-gap:12px;margin-top:10px}#fr .ttt button{height:min(26vh,200px);border:0;border-radius:22px;background:#2a2b31;font-size:min(16vh,120px);line-height:1}#fr .ttt button.w{background:#2f4a33;box-shadow:inset 0 0 0 4px #7dff8a}
#fr .chk{display:inline-grid;grid-template-columns:repeat(8,1fr);border-radius:14px;overflow:hidden;box-shadow:0 0 0 6px #2a2b31}#fr .chk button{border:0;padding:0;position:relative}#fr .chk .l{background:#e8dcc4}#fr .chk .d{background:#7a5a3c}
#fr .chk .s{background:#c9a227}#fr .chk .m::after{content:'';position:absolute;top:38%;left:38%;width:24%;height:24%;border-radius:50%;background:#7dff8a}
#fr .chk i{position:absolute;top:10%;left:10%;width:80%;height:80%;border-radius:50%;box-shadow:inset 0 -6px 0 #0004,0 3px 6px #0006}#fr .chk i.w{background:#f4f1ea}#fr .chk i.b{background:#222}
#fr .chk i.k::after{content:'♛';position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:4.6vh;color:#c9a227}
</style>`);
  // ---- Koło losowania ----
  const WH_PRE = () => ({ 'Kto?': kids().map(k => k.name), 'Co na obiad?': ['Pizza', 'Naleśniki', 'Spaghetti', 'Zupa pomidorowa', 'Kotlety', 'Pierogi'], 'Co robimy?': ['Spacer', 'Gra planszowa', 'Bajka', 'Rysowanie', 'Rower', 'Pieczenie ciasta'] });
  let wh = null;
  window.whStart = () => { const p = WH_PRE(), own = S.rWheels || {};
    sheet(`<h2>🎡 Koło losowania</h2><div class="btns">${Object.keys(Object.assign({}, p, own)).map(k => `<button class="b pri" style="font-size:20px;padding:14px 20px" onclick="whOpen('${esc(k).replace(/'/g, '')}')">${esc(k)}</button>`).join('')}</div>
      <label>Własne koło – nazwa<input id="whN" placeholder="np. Kto zmywa?"></label><label>Opcje (po przecinku)<input id="whO" placeholder="Alan, Lea, Noemi, Jeremi"></label><div class="row2"><button class="b" onclick="whSave()">Zapisz i kręć</button></div>`); };
  window.whSave = () => { const n = $('#whN').value.trim(), o = $('#whO').value.split(',').map(x => x.trim()).filter(Boolean); if (!n || o.length < 2) return toast('Nazwa i min. 2 opcje');
    S.rWheels = Object.assign({}, S.rWheels, { [n]: o }); saveAll(); whOpen(n); };
  window.whOpen = n => { const o = (S.rWheels || {})[n] || WH_PRE()[n]; if (!o || o.length < 2) return toast('Za mało opcji'); closeSheet(); wh = { n, o, a: 0, res: '' }; frGo('wheel'); setTimeout(whDraw, 30); };
  const WC = ['#ef4444', '#f59e0b', '#16a34a', '#0ea5e9', '#7c3aed', '#db2777', '#14b8a6', '#f97316', '#65a30d', '#6366f1'];
  function whDraw() {
    const c = $('#whC'); if (!c || !wh) return; const x = c.getContext('2d'), R = c.width / 2, n = wh.o.length, st = 2 * Math.PI / n;
    x.clearRect(0, 0, c.width, c.height); x.save(); x.translate(R, R); x.rotate(wh.a);
    wh.o.forEach((t, i) => { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 6, i * st, (i + 1) * st); x.fillStyle = WC[i % WC.length]; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke();
      x.save(); x.rotate(i * st + st / 2); x.fillStyle = '#fff'; x.font = 'bold ' + Math.max(18, Math.min(40, 300 / n)) + 'px sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(t.length > 16 ? t.slice(0, 15) + '…' : t, R - 26, 0); x.restore(); });
    x.restore(); x.beginPath(); x.arc(R, R, 34, 0, 7); x.fillStyle = '#fff'; x.fill();
  }
  window.whSpin = () => {
    if (wh.spin) return; wh.spin = 1; wh.res = ''; frRender(); setTimeout(whDraw, 0);
    const n = wh.o.length, st = 2 * Math.PI / n, win = Math.floor(Math.random() * n), a0 = wh.a;
    // wskaźnik u góry (−90°): środek wygranego pola ma tam trafić
    const target = -Math.PI / 2 - (win * st + st / 2), full = 2 * Math.PI;
    const end2 = a0 + 6 * full + (((target - a0) % full) + full) % full, T = 4500, t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - p, 4); wh.a = a0 + (end2 - a0) * e; whDraw();
      if (p < 1) requestAnimationFrame(step); else { wh.spin = 0; wh.res = wh.o[win]; frRender(); setTimeout(whDraw, 0); } };
    requestAnimationFrame(step);
  };
  function vWheel() {
    const sz = Math.min(innerHeight - 200, innerWidth - 80, 820);
    return bar('🎡 ' + esc(wh.n), `<button class="hb" onclick="whStart()">Inne koło</button>`) + `<div class="vw" style="text-align:center;padding-top:30px"><div style="position:relative;display:inline-block"><div style="position:absolute;left:50%;top:-34px;transform:translateX(-50%);font-size:54px;z-index:2">🔻</div><canvas id="whC" width="${sz}" height="${sz}" onclick="whSpin()"></canvas></div>
      <div style="font-size:44px;font-weight:900;min-height:60px">${wh.res ? '🎉 ' + esc(wh.res) + '!' : wh.spin ? '' : 'Dotknij koła, żeby zakręcić'}</div></div>`;
  }

  // tło pulpitu: rozmyte zdjęcie z ramki, zmiana co 5 min
  let bgB = 0;
  function bgNext() { const L = phList(); if (!L.length) return; const p = 'https://' + location.host + '/ph' + L[Math.floor(Math.random() * L.length)].split('/').map(encodeURIComponent).join('/');
    const nx = $('#bg' + (bgB ^ 1)), cu = $('#bg' + bgB); nx.onload = () => { nx.classList.add('on'); cu.classList.remove('on'); bgB ^= 1; }; nx.src = p; }
  setTimeout(bgNext, 3000); setInterval(bgNext, 5 * 6e4);

  // plakaty/druk na ramce: pokaż na ekranie zamiast drukowania
  printHtml = function (html) {
    const d = document.createElement('div'); d.id = 'pv';
    d.innerHTML = '<iframe></iframe><button onclick="this.parentNode.remove()">✕ Zamknij</button>'; document.body.appendChild(d);
    d.querySelector('iframe').srcdoc = html.replace('<style>', '<style>body{background:#fff;margin:24px;zoom:1.25}');
  };
  document.head.insertAdjacentHTML('beforeend', '<style>#pv{position:fixed;top:0;left:0;right:0;bottom:0;z-index:96;background:#000}#pv iframe{width:100%;height:100%;border:0;background:#fff}#pv button{position:absolute;top:16px;right:20px;border:0;border-radius:18px;background:#1b1c20;color:#f2f2f4;font:inherit;font-size:22px;padding:14px 22px;box-shadow:0 4px 16px #0008}</style>');

  // ---- blokada (PIN rodzica) ----
  let unlockT = 0;
  const lockOn = k => { const L = S.rLock || {}; return L.on && L.pin && (L.items || { opts: 1, rodzina: 1 })[k] && Date.now() > unlockT; };
  const guard = (k, fn) => lockOn(k) ? pinAsk('Blokada – PIN rodzica', [S.rLock.pin], () => { unlockT = Date.now() + 3 * 6e4; fn(); }) : fn();
  { const g0 = window.frGo; window.frGo = v => {
      if (v && v.startsWith('p:')) { const k = byId('children', v.slice(2)); return pinAsk(k ? k.name : 'Osoba', [k && k.fpin, k && k.fpin && S.rLock && S.rLock.pin], () => g0(v)); }
      const key = { opts: 'opts', cal: 'cal', plan: 'plan', dom: 'dom' }[v]; key ? guard(key, () => g0(v)) : g0(v); }; }
  { const r0 = window.frRodzina; window.frRodzina = t => guard(t === 'shop' ? 'shop' : t === 'sos' ? 'ice' : 'rodzina', () => r0(t)); }
  { const s0 = window.frSos; window.frSos = () => guard('sos', s0); }
  { const g1 = window.frGames; window.frGames = () => guard('games', g1); }
  // ---- dodawanie wydarzenia do kalendarza (strona osoby) ----
  window.evAdd = id => {
    const k = byId('children', id), cals = S.rCals.filter(c => c.on), def = (k && k.fcal) || (cals[0] && cals[0].id) || '';
    if (!cals.length) return toast('Najpierw wybierz kalendarze w telefonie (Ramka w domu → Kalendarze)');
    const d = new Date(Date.now() + 36e5); d.setMinutes(0);
    sheet(`<h2>＋ Nowe w kalendarzu – ${esc(k.name)}</h2>
      <div class="btns" id="evT">${[['📅', 'Wydarzenie'], ['🤝', 'Spotkanie'], ['🔔', 'Przypomnienie']].map(([e, t], i) => `<button class="b${i ? '' : ' pri'}" data-e="${e}">${e} ${t}</button>`).join('')}</div>
      <label>Co?<input id="evN" placeholder="np. Dentysta, Urodziny babci, Zebranie w szkole"></label>
      <div class="row2" style="justify-content:flex-start"><label style="flex:1">Dzień<input id="evD" type="date" value="${dstr(d)}"></label><label style="flex:1;margin-left:10px">Godzina<input id="evH" type="time" value="${String(d.getHours()).padStart(2, '0')}:00"></label></div>
      <label><input type="checkbox" id="evA"> Cały dzień</label>
      <label>Ile trwa<select id="evL"><option value="15">15 min</option><option value="30">30 min</option><option value="60" selected>1 godz.</option><option value="120">2 godz.</option><option value="240">4 godz.</option></select></label>
      <label>Przypomnienie<select id="evR"><option value="">bez</option><option value="10">10 min przed</option><option value="30" selected>30 min przed</option><option value="60">1 godz. przed</option><option value="1440">1 dzień przed</option></select></label>
      <label>Kalendarz<select id="evC">${cals.map(c => `<option value="${esc(c.id)}"${c.id === def ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>Gdzie (opcjonalnie)<input id="evW"></label>
      <div class="row2"><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="evOk">Zapisz w kalendarzu</button></div>`);
    let em = '📅'; $$('#evT .b').forEach(b => b.onclick = () => { em = b.dataset.e; $$('#evT .b').forEach(x => x.classList.toggle('pri', x === b)); });
    $('#evOk').onclick = async () => {
      const t = $('#evN').value.trim(); if (!t) return toast('Wpisz, co to jest');
      const all = $('#evA').checked, [y, mo, da] = $('#evD').value.split('-').map(Number), [hh, mm] = $('#evH').value.split(':').map(Number);
      const s = all ? new Date(y, mo - 1, da) : new Date(y, mo - 1, da, hh, mm), e = all ? new Date(y, mo - 1, da + 1) : new Date(s.getTime() + (+$('#evL').value) * 6e4);
      $('#evOk').disabled = true; toast('Zapisuję…');
      const x = await post(S.url, { key: S.key, action: 'addev', cal: $('#evC').value, t: (em === '📅' ? '' : em + ' ') + t + ' (' + k.name + ')', s: s.getTime(), e: e.getTime(), all: all ? 1 : 0, rem: $('#evR').value, loc: $('#evW').value.trim() });
      if (x && x.ok) { closeSheet(); toast('✓ Dodano do kalendarza'); loadEv(); } else { $('#evOk').disabled = false; toast('Nie udało się: ' + ((x && x.err) || 'brak odpowiedzi'), 6000); }
    };
  };

  // ================= DOM – Smart Life (Tuya) =================
  let dom = ST.get('rDom', null), domAt = 0, domBusy = false;
  const isLight = d => /^(dj|dd|fwd|dc|tgq|tgkg|xdd)$/.test(d.cat), swCode = d => { const c = (d.st || []).find(x => /^switch_led$|^switch$|^switch_1$/.test(x.code)); return c ? c.code : null; };
  const stOf = (d, c) => { const x = (d.st || []).find(y => y.code === c); return x ? x.value : undefined; };
  window.domSum = () => { if (!dom) return '—'; const on = dom.filter(d => swCode(d) && stOf(d, swCode(d))).length; return on + ' wł.'; };
  window.domLoad = async manual => { if (!S.url || domBusy) return; domBusy = true;
    try { const r = await post(S.url, { key: S.key, action: 'tuya', op: 'list' });
      if (r && r.ok) { dom = r.dev; domAt = Date.now(); ST.set('rDom', dom); if (frView === 'dom' || frView === 'home') frRender(); }
      else if (manual) toast('Smart Life: ' + ((r && r.err) || 'brak odpowiedzi'), 6000); } finally { domBusy = false; } };
  window.domTog = async (id, val) => { const d = dom.find(x => x.id === id), c = swCode(d); if (!c) return;
    const st = d.st.find(x => x.code === c); st.value = val === undefined ? !st.value : val; frRender();
    const r = await post(S.url, { key: S.key, action: 'tuya', op: 'cmd', id, code: c, value: st.value }); if (!r || !r.ok) { toast('Nie udało się: ' + ((r && r.err) || ''), 5000); st.value = !st.value; frRender(); } };
  window.domAll = async on => { const L = (dom || []).filter(d => isLight(d) && swCode(d) && d.on); for (const d of L) { await domTog(d.id, on); } };
  function sensTxt(d) { const out = [], v = c => stOf(d, c);
    const t = v('va_temperature') ?? v('temp_current') ?? v('temp_indoor'); if (t !== undefined) out.push('🌡️ ' + (Math.abs(t) > 60 ? t / 10 : t) + '°');
    const h = v('va_humidity') ?? v('humidity_value') ?? v('humidity_indoor'); if (h !== undefined) out.push('💧 ' + (h > 100 ? h / 10 : h) + '%');
    if (v('doorcontact_state') !== undefined) out.push(v('doorcontact_state') ? '🚪 otwarte' : '🚪 zamknięte');
    if (v('pir') !== undefined) out.push(v('pir') === 'pir' ? '🚶 ruch' : '🚶 spokój');
    if (v('smoke_sensor_status') !== undefined) out.push('🔥 ' + v('smoke_sensor_status'));
    if (v('watersensor_state') !== undefined) out.push('💦 ' + v('watersensor_state'));
    const b = v('battery_percentage') ?? v('va_battery'); if (b !== undefined) out.push('🔋 ' + b + '%');
    return out.join(' · '); }
  function vDom() {
    if (Date.now() - domAt > 3e4) domLoad();
    let h = bar('💡 Dom – Smart Life', `<button class="hb" onclick="domAll(true)">💡 Wszystkie WŁ</button><button class="hb" onclick="domAll(false)">🌑 Wszystkie WYŁ</button><button class="hb" onclick="domLoad(true)">↻</button>`) + '<div class="vw">';
    if (!dom) return h + '<p class="lab" style="font-size:20px">Wczytuję urządzenia… Jeśli długo nic: w telefonie AS Rodzina → Ramka w domu → Smart Life wpisz klucze Tuya.</p></div>';
    const sw = dom.filter(d => swCode(d)), se = dom.filter(d => !swCode(d) && sensTxt(d));
    h += `<div class="lab" style="margin:4px 0 8px">PRZEŁĄCZNIKI I ŚWIATŁA</div><div class="dgrid">${sw.map(d => { const on = !!stOf(d, swCode(d));
      return `<button class="dv${on ? ' on' : ''}${d.on ? '' : ' off'}" onclick="domTog('${d.id}')"><span class="ic" style="background:${on ? '#f5d54733' : '#33343b'}">${isLight(d) ? '💡' : '🔌'}</span><b>${esc(d.n)}</b><span class="lab">${d.on ? (on ? 'włączone' : 'wyłączone') : 'offline'}</span></button>`; }).join('')}</div>`;
    if (se.length) h += `<div class="lab" style="margin:16px 0 8px">CZUJNIKI</div><div class="dgrid">${se.map(d => `<div class="dv${d.on ? '' : ' off'}"><span class="ic" style="background:#5aa9ff33">📟</span><b>${esc(d.n)}</b><span class="lab">${sensTxt(d)}</span></div>`).join('')}</div>`;
    return h + '</div>'; }
  setInterval(() => { if (frView === 'dom' || frView === 'home') domLoad(); }, 6e4); setTimeout(domLoad, 5000);
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));grid-gap:12px}
#fr .dv{border:0;border-radius:22px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:16px;text-align:left;display:flex;flex-direction:column}#fr .dv b{font-size:20px;font-weight:500;margin:6px 0 2px}
#fr .dv.on{background:#3a3520;box-shadow:inset 0 0 0 2px #f5d547}#fr .dv.off{opacity:.45}</style>`);

  // ================= CZAS – minutnik, stoper, budzik =================
  let tm = { tab: 'tim', end: 0, left: 0, run: false, sw: 0, swStart: 0, laps: [] }, ringOn = false, actx = null, ringT = null;
  if (!S.rAlarms) S.rAlarms = [];
  const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
  window.alNext = () => { const n = new Date(), nm = n.getHours() * 60 + n.getMinutes(), dw = (n.getDay() + 6) % 7 + 1; let best = null;
    (S.rAlarms || []).filter(a => a.on).forEach(a => { const [h, m] = a.t.split(':').map(Number), am = h * 60 + m;
      for (let d = 0; d < 8; d++) { const w = (dw - 1 + d) % 7 + 1; if (a.days && a.days.length && !a.days.includes(w)) continue; if (d === 0 && am <= nm) continue; const score = d * 1440 + am; if (!best || score < best.s) best = { s: score, t: a.t, d }; break; } });
    return best ? best.t + (best.d === 1 ? ' jutro' : best.d > 1 ? ' ' + RDOW[((dw - 1 + best.d) % 7)] : '') : ''; };
  function beep() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      [0, .25, .5].forEach(t => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.type = 'square'; g.gain.value = .25; o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .15); }); } catch (e) { } }
  window.ring = (title, snooze) => { if (ringOn) return; ringOn = true; if (ssOn) ssHide(); if (N && N.bright) N.bright(1);
    const d = document.createElement('div'); d.id = 'ring'; d.innerHTML = `<div class="rc">${hm(new Date())}</div><div class="rt">${esc(title)}</div><div class="rb">${snooze ? '<button onclick="ringStop(5)">😴 Drzemka 5 min</button>' : ''}<button class="st" onclick="ringStop()">✋ STOP</button></div>`;
    document.body.appendChild(d); beep(); ringT = setInterval(beep, 1200); };
  window.ringStop = sn => { ringOn = false; clearInterval(ringT); const d = $('#ring'); if (d) d.remove(); if (N && N.bright) N.bright(-1); last = Date.now();
    if (sn) { const t = new Date(Date.now() + sn * 6e4); S.rSnooze = { at: t.getTime() }; saveAll(); } };
  let alFired = '';
  setInterval(() => {
    if (tm.run && tm.end && Date.now() >= tm.end) { tm.run = false; tm.end = 0; ring('⏲️ Koniec minutnika!'); }
    const n = new Date(), key = dstr(n) + ' ' + hm(n), dw = (n.getDay() + 6) % 7 + 1;
    if (alFired !== key) (S.rAlarms || []).forEach(a => { if (a.on && a.t === hm(n) && (!a.days || !a.days.length || a.days.includes(dw))) { alFired = key; ring('⏰ ' + (a.label || 'Budzik') + ' ' + a.t, true); if (!a.days || !a.days.length) { a.on = false; saveAll(); } } });
    if (S.rSnooze && Date.now() >= S.rSnooze.at) { S.rSnooze = null; saveAll(); ring('⏰ Drzemka minęła', true); }
    if (frView === 'time') { const e = $('#tmBig'); if (e) e.textContent = tm.tab === 'tim' ? fmt(tm.run ? tm.end - Date.now() : tm.left) : fmt(tm.sw + (tm.swStart ? Date.now() - tm.swStart : 0)); }
  }, 250);
  window.tmTab = t => { tm.tab = t; frRender(); };
  window.tmAdd = min => { if (tm.run) tm.end += min * 6e4; else tm.left += min * 6e4; frRender(); };
  window.tmGo = () => { if (tm.run) { tm.left = tm.end - Date.now(); tm.run = false; } else if (tm.left > 0) { tm.end = Date.now() + tm.left; tm.run = true; } frRender(); };
  document.addEventListener('touchstart', () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }, { once: true, capture: true });
  window.tmReset = () => { tm.run = false; tm.left = 0; tm.end = 0; frRender(); };
  window.swGo = () => { if (tm.swStart) { tm.sw += Date.now() - tm.swStart; tm.swStart = 0; } else tm.swStart = Date.now(); frRender(); };
  window.swLap = () => { if (tm.swStart) { tm.laps.unshift(tm.sw + Date.now() - tm.swStart); frRender(); } };
  window.swReset = () => { tm.sw = 0; tm.swStart = 0; tm.laps = []; frRender(); };
  window.alAdd = i => { const a = i >= 0 ? S.rAlarms[i] : { t: '07:00', days: [1, 2, 3, 4, 5], label: '', on: true };
    sheet(`<h2>⏰ ${i >= 0 ? 'Budzik' : 'Nowy budzik'}</h2><label>Godzina<input id="alT" type="time" value="${a.t}"></label><label>Opis<input id="alL" value="${esc(a.label || '')}" placeholder="np. Pobudka, Przedszkole"></label>
      <p class="mut">Dni (żaden = jednorazowo):</p><div class="days" id="alD">${RDOW.map((d, j) => `<button class="chip${(a.days || []).includes(j + 1) ? ' on' : ''}" data-d="${j + 1}">${d}</button>`).join('')}</div>
      <div class="row2">${i >= 0 ? `<button class="b danger" onclick="S.rAlarms.splice(${i},1);saveAll();closeSheet();frRender()">Usuń</button>` : ''}<button class="b pri" id="alOk">Zapisz</button></div>`);
    let days = (a.days || []).slice(); $$('#alD .chip').forEach(b => b.onclick = e => { e.stopPropagation(); const d = +b.dataset.d; days = days.includes(d) ? days.filter(x => x !== d) : days.concat(d); b.classList.toggle('on', days.includes(d)); });
    $('#alOk').onclick = () => { Object.assign(a, { t: $('#alT').value || '07:00', label: $('#alL').value.trim(), days: days.sort(), on: true }); if (i < 0) S.rAlarms.push(a); S.rAlarms = S.rAlarms.slice(); saveAll(); closeSheet(); frRender(); }; };
  window.alTog = i => { S.rAlarms[i].on = !S.rAlarms[i].on; S.rAlarms = S.rAlarms.slice(); saveAll(); frRender(); };
  function vTime() {
    const tabs = [['tim', '⏲️ Minutnik'], ['sw', '⏱️ Stoper'], ['al', '⏰ Budzik']].map(([k, l]) => `<button class="hb${tm.tab === k ? ' pri' : ''}" onclick="tmTab('${k}')">${l}</button>`).join('');
    let h = bar('Czas', tabs) + '<div class="vw" style="text-align:center">';
    if (tm.tab === 'tim') h += `<div id="tmBig" class="tbig">${fmt(tm.run ? tm.end - Date.now() : tm.left)}</div><div class="btns" style="justify-content:center">${[1, 3, 5, 10, 15, 30, 60].map(m => `<button class="hb" onclick="tmAdd(${m})">+${m} min</button>`).join('')}</div>
      <div class="btns" style="justify-content:center;margin-top:16px"><button class="hb pri big2" onclick="tmGo()">${tm.run ? '⏸ Pauza' : '▶ Start'}</button><button class="hb big2" onclick="tmReset()">↺ Zeruj</button></div>`;
    else if (tm.tab === 'sw') h += `<div id="tmBig" class="tbig">${fmt(tm.sw + (tm.swStart ? Date.now() - tm.swStart : 0))}</div><div class="btns" style="justify-content:center"><button class="hb pri big2" onclick="swGo()">${tm.swStart ? '⏸ Stop' : '▶ Start'}</button><button class="hb big2" onclick="swLap()">🏁 Okrążenie</button><button class="hb big2" onclick="swReset()">↺ Zeruj</button></div>
      <div style="margin-top:14px;font-size:22px">${tm.laps.map((l, i) => `<div class="lab" style="font-size:22px">#${tm.laps.length - i} &nbsp; ${fmt(l)}</div>`).join('')}</div>`;
    else h += `<div style="max-width:760px;margin:0 auto;text-align:left">${(S.rAlarms || []).map((a, i) => `<div class="k" style="display:flex;align-items:center;margin-bottom:10px"><span class="thin" style="font-size:56px;color:${a.on ? '#7dff8a' : '#9a9ba3'}" onclick="alAdd(${i})">${a.t}</span><span style="flex:1;margin-left:20px" onclick="alAdd(${i})"><b>${esc(a.label || 'Budzik')}</b><br><span class="lab">${a.days && a.days.length ? a.days.map(d => RDOW[d - 1]).join(' ') : 'jednorazowo'}</span></span><button class="hb${a.on ? ' pri' : ''}" onclick="alTog(${i})">${a.on ? 'WŁ' : 'WYŁ'}</button></div>`).join('') || '<p class="lab" style="font-size:20px">Brak budzików</p>'}
      <button class="hb pri big2" onclick="alAdd(-1)">＋ Dodaj budzik</button></div>`;
    return h + '</div>'; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .tbig{font-family:Roboto,sans-serif;font-weight:200;font-size:200px;color:#7dff8a;text-shadow:0 0 18px rgba(125,255,138,.45);line-height:1.1;margin:10px 0 20px}#fr .big2{font-size:28px;padding:18px 30px}
#ring{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99;background:#1b1c20;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:rng 1s infinite}
#ring .rc{font-family:Roboto,sans-serif;font-weight:200;font-size:180px;color:#7dff8a;text-shadow:0 0 22px rgba(125,255,138,.5)}#ring .rt{font-size:46px;color:#f5b544;margin:10px 0 40px}
#ring .rb button{border:0;border-radius:28px;font:inherit;font-size:34px;padding:24px 40px;margin:0 12px;background:#2a2b31;color:#f2f2f4}#ring .rb .st{background:#ff6b4a;color:#fff}
@keyframes rng{50%{background:#2a2420}}</style>`);

  // aktualizacja z Opcji ramki: sprawdź → od razu zaproponuj instalację
  window.frUpd = async () => { await checkUpd(true); if (typeof UPD !== 'undefined' && UPD)
    sheet(`<h2>⬆️ Dostępna wersja ${esc(UPD.v)}</h2><p>Masz ${esc(appVer())}. Ramka pobierze plik z Dysku i otworzy instalator – stuknij w nim <b>Zainstaluj</b>. Po instalacji AS Ramka uruchomi się sama.</p><div class="row2"><button class="b" onclick="closeSheet()">Później</button><button class="b pri" onclick="closeSheet();doUpd()">Pobierz i zainstaluj</button></div>`); };
  frApply();
  frView = 'home'; frRender();
  setTimeout(() => { loadWx(); loadEv(); }, 1500);
  // po synchronizacji odśwież ekran ramki
  { const r0 = render; render = function () { r0(); if (frView && !ssOn) frRender(); }; }
}

// ---------- zdjęcie osoby (avatar), plan lekcji, lista marzeń, strona osoby ----------
// children.photo: dataURL 240 px   lessons: {who, d1..d5: "8:00 Matematyka\n8:55 Polski"}   wishes: {who, name, note, done}
{ const av0 = avatar; avatar = function (k, sz = 44) { return k && k.photo ? `<div class="av" style="width:${sz}px;height:${sz}px;background:center/cover url(${k.photo})"></div>` : av0(k, sz); }; }
function photoPick(id) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
    const s = 240, c = document.createElement('canvas'); c.width = c.height = s; const m = Math.min(im.width, im.height);
    c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, s, s);
    const k = byId('children', id); k.photo = c.toDataURL('image/jpeg', .75); put('children', k); toast('Zdjęcie zapisane'); refreshAll(); }; im.src = r.result; }; r.readAsDataURL(f); };
  i.click();
}
function lessonsOf(id) { return live('lessons').find(l => l.who === id); }
function lessonsDlg(id) {
  const l = lessonsOf(id) || { who: id };
  sheet(`<h2>Plan lekcji – ${esc(kidName(id))}</h2><p class="mut">Jedna lekcja w linii, np. „8:00 Matematyka”.</p>${[1, 2, 3, 4, 5].map(d => `<label>${['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek'][d - 1]}<textarea id="ld${d}" rows="4">${esc(l['d' + d] || '')}</textarea></label>`).join('')}<div class="row2"><button class="b pri" id="lOk">Zapisz</button></div>`);
  $('#lOk').onclick = () => { [1, 2, 3, 4, 5].forEach(d => l['d' + d] = $('#ld' + d).value.trim()); put('lessons', l); closeSheet(); refreshAll(); };
}
function wishDlg(who, id) {
  const w = id ? byId('wishes', id) : { who };
  sheet(`<h2>${id ? 'Marzenie' : 'Nowe marzenie'} – ${esc(kidName(who))}</h2><label>O czym marzysz?<input id="wN" value="${esc(w.name || '')}" placeholder="np. rower, wyjazd nad morze"></label><label>Notatka / link<input id="wO" value="${esc(w.note || '')}"></label>
  <div class="row2">${id ? '<button class="b danger" id="wDel">Usuń</button>' : ''}<button class="b pri" id="wOk">Zapisz</button></div>`);
  if (id) $('#wDel').onclick = () => { del('wishes', id); closeSheet(); refreshAll(); };
  $('#wOk').onclick = () => { const n = $('#wN').value.trim(); if (!n) return toast('Wpisz marzenie'); put('wishes', Object.assign(w, { name: n, note: $('#wO').value.trim() })); closeSheet(); refreshAll(); };
}
function wishTog(id) { const w = byId('wishes', id); w.done = w.done ? 0 : today(); put('wishes', w); if (w.done) cheer(w.who, '🌟'); refreshAll(); }
function personHtml(id, big) {
  const k = byId('children', id); if (!k) return '';
  const td = today(), dw = (new Date().getDay() + 6) % 7 + 1;
  const ch = choresFor(td).filter(c => c.who === id || c.who === 'all' || (c.who === 'adults' && isAdult(k)));
  const acts = (typeof actsOn === 'function' ? actsOn(td) : []).filter(a => !a.child || a.child === id);
  const L = lessonsOf(id), W = live('wishes').filter(w => w.who === id).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  const box = (t, inner, btn) => `<div class="pbox"><div class="rowb"><h3>${t}</h3>${btn || ''}</div>${inner}</div>`;
  let h = `<div class="phead">${avatar(k, big ? 130 : 80)}<div><h2>${esc(k.name)}</h2><div class="pts">${points(id)} ⭐${streak(id) > 1 ? ` · 🔥 ${streak(id)} dni z rzędu` : ''} · ten tydzień +${weekPts(id)}</div><button class="b sm" onclick="photoPick('${id}')">📷 Zmień zdjęcie</button></div></div><div class="pgrid">`;
  h += box('✅ Moje zadania na dziś', ch.map(c => { const ok = doneOf(c.id, td).some(x => x.who === id || c.who === id);
    return `<button class="chore${ok ? ' ok' : ''}" onclick="tickChore('${c.id}','${td}')"><i>${c.ico || '⭐'}</i><span>${esc(c.name)}</span><b>${ok ? '✓' : '+' + (c.pts || 0)}</b></button>`; }).join('') || '<p class="mut">Brak zadań na dziś 🎉</p>', `<button class="b sm" onclick="choreDlg()">＋</button>`)
    + (acts.length ? `<div style="margin-top:8px">${acts.map(a => `<div class="mut">🕒 ${esc(a.time || '')} ${esc(a.name)}${a.place ? ' · ' + esc(a.place) : ''}</div>`).join('')}</div>` : '');
  let lt = '';
  if (L) { lt = '<div class="lgrid">' + [1, 2, 3, 4, 5].map(d => `<div class="${d === dw ? 'td' : ''}"><b>${RDOW[d - 1]}</b>${(L['d' + d] || '').split('\n').filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('') || '<div class="mut">—</div>'}</div>`).join('') + '</div>'; }
  h += box('📚 Plan lekcji', lt || '<p class="mut">Dodaj plan lekcji ✎</p>', `<button class="b sm" onclick="lessonsDlg('${id}')">✎</button>`);
  h += box('🌈 Lista marzeń', W.map(w => `<div class="wish${w.done ? ' ok' : ''}"><button onclick="wishTog('${w.id}')">${w.done ? '🌟' : '☆'}</button><span onclick="wishDlg('${id}','${w.id}')">${esc(w.name)}${w.note ? `<small>${esc(w.note)}</small>` : ''}</span></div>`).join('') || '<p class="mut">Jeszcze pusto – dopisz marzenie!</p>', `<button class="b sm" onclick="wishDlg('${id}')">＋</button>`);
  const R = live('rewards').sort((a, b) => a.cost - b.cost), p = points(id);
  h += box('🎁 Nagrody', R.map(r => `<div class="prow"><b>${r.ico || '🎁'} ${esc(r.name)}</b><span>${r.cost} ⭐</span>${p >= r.cost ? `<button class="b sm pri" onclick="claimFor('${r.id}','${id}')">Odbierz</button>` : `<small class="mut" style="width:auto">brakuje ${r.cost - p}</small>`}</div>`).join('') || '<p class="mut">Brak nagród</p>');
  if (!window.FRAME) {
    const cals = (frRec().rCals || []).filter(c => c.on);
    h += box('🖼️ Na ramce', `<div class="prow"><b>PIN do strony na ramce</b><span>${k.fpin ? '🔒 ustawiony' : 'brak'}</span><button class="b sm" onclick="pinSet('PIN dla ${esc(k.name)}',p=>{const x=byId('children','${id}');x.fpin=p;put('children',x);render()})">${k.fpin ? 'Zmień' : 'Ustaw'}</button></div>
      <label>Kalendarz do dodawania wydarzeń z ramki<select onchange="const x=byId('children','${id}');x.fcal=this.value;put('children',x)"><option value="">— pierwszy zaznaczony —</option>${cals.map(c => `<option value="${esc(c.id)}"${k.fcal === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`);
  } else h += box('📅 Kalendarz', `<button class="b pri" style="font-size:20px;padding:14px 22px" onclick="evAdd('${id}')">＋ Dodaj wydarzenie / przypomnienie</button><p class="mut">Spotkanie, wizyta, przypomnienie – trafi do kalendarza Google.</p>`);
  return h + '</div>';
}
function claimFor(rid, who) { const r = byId('rewards', rid); if (points(who) < r.cost) return; put('claims', { reward: rid, who, date: today(), cost: r.cost }); cheer(who, -r.cost); toast(`🎁 ${kidName(who)}: ${r.name}`); refreshAll(); }
PAGES.kidp = { title: p => kidName(p.id), r: p => personHtml(p.id) };
document.head.insertAdjacentHTML('beforeend', `<style>
.phead{display:flex;align-items:center;margin-bottom:12px}.phead .av{margin-right:16px;flex:none;box-shadow:0 3px 12px #0003}.phead h2{margin:0}.phead .pts{color:var(--warn);font-weight:700;margin:4px 0 8px}
.pgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));grid-gap:12px}.pbox{background:var(--card);border-radius:16px;padding:12px 14px}.pbox h3{margin:0 0 8px}
.lgrid{display:grid;grid-template-columns:repeat(5,1fr);grid-gap:6px;font-size:13px}.lgrid>div{background:var(--chip);border-radius:10px;padding:6px}.lgrid .td{outline:2px solid var(--pri)}.lgrid b{display:block;margin-bottom:3px}
.wish{display:flex;align-items:center;padding:6px 0;border-bottom:1px solid var(--ln)}.wish button{border:0;background:none;font-size:24px;margin-right:8px;color:var(--warn)}.wish span{flex:1}.wish small{display:block;color:var(--mut)}.wish.ok span{opacity:.6}
</style>`);

// ---------- PIN (blokada ramki i PIN-y osób) ----------
function pinHash(p) { let h = 5381; const s = 'asr:' + p; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); }
function pinAsk(title, hashes, ok) {
  hashes = hashes.filter(Boolean); if (!hashes.length) return ok();
  let v = '';
  sheet(`<h2 style="text-align:center">🔒 ${esc(title)}</h2><div id="pinD" class="pinD"></div><div class="pinK">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✕'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`);
  const D = () => { $('#pinD').innerHTML = '●'.repeat(v.length) || '<span class="mut">wpisz PIN</span>'; }; D();
  $$('#sheet .pinK button').forEach(b => b.onclick = () => { const k = b.dataset.k;
    if (k === '✕') return closeSheet(); if (k === '⌫') v = v.slice(0, -1); else if (v.length < 8) v += k; D();
    if (v.length >= 4 && hashes.includes(pinHash(v))) { closeSheet(); ok(); }
    else if (v.length >= 8) { v = ''; D(); toast('Zły PIN'); } });
}
function pinSet(title, cb) {
  const p = prompt(title + '\n(4–8 cyfr, puste = bez PIN-u)'); if (p === null) return;
  if (p && !/^\d{4,8}$/.test(p)) return toast('PIN: 4–8 cyfr'); cb(p ? pinHash(p) : '');
}
document.head.insertAdjacentHTML('beforeend', `<style>.pinD{text-align:center;font-size:40px;letter-spacing:10px;min-height:56px;margin:8px 0}
.pinK{display:grid;grid-template-columns:repeat(3,96px);grid-gap:12px;justify-content:center;margin:10px 0 6px}.pinK button{height:80px;border:0;border-radius:20px;background:var(--chip);color:var(--tx);font:inherit;font-size:32px;font-weight:500}</style>`);

// ---------- jak dodać kalendarz innej osoby ----------
function calHelp() {
  sheet(`<h2>＋ Dodaj kalendarz (np. żony)</h2>
  <p>Kalendarze pobiera skrypt arkusza z <b>Twojego konta Google</b>. Żeby dodać kalendarz innej osoby, ona udostępnia go Tobie – raz:</p>
  <ol style="line-height:1.6"><li>Na <b>jej</b> telefonie lub komputerze otwórz <b>calendar.google.com</b> (na telefonie: Chrome → ⋮ → Wersja na komputer).</li>
  <li>Po lewej przy jej kalendarzu: ⋮ → <b>Ustawienia i udostępnianie</b>.</li>
  <li><b>Udostępnij określonym osobom</b> → ＋ Dodaj osoby → wpisz <b>Twój e-mail Google</b> → uprawnienia: <b>Wyświetlanie wszystkich szczegółów</b> → Wyślij.</li>
  <li>U siebie otwórz e-mail z zaproszeniem i kliknij link (kalendarz pojawi się w Twoim Kalendarzu Google).</li>
  <li>Wróć tutaj i stuknij <b>Pobierz listę kalendarzy</b> – zaznacz nowy kalendarz.</li></ol>
  <p class="mut">Tak samo dodasz kalendarz szkoły, przedszkola czy pracy. Nic nie wygasa i nie trzeba logować się na ramce.</p>
  <div class="row2"><button class="b" onclick="closeSheet()">Zamknij</button><button class="b pri" onclick="closeSheet();window.FRAME ? frCals() : frCalsPhone()">Pobierz listę kalendarzy</button></div>`);
}

// ---------- AS Rodzina (telefon): sterowanie ramką ----------
function frRec() { return byId('frame', 'frame') || { id: 'frame', rDrive: 'https://drive.google.com/drive/folders/1C1fXvBjt7fvFrzc3Wj2LGArtEsvJEZti', rIdle: 5, rSlide: 12, rOff: { on: true, from: '22:30', to: '06:30' }, rCals: [], rCity: { n: 'Giżycko', lat: 54.0383, lon: 21.7666 }, theme: 'auto', rClock: 1 }; }
function frSet(k, v) { const r = frRec(); r[k] = v; put('frame', r); }
function frOff(k, v) { const r = frRec(); r.rOff = Object.assign({ on: true, from: '22:30', to: '06:30' }, r.rOff, { [k]: v }); put('frame', r); }
async function tuyaSave() { const id = $('#tyI').value.trim(), secret = $('#tyS').value.trim(); if (!id || !secret) return toast('Wpisz oba klucze');
  toast('Sprawdzam…'); const x = await post(S.url, { key: S.key, action: 'tuyaset', id, secret, region: $('#tyR').value });
  toast(x && x.ok ? '✓ Smart Life połączony – ramka pokaże urządzenia w kafelku DOM' : 'Błąd: ' + ((x && x.err) || 'brak odpowiedzi'), 6000); }
function frLock(k, v) { const r = frRec(); r.rLock = Object.assign({ items: { opts: 1, rodzina: 1 } }, r.rLock, { [k]: v }); put('frame', r); render(); }
function frLockItem(k, v) { const r = frRec(); r.rLock = Object.assign({ items: { opts: 1, rodzina: 1 } }, r.rLock); r.rLock.items = Object.assign({}, r.rLock.items, { [k]: v ? 1 : 0 }); put('frame', r); }
function frCmd(t, label) { const r = frRec(); r.cmd = { t, ts: Date.now() }; put('frame', r); sync(false); toast('Wysłano do ramki: ' + label + ' (do ~20 s)'); }
async function frCalsPhone() {
  if (!S.url) return toast('Najpierw połącz z arkuszem');
  toast('Pobieram kalendarze…'); const x = await post(S.url, { key: S.key, action: 'cals' });
  if (!x || !x.ok) return toast('Kalendarze: ' + ((x && (x.err || x.error)) || 'brak odpowiedzi') + (x && /permission|uprawnie|authoriz/i.test(x.err || x.error || '') ? ' – uruchom funkcję w edytorze skryptu i zatwierdź zgody' : ''), 6000);
  const r = frRec(); r.rCals = x.cals.map(c => ({ id: c.id, name: c.name, color: c.color, on: ((r.rCals || []).find(y => y.id === c.id) || { on: c.own }).on })); put('frame', r); render();
}
function frCalTog(i, on) { const r = frRec(); r.rCals[i].on = on; put('frame', r); }
PAGES.ramka = {
  title: () => 'Ramka w domu',
  r: () => {
    const r = frRec(), o = r.rOff || {}, on = r.seen && Date.now() - r.seen < 20 * 6e4;
    let h = `<div class="card"><h2>🖼️ Ramka ${on ? '<span style="color:var(--ok)">● online</span>' : '<span class="mut">● brak kontaktu' + (r.seen ? ' od ' + new Date(r.seen).toLocaleString('pl-PL') : '') + '</span>'}</h2>${r.ver ? `<div class="mut">Wersja na ramce: ${esc(r.ver)}</div>` : ''}
      <div class="btns"><button class="b pri" onclick="frCmd('ss','pokaz zdjęć')">🖼️ Pokaz zdjęć teraz</button><button class="b" onclick="frCmd('off','wygaszenie')">🌙 Wygaś ekran</button><button class="b" onclick="frCmd('home','ekran główny')">⌂ Ekran główny</button><button class="b" onclick="frCmd('reload','odśwież')">↻ Odśwież ramkę</button></div></div>`;
    h += `<div class="card"><h2>👨‍👩‍👧‍👦 Osoby</h2><p class="mut">Dotknij osoby: zdjęcie, plan lekcji, lista marzeń, punkty.</p><div class="list">${kids().map(k => `<div class="it" onclick="openP({t:'kidp',id:'${k.id}'})">${avatar(k, 40)}<b class="grow">${esc(k.name)}</b><span class="mut">${k.photo ? '📷' : 'brak zdjęcia'} ›</span></div>`).join('')}</div>
      <div class="btns"><button class="b" onclick="editChild()">＋ Dodaj osobę</button><button class="b" onclick="openP({t:'chores'})">⭐ Obowiązki i nagrody</button>${typeof actsOn === 'function' ? `<button class="b" onclick="openP({t:'acts'})">🗓️ Plan tygodnia</button>` : ''}</div></div>`;
    h += `<div class="card"><h2>📅 Kalendarze na ramce</h2><div class="btns"><button class="b" onclick="frCalsPhone()">Pobierz listę kalendarzy</button><button class="b" onclick="calHelp()">＋ Dodaj kalendarz (np. żony)</button></div>${(r.rCals || []).map((c, i) => `<label style="display:block"><input type="checkbox" ${c.on ? 'checked' : ''} onchange="frCalTog(${i},this.checked)"> <span style="color:${c.color}">●</span> ${esc(c.name)}</label>`).join('') || '<p class="mut">Brak – pobierz listę.</p>'}
      <label>Ukryj wydarzenia zawierające (po przecinku)<input value="${esc(r.rIgnore == null ? 'supl, witamin' : r.rIgnore)}" placeholder="np. supl, witamin, tabletka" onchange="frSet('rIgnore',this.value)"></label></div>`;
    h += `<div class="card"><h2>🖼️ Wygaszacz i zdjęcia</h2>
      <label>Folder ze zdjęciami na Dysku (link)<input value="${esc(r.rDrive || '')}" placeholder="https://drive.google.com/drive/folders/..." onchange="frSet('rDrive',this.value.trim())"></label>
      <label>Po ilu minutach bez dotyku<input type="number" min="1" max="120" value="${r.rIdle || 5}" onchange="frSet('rIdle',+this.value||5)"></label>
      <label>Sekund na zdjęcie<input type="number" min="4" max="300" value="${r.rSlide || 12}" onchange="frSet('rSlide',+this.value||12)"></label>
      <label><input type="checkbox" ${o.on !== false ? 'checked' : ''} onchange="frOff('on',this.checked)"> Wyłączaj ekran w nocy</label>
      <label>Od<input type="time" value="${o.from || '22:30'}" onchange="frOff('from',this.value)"></label><label>Do<input type="time" value="${o.to || '06:30'}" onchange="frOff('to',this.value)"></label></div>`;
    h += `<div class="card"><h2>🎨 Wygląd</h2><label>Wielkość zegara: <b id="frClkV">${Math.round((r.rClock || 1) * 100)}%</b><input type="range" min="0.7" max="2.2" step="0.1" value="${r.rClock || 1}" oninput="$('#frClkV').textContent=Math.round(this.value*100)+'%'" onchange="frSet('rClock',+this.value)"></label>
      <div class="btns">${[['light', '☀️ Jasny'], ['dark', '🌙 Ciemny'], ['auto', '🌗 Auto']].map(([k, l]) => `<button class="b${(r.theme || 'auto') === k ? ' pri' : ''}" onclick="frSet('theme','${k}');render()">${l}</button>`).join('')}</div>
      <div class="btns">${[['l', '▭ Poziomo'], ['p', '▯ Pionowo']].map(([k, l]) => `<button class="b${(r.rOri || 'l') === k ? ' pri' : ''}" onclick="frSet('rOri','${k}');render()">${l}</button>`).join('')}</div>
      <label>Pogoda – miejscowość<input value="${esc((r.rCity || {}).n || 'Giżycko')}" onchange="frCityPhone(this.value)"></label></div>`;
    const L = r.rLock || {}, LI = [['opts', '⚙️ Opcje'], ['rodzina', '🏠 AS Rodzina'], ['shop', '🛒 Zakupy'], ['games', '🎮 Gry'], ['cal', '📅 Kalendarz'], ['plan', '⭐ Obowiązki'], ['dom', '💡 Dom (Smart Life)'], ['ice', '⛑️ Pierwsza pomoc'], ['sos', '🆘 SOS']];
    h += `<div class="card"><h2>🔒 Blokada ramki (dzieci)</h2><label><input type="checkbox" ${L.on ? 'checked' : ''} onchange="frLock('on',this.checked)"> Włącz blokadę</label>
      <div class="prow"><b>PIN rodzica</b><span>${L.pin ? '🔒 ustawiony' : 'brak'}</span><button class="b sm" onclick="pinSet('PIN rodzica do ramki',p=>frLock('pin',p))">${L.pin ? 'Zmień' : 'Ustaw'}</button></div>
      <p class="mut">Co wymaga PIN-u (PIN rodzica otwiera wszystko, także strony osób):</p>${LI.map(([k, l]) => `<label style="display:block"><input type="checkbox" ${(L.items || { opts: 1, rodzina: 1 })[k] ? 'checked' : ''} onchange="frLockItem('${k}',this.checked)"> ${l}</label>`).join('')}
      <p class="mut">PIN dla każdej osoby ustawisz na jej stronie (dotknij osoby wyżej).</p></div>`;
    h += `<div class="card"><h2>💡 Smart Life (Tuya)</h2><p class="mut">Klucze z <b>iot.tuya.com</b> (Cloud → Twój projekt → Overview: Access ID i Access Secret; projekt musi mieć połączone konto Smart Life: Devices → Link App Account). Zapisują się w skrypcie arkusza, nie w danych rodziny.</p>
      <label>Access ID<input id="tyI" autocomplete="off"></label><label>Access Secret<input id="tyS" type="password" autocomplete="off"></label>
      <label>Region<select id="tyR"><option value="eu">Europa (Central)</option><option value="weu">Europa (Western)</option><option value="us">USA</option><option value="in">Indie</option><option value="cn">Chiny</option></select></label>
      <div class="btns"><button class="b pri" onclick="tuyaSave()">Zapisz i sprawdź</button></div></div>`;
    h += `<div class="card"><h2>🆘 SOS z ramki</h2><label>E-maile do alarmu (po przecinku)<input value="${esc(r.rSos || '')}" placeholder="alan@…, zona@…" onchange="frSet('rSos',this.value.trim())"></label><p class="mut">Po naciśnięciu SOS na ramce przychodzi e-mail, a w AS Rodzinie (przy następnej synchronizacji) czerwony alarm.</p></div>`;
    return h;
  }
};
async function frCityPhone(q) {
  try { const x = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pl&name=' + encodeURIComponent(q))).json(); const g = x.results && x.results[0];
    if (!g) return toast('Nie znaleziono'); frSet('rCity', { n: g.name, lat: g.latitude, lon: g.longitude }); toast('Pogoda: ' + g.name); } catch (e) { toast('Brak internetu'); }
}
if (!window.FRAME) {
  // kafelek na Pulpicie
  { const d0 = TABS.dash.r; TABS.dash.r = function () { const r = byId('frame', 'frame'); return d0() + `<div class="card" onclick="openP({t:'ramka'})" style="cursor:pointer"><b>🖼️ Ramka w domu</b> <span class="mut">${r && r.seen && Date.now() - r.seen < 20 * 6e4 ? '● online' : 'ustawienia, zdjęcia, wygaszacz, kalendarze'} ›</span></div>`; }; }
  // alarm SOS z ramki
  { const r0 = render; render = function () { r0(); const a = live('alerts').filter(x => x.at > Date.now() - 36e5 && x.at > (S.alSeen || 0)).sort((p, q) => q.at - p.at)[0];
      if (a) { if (S.alN !== a.id) { S.alN = a.id; saveAll(); if (N && N.notifyNow) N.notifyNow('🆘 ' + a.t, 'Ktoś nacisnął SOS na ramce – ' + new Date(a.at).toLocaleTimeString('pl-PL')); if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 800]); }
        $('#main').insertAdjacentHTML('afterbegin', `<div class="card" style="background:#dc2626;color:#fff"><h2 style="margin:0">🆘 ${esc(a.t)}</h2><div>${new Date(a.at).toLocaleTimeString('pl-PL')}</div><button class="b" style="margin-top:8px" onclick="S.alSeen=Date.now();saveAll();render()">Przyjąłem</button></div>`); } }; }
}
if (window.FRAME && N && N.orient) setTimeout(() => N.orient(S.rOri || 'l'), 300);
