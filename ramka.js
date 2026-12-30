// ========== AS Ramka – ekran ramki (FotoCube 15,6") + obowiązki z punktami (też w AS Rodzina) ==========
// odręczna czcionka z polskimi znakami (Caveat, OFL) – systemowa „cursive” na Androidzie nie ma ą ę ś…
document.head.insertAdjacentHTML('beforeend', '<style>' + [400, 600].map(w => `@font-face{font-family:Caveat;src:url(fonts/caveat-latin-ext-${w}-normal.woff2) format('woff2');font-weight:${w};unicode-range:U+0100-02BA,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0}@font-face{font-family:Caveat;src:url(fonts/caveat-latin-${w}-normal.woff2) format('woff2');font-weight:${w};unicode-range:U+0000-00FF,U+2000-206F}`).join('') + '</style>');
window.FRAME = /[?&]ramka=1/.test(location.search) || !!(N && N.isFrame && N.isFrame());

// ---------- obowiązki, punkty, nagrody (wspólne dla telefonu i ramki) ----------
// chores: {name, who: id dziecka/osoby | 'adults' | 'all', pts, rep: 'daily'|'week'|'once', days:[1..7], date, ico}
// done: {chore, who, date, pts}   rewards: {name, cost, ico}   claims: {reward, who, date, cost}
const CH_ICO = ['🧹', '🛏️', '🍽️', '🧺', '🐶', '🪴', '🗑️', '📚', '🦷', '🧸', '👕', '🚿', '🛒', '🍳', '🚗', '⭐'];
const RDOW = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
// używane już przy pierwszym rysowaniu ramki – muszą być nad nim (inaczej ramka nie wstaje w dniu wywozu śmieci)
const PACK_RE = /basen|pływ|\bwf\b|w-f|wychowanie fiz|gimnast|sport/i, PACK_DN = ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'];
const TRASH_E = { 'plastik': '🟡', 'metale i tworzywa': '🟡', 'papier': '🔵', 'szkło': '🟢', 'bio': '🟤', 'zmieszane': '⚫', 'gabaryty': '🛋️', 'elektro': '🔌' };
const rDow = d => (toDate(d).getDay() + 6) % 7 + 1;   // 1 = poniedziałek
const isAdult = k => k.adult || (ageOf(k.birth) || { y: 0 }).y >= 18;
function whoName(w) { return w === 'all' ? 'Wspólne' : w === 'adults' ? 'Dorośli' : kidName(w); }
function choresFor(day) {
  const dw = rDow(day);
  return live('chores').filter(c => c.rep === 'once' ? c.date === day : c.rep === 'week' ? (c.days || []).includes(dw) : c.rep === 'every' || c.rep === 'month' ? repHit(c, day) : true);
}
// „co ile”: liczone od dnia startu; co miesiąc w krótszym miesiącu wypada ostatniego dnia
function repHit(c, day) {
  const a = toDate(c.date || c.from || day), b = toDate(day), diff = Math.round((b - a) / 864e5);
  if (diff < 0) return false;
  if (c.rep === 'month') { const last = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); return b.getDate() === Math.min(a.getDate(), last); }
  return diff % ((+c.n || 1) * (c.unit === 'w' ? 7 : 1)) === 0;
}
function repTxt(c) {
  return c.rep === 'daily' ? 'codziennie' : c.rep === 'week' ? 'co tydzień: ' + (c.days || []).map(d => RDOW[d - 1]).join(' ') : c.rep === 'every' ? 'co ' + (+c.n || 1) + (c.unit === 'w' ? ' tyg.' : ' dni') : c.rep === 'month' ? 'co miesiąc, ' + toDate(c.date).getDate() + '. dnia' : 'raz: ' + c.date;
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
function choreDlg(id, forWho) {
  const c = id ? byId('chores', id) : { rep: 'daily', pts: 1, who: forWho || 'all', days: [], ico: '⭐' };
  const ppl = [['all', 'Wspólne (ktokolwiek)'], ['adults', 'Dorośli']].concat(kids().map(k => [k.id, k.name]));
  sheet(`<h2>${id ? 'Edytuj' : 'Nowe'} zadanie</h2>
  <div class="icos">${CH_ICO.map(i => `<button class="ico${c.ico === i ? ' on' : ''}" data-i="${i}">${i}</button>`).join('')}</div>
  <label>Co trzeba zrobić<input id="cN" value="${esc(c.name || '')}" placeholder="np. Pościel łóżko"></label>
  <label>Dla kogo<select id="cW">${ppl.map(p => `<option value="${p[0]}"${c.who === p[0] ? ' selected' : ''}>${esc(p[1])}</option>`).join('')}</select></label>
  <div class="row2" style="justify-content:flex-start"><label style="flex:1">Do godziny (opcjonalnie)<input id="cT" type="time" value="${c.due || ''}"></label><label style="flex:1;margin-left:10px">Kara za brak ⭐<input id="cX" type="number" min="0" max="50" value="${c.pen || 0}"></label></div>
  <label>Punkty ⭐<input id="cP" type="number" min="0" max="100" value="${c.pts}"></label>
  <label>Kiedy<select id="cR"><option value="daily"${c.rep === 'daily' ? ' selected' : ''}>Codziennie</option><option value="week"${c.rep === 'week' ? ' selected' : ''}>W wybrane dni</option><option value="once"${c.rep === 'once' ? ' selected' : ''}>Jednorazowo</option><option value="every"${c.rep === 'every' ? ' selected' : ''}>Co kilka dni / tygodni</option><option value="month"${c.rep === 'month' ? ' selected' : ''}>Co miesiąc</option></select></label>
  <div id="cEv" class="row2" style="justify-content:flex-start"><label style="flex:1">Co ile<input id="cEn" type="number" min="1" max="60" value="${c.n || 2}"></label><label style="flex:1;margin-left:10px">&nbsp;<select id="cEu"><option value="d">dni</option><option value="w"${c.unit === 'w' ? ' selected' : ''}>tygodni</option></select></label></div>
  <div id="cDays" class="days">${RDOW.map((d, i) => `<button class="chip${(c.days || []).includes(i + 1) ? ' on' : ''}" data-d="${i + 1}">${d}</button>`).join('')}</div>
  <label id="cDt">Dzień (przy powtarzaniu: pierwszy raz)<input id="cD" type="date" value="${c.date || today()}"></label>
  <div class="row2">${id ? `<button class="b danger" id="cDel">Usuń</button>` : ''}<button class="b pri" id="cOk">Zapisz</button></div>`);
  let ico = c.ico || '⭐', days = (c.days || []).slice();
  const vis = () => { $('#cDays').style.display = $('#cR').value === 'week' ? '' : 'none'; $('#cDt').style.display = ['once', 'every', 'month'].includes($('#cR').value) ? '' : 'none'; $('#cEv').style.display = $('#cR').value === 'every' ? '' : 'none'; };
  vis(); $('#cR').onchange = vis;
  $$('#sheet .ico').forEach(b => b.onclick = () => { ico = b.dataset.i; $$('#sheet .ico').forEach(x => x.classList.toggle('on', x === b)); });
  $$('#cDays .chip').forEach(b => b.onclick = e => { e.stopPropagation(); const d = +b.dataset.d; days = days.includes(d) ? days.filter(x => x !== d) : days.concat(d); b.classList.toggle('on', days.includes(d)); });
  if (id) $('#cDel').onclick = () => { del('chores', id); closeSheet(); refreshAll(); };
  $('#cOk').onclick = () => {
    const name = $('#cN').value.trim(); if (!name) return toast('Wpisz nazwę');
    put('chores', Object.assign(c, { name, ico, who: $('#cW').value, pts: +$('#cP').value || 0, rep: $('#cR').value, days, date: $('#cD').value || today(), n: Math.max(1, +$('#cEn').value || 1), unit: $('#cEu').value, due: $('#cT').value, pen: +$('#cX').value || 0, from: c.from || today() }));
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
    h += `<div class="card"><h2>Wszystkie zadania</h2>${live('chores').map(c => `<div class="prow" onclick="choreDlg('${c.id}')"><b>${c.ico || '⭐'} ${esc(c.name)}</b><span>${esc(whoName(c.who))}</span><small class="mut">${esc(repTxt(c))} · ${c.pts} ⭐</small></div>`).join('') || '<p class="mut">Brak zadań.</p>'}</div>`;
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
  { const at0 = applyTheme; applyTheme = function () { const t = S.theme; S.theme = 'dark'; try { at0(); } finally { S.theme = t; } }; applyTheme(); }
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
  { const t = document.createElement('div'); t.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute';
    t.innerHTML = '<div></div><div></div>'; document.body.appendChild(t); window.FR_NOGAP = t.scrollHeight !== 1; t.remove(); }
  window.gapFix = root => { if (!root) return; root.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el); if (!/flex/.test(cs.display)) return;
    const rg = parseFloat(cs.rowGap) || 0, cg = parseFloat(cs.columnGap) || 0; if (!rg && !cg) return;
    const col = /column/.test(cs.flexDirection), wrap = cs.flexWrap === 'wrap', ch = [...el.children];
    ch.forEach((c, i) => { const last = i === ch.length - 1;
      if (col) { if (!last && !parseFloat(c.style.marginBottom)) c.style.marginBottom = rg + 'px'; }
      else { if (!last && c.style.marginRight !== 'auto' && !parseFloat(c.style.marginRight)) c.style.marginRight = cg + 'px'; if (wrap && rg) c.style.marginBottom = rg + 'px'; } }); }); };
  if (window.FR_NOGAP) { let gt = 0; new MutationObserver(() => { if (gt) return; gt = setTimeout(() => { gt = 0; gapFix(document.body); }, 30); }).observe(document.body, { childList: true, subtree: true }); }

  document.head.insertAdjacentHTML('beforeend', `<style>
html.ramka{font-size:18px}html.ramka #main{max-width:none!important;padding:18px 32px 110px!important}html.ramka #people{max-width:none!important}html.ramka .tiles{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))!important}html.ramka #sheet{max-width:980px}html.ramka .secs{grid-template-columns:repeat(4,1fr)!important}html.ramka .hub{grid-template-columns:repeat(6,1fr)!important}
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
#fr .clkk{position:relative}#fr .fmode{position:absolute;top:14px;right:14px;border:0;border-radius:16px;background:#33343b;color:#f2f2f4;font:inherit;font-size:17px;padding:10px 16px}#fr .amb{color:#f5b544;font-size:30px;margin-top:8px}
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
#fr .wk{display:grid;grid-template-columns:repeat(7,1fr);grid-gap:10px}
#fr .gcal{margin-top:8px;background:#1f2025;border-radius:18px;overflow:hidden}
#fr .gh,#fr .ga,#fr .gb{display:grid;grid-template-columns:64px repeat(var(--n),1fr)}
#fr .gh>div{text-align:center;padding:8px 0;border-bottom:1px solid #34353c;color:#a9abb3;font-size:14px;text-transform:uppercase}#fr .gh b{display:block;font-size:28px;color:#f2f2f4;font-weight:600;margin-top:2px}
#fr .gh .td b{background:#7dff8a;color:#111;border-radius:50%;width:46px;height:46px;line-height:46px;margin:2px auto 0}#fr .gh .td{color:#7dff8a}
#fr .ga{border-bottom:1px solid #34353c}#fr .ga>div{padding:3px;border-left:1px solid #2c2d33}#fr .ga .gl{font-size:11px;color:#a9abb3;text-align:right;padding:6px 6px 0 0;border:0}
#fr .gae{background:var(--c);color:#fff;border-radius:6px;padding:2px 6px;font-size:13px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fr .gt>div{height:var(--hh);font-size:12px;color:#8b8d95;text-align:right;padding-right:8px;transform:translateY(-7px)}
#fr .gd{position:relative;border-left:1px solid #2c2d33;background:repeating-linear-gradient(#0000 0,#0000 calc(var(--hh) - 1px),#2c2d33 calc(var(--hh) - 1px),#2c2d33 var(--hh))}
#fr .gd.td{background-color:#7dff8a0d}
#fr .gev{position:absolute;background:var(--c);color:#fff;border-radius:8px;padding:3px 7px;font-size:14px;overflow:hidden;box-shadow:0 2px 6px #0006;line-height:1.2}#fr .gev b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fr .gev span{font-size:12px;opacity:.9}
#fr .gnow{position:absolute;left:0;right:0;height:2px;background:#ef4444;z-index:3}#fr .gnow::before{content:'';position:absolute;left:-6px;top:-5px;width:12px;height:12px;border-radius:50%;background:#ef4444}#fr .wk>div{background:var(--card);border-radius:16px;padding:10px;min-height:300px}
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
#ss .ov{position:absolute;left:34px;bottom:30px;color:#f2f2f4;font-size:26px;background:rgba(27,28,32,.72);border-radius:32px;padding:22px 34px}#ss .ov .c{display:block;font-family:Roboto,sans-serif;font-weight:300;color:#7dff8a;text-shadow:0 0 22px rgba(125,255,138,.5);line-height:1;font-size:calc(190px * var(--clk,1))}#ss .ov .a{color:#f5b544;font-size:44px}#ss .ov .w{color:#f2f2f4;margin-left:22px;font-size:44px}#ss .ov b{display:block;font-size:calc(84px * var(--clk,1));font-weight:800;line-height:1}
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
      const c = S.rCity, b = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&timezone=Europe%2FWarsaw&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m`, dd = '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max';
      const full = b + ',wind_gusts_10m,wind_direction_10m,relative_humidity_2m,dew_point_2m,pressure_msl,cloud_cover,visibility' + dd + ',precipitation_sum,sunrise,sunset,sunshine_duration,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max&hourly=temperature_2m,precipitation,weather_code,cloud_cover,pressure_msl&minutely_15=precipitation&forecast_minutely_15=24&forecast_days=8';
      let x = null; try { x = await (await fetch(full)).json(); } catch (e) { }
      if (!x || !x.current) x = await (await fetch(b + dd + '&forecast_days=8')).json();   // gdyby serwis nie znał któregoś parametru
      if (!x || !x.current) return;
      wx = x; wx.at = Date.now(); ST.set('rWx', wx); if (frView === 'home') frRender();
    } catch (e) { }
  }
  window.frWx = () => wx; window.frWX = WX; window.frLoadWx = loadWx;
  function wxHtml() {
    if (!wx || !wx.current) return `<div class="wx"><span class="sub">${esc(S.rCity.n)} – pogoda się wczytuje…</span></div>`;
    const c = wx.current, w = WX[c.weather_code] || ['🌡️', ''], d = wx.daily;
    let h = `<div class="wx"><div class="now"><i>${w[0]}</i>${Math.round(c.temperature_2m)}°<div class="sub" style="font-size:15px;font-weight:500">${esc(S.rCity.n)} · ${w[1]} · odczuw. ${Math.round(c.apparent_temperature)}°</div></div>`;
    for (let i = 1; i < 4; i++) h += `<div class="wd">${RDOW[rDow(d.time[i]) - 1]}<b>${(WX[d.weather_code[i]] || ['🌡️'])[0]}</b><span>${Math.round(d.temperature_2m_max[i])}°</span> / ${Math.round(d.temperature_2m_min[i])}°${d.precipitation_probability_max[i] > 30 ? `<br>💧${d.precipitation_probability_max[i]}%` : ''}</div>`;
    return h + '</div>';
  }

  // --- kalendarz Google (przez skrypt arkusza) + urodziny z AS Rodzina ---
  let ev = ST.get('rEv', []), calOff = (S.rCalOff || []), calMode = 'grid', calOfs = 0;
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
    if (window.nextNday) kids().forEach(k => { const m = String(k.nday || '').split('-'); if (m.length === 2) for (let y = from.getFullYear(); y <= to.getFullYear(); y++) { const d = new Date(y, m[0] - 1, +m[1]); if (d >= from && d < to) out.push({ cal: '_bd', t: '💐 Imieniny: ' + k.name, s: d.getTime(), e: d.getTime() + 864e5, all: 1 }); } });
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
    let h = `<div class="dash"><div class="k wxk" onclick="window.rainOpen?rainOpen():frGo('cal')"><div class="lab">${esc(S.rCity.n)}</div>${c ? `<div class="row"><span class="thin xl">${Math.round(c.temperature_2m)}°</span><span class="wi">${w[0]}</span></div><div class="t2">${w[1]}</div><div class="lab">odczuwalna ${Math.round(c.apparent_temperature)}° · wiatr ${Math.round(c.wind_speed_10m)} km/h</div>
      <div class="fc">${[1, 2, 3].map(i => `<div><span class="lab">${RDOW[rDow(d.time[i]) - 1]}</span><b>${(WX[d.weather_code[i]] || ['🌡️'])[0]}</b><span>${Math.round(d.temperature_2m_max[i])}°<i>${Math.round(d.temperature_2m_min[i])}°</i></span></div>`).join('')}</div>` : '<div class="lab">pogoda się wczytuje…</div>'}</div>`;
    // zegar
    const nx = evRange(n, new Date(n.getTime() + 2 * 864e5)).filter(e => !e.all && e.s > n.getTime())[0];
    h += `<div class="k clkk${cdList().length ? ' hascd' : ''}" onclick="frGo('time')"><div class="clkrow"><div class="clk" id="frClk">${hm(n)}</div>${cdHtml()}</div><div class="amb">${n.toLocaleDateString('pl-PL', { weekday: 'short' }).replace('.', '')}. ${n.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })}${alNext() ? ` &nbsp;·&nbsp; ⏰ ${alNext()}` : ''}</div>${nx ? `<div class="lab" style="font-size:20px;margin-top:6px">📅 ${hm(new Date(nx.s))} ${esc(nx.t)}</div>` : ''}${bi.now.length ? `<div class="amb" style="margin-top:6px">🎉 Sto lat, ${esc(bi.now.map(x => x[0].name).join(' i '))}! 🎂</div>` : ''}${clkChips()}</div>`;
    // kalendarz
    let ce = ''; for (let i = 0; i < 3; i++) { const dd = new Date(); dd.setDate(dd.getDate() + i); const L = evDay(dd);
      ce += `<div class="lab dh2">${i === 0 ? 'Dziś' : i === 1 ? 'Jutro' : dd.toLocaleDateString('pl-PL', { weekday: 'long' })}</div>` + (L.length ? L.slice(0, 4).map(e => `<div class="ev2"><i style="background:${evCol(e)}"></i><b>${e.all ? '•' : hm(new Date(e.s))}</b><span>${esc(e.t)}</span></div>`).join('') : '<div class="ev2 lab">—</div>'); }
    const ml = live('menu').filter(m => m.date === td).sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal));
    h += `<div class="k calk" onclick="frGo('cal')">${ml.length ? `<div class="lab">DZIŚ JEMY</div>${ml.map(m => `<div class="ev2"><b>${m.meal === 'Obiad' ? '🍲' : m.meal === 'Śniadanie' ? '🥣' : '🥪'}</b><span>${esc(m.dish)}</span></div>`).join('')}<div style="height:8px"></div>` : ''}<div class="lab">KALENDARZ</div>${ce}${bi.soon.length ? `<div class="lab" style="margin-top:8px;color:#f5b544">🎈 ${bi.soon.map(([k, a, dd]) => esc(k.name) + ' za ' + dd + ' d.').join(', ')}</div>` : ''}</div>`;
    // osoby
    const ord = ks.filter(k => !isAdult(k)).concat(ks.filter(isAdult));
    const hero = heroOfWeek(weekStart()), sun = new Date().getDay() === 0;
    h += `<div class="k pplk">${hero && sun ? `<div class="heroB">👑 Bohater tygodnia: <b>${esc(hero.k.name)}</b> – ${hero.p} ⭐ 🎉</div>` : ''}${ord.map(k => { const ch = choresFor(td).filter(x => x.who === k.id), dn = ch.filter(x => doneOf(x.id, td).length).length;
      return `<button class="pp" onclick="frGo('p:${k.id}')">${hero && hero.k.id === k.id ? '<span class="crown">👑</span>' : ''}${avatar(k, 96)}<b>${esc(k.name)}</b><span class="lab" style="white-space:nowrap">${pickLab(k) || (isAdult(k) ? '&nbsp;' : points(k.id) + ' ⭐' + (ch.length ? ` · ${dn}/${ch.length}` : ''))}${window.todoOpen && todoOpen(k.id).length ? ` · 📋 ${todoOpen(k.id).length}` : ''}</span>${ch.length && !isAdult(k) ? `<div class="pb"><i style="width:${Math.round(dn / ch.length * 100)}%"></i></div>` : ''}</button>`; }).join('') || (S.url ? '<div class="lab">Dodaj osoby w telefonie: AS Rodzina → Ramka w domu</div>' : '<div class="lab" style="color:#ff6b4a;font-size:20px">⚠️ Ramka nie jest połączona z arkuszem – wgraj konfigurację (ramka.bat)</div>')}</div>`;
    // małe kafle
    const shop = live('shop').filter(x => !x.done), ch = choresFor(td), chd = ch.filter(x => doneOf(x.id, td).length).length;
    const sm = (on, e, col, lab, val, sub) => `<button class="k sm" onclick="${on}">${ic(e, col)}<div class="lab">${lab}</div><div class="v thin">${val}</div>${sub ? `<div class="lab">${sub}</div>` : ''}</button>`;
    h += sm("frRodzina()", '🏠', '#5aa9ff', 'AS RODZINA', 'Otwórz', 'zdrowie · leki · wyjazdy')
      + sm("frGo('qshop')", '🛒', '#f5b544', 'ZAKUPY', shop.length || '0', shop.slice(0, 2).map(x => esc(x.name)).join(', ') || 'lista pusta')
      + sm("frGo('plan')", '⭐', '#7dff8a', 'OBOWIĄZKI', ch.length ? chd + '/' + ch.length : '—', 'odhaczone dziś')
      + sm("frGames()", '🎮', '#b38cff', 'GRY', 'Graj', 'memory · koło · warcaby').replace('class="k sm"', domSum() === '—' ? 'class="k sm" style="grid-column:span 2"' : 'class="k sm"')
      + (domSum() === '—' ? '' : sm("frGo('dom')", '💡', '#f5d547', 'DOM', domSum(), 'światła · czujniki'))
      + `<div class="k sm duo q4"><button onclick="frSos()">${ic('🆘', '#ff6b4a')}<span class="lab" style="color:#ff6b4a">SOS</span></button><button onclick="frGo('time')">${ic('⏱️', '#7dff8a')}<span class="lab">CZAS</span></button><button onclick="frGo('help')">${ic('⛑️', '#ff6b4a')}<span class="lab">POMOC</span></button><button onclick="frGo('opts')">${ic('⚙️', '#9a9ba3')}<span class="lab">OPCJE</span></button></div>`;
    h = h.replace('<div class="k clkk">', '<div class="k clkk"><button class="fmode" onclick="event.stopPropagation();ssShow(true)">🖼️ Tryb ramki</button>');
    return h + '</div>';
  }
  const bar = (t, extra = '') => `<div class="vbar"><button class="hb pri" onclick="frGo('home')">⌂</button><h1>${t}</h1><span class="sp"></span>${extra}</div>`;
  function vCal() {
    const chips = S.rCals.filter(c => c.on).map(c => `<button class="calc${calOff.includes(c.id) ? '' : ' on'}" style="--c:${c.color}" onclick="frCalT('${c.id}')">${esc(c.name)}</button>`).join('');
    let h = bar('Kalendarz', `<button class="hb" onclick="frCalM(-1)">‹</button><button class="hb" onclick="frCalM(0)">Dziś</button><button class="hb" onclick="frCalM(1)">›</button><button class="hb${calMode === 'day' ? ' pri' : ''}" onclick="frCalMode('day')">Dzień</button><button class="hb${calMode === 'grid' ? ' pri' : ''}" onclick="frCalMode('grid')">Tydzień</button><button class="hb${calMode === 'month' ? ' pri' : ''}" onclick="frCalMode('month')">Miesiąc</button><button class="hb${calMode === 'week' ? ' pri' : ''}" onclick="frCalMode('week')">Lista</button><button class="hb" onclick="frEvRefresh()">↻</button><button class="hb" onclick="calHelp()">＋ Dodaj kalendarz</button>`);
    h += `<div class="vw"><div>${chips || '<span class="sub">Wybierz kalendarze w Opcjach.</span>'}</div>`;
    const td = today();
    if (calMode === 'grid' || calMode === 'day') {
      // klasyczny widok jak w Kalendarzu Google: siatka godzin, kolorowe bloki, czerwona linia „teraz”
      const days = []; if (calMode === 'day') { const d = new Date(); d.setDate(d.getDate() + calOfs); days.push(d); }
      else { const m = new Date(); m.setDate(m.getDate() - (rDow(td) - 1) + calOfs * 7); for (let i = 0; i < 7; i++) { const d = new Date(m); d.setDate(m.getDate() + i); days.push(d); } }
      const D = days.map(d => { const L = evDay(d); return { d, all: L.filter(e => e.all), tm: L.filter(e => !e.all) }; });
      let h0 = 7, h1 = 21; D.forEach(x => x.tm.forEach(e => { const a = new Date(e.s), b = new Date(e.e); if (dstr(a) === dstr(x.d)) h0 = Math.min(h0, a.getHours()); if (dstr(b) === dstr(x.d)) h1 = Math.max(h1, b.getHours() + (b.getMinutes() ? 1 : 0)); }));
      h0 = Math.max(0, h0); h1 = Math.min(24, Math.max(h1, h0 + 6)); const HH = Math.max(34, Math.floor((innerHeight - 260) / (h1 - h0))), now = new Date();
      const maxAll = Math.max(0, ...D.map(x => x.all.length));
      h += `<div class="gcal" style="--hh:${HH}px;--n:${days.length}"><div class="gh"><div></div>${D.map(x => `<div class="${dstr(x.d) === td ? 'td' : ''}"><span>${x.d.toLocaleDateString('pl-PL', { weekday: 'short' })}</span><b>${x.d.getDate()}</b></div>`).join('')}</div>`;
      if (maxAll) h += `<div class="ga"><div class="gl">cały dzień</div>${D.map(x => `<div>${x.all.map(e => `<div class="gae" style="--c:${evCol(e)}">${esc(e.t)}</div>`).join('')}</div>`).join('')}</div>`;
      h += `<div class="gb"><div class="gt">${Array.from({ length: h1 - h0 }, (_, i) => `<div>${h0 + i}:00</div>`).join('')}</div>`;
      D.forEach(x => {
        const ds = new Date(x.d); ds.setHours(0, 0, 0, 0); const base = ds.getTime() + h0 * 36e5, end = ds.getTime() + h1 * 36e5;
        const E = x.tm.map(e => ({ e, a: Math.max(e.s, base), b: Math.min(Math.max(e.e, e.s + 15 * 6e4), end) })).filter(z => z.b > z.a).sort((p, q) => p.a - q.a || q.b - p.b);
        const lanes = []; E.forEach(z => { let i = lanes.findIndex(t => t <= z.a); if (i < 0) { i = lanes.length; lanes.push(0); } lanes[i] = z.b; z.l = i; });
        E.forEach(z => { z.n = Math.max(...E.filter(o => o.a < z.b && o.b > z.a).map(o => o.l)) + 1; });
        h += `<div class="gd${dstr(x.d) === td ? ' td' : ''}">${E.map(z => { const top = (z.a - base) / 36e5 * HH, hgt = Math.max(18, (z.b - z.a) / 36e5 * HH - 2), w = 100 / z.n;
          return `<div class="gev" style="--c:${evCol(z.e)};top:${top}px;height:${hgt}px;left:calc(${z.l * w}% + 2px);width:calc(${w}% - 4px)"><b>${esc(z.e.t)}</b>${hgt > 34 ? `<span>${hm(new Date(z.e.s))}–${hm(new Date(z.e.e))}${z.e.loc ? ' · ' + esc(z.e.loc) : ''}</span>` : ''}</div>`; }).join('')}
          ${dstr(x.d) === td && now.getHours() >= h0 && now.getHours() < h1 ? `<i class="gnow" style="top:${(now - base) / 36e5 * HH}px"></i>` : ''}</div>`;
      });
      h += '</div></div>';
    } else if (calMode === 'week') {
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
      <div class="hmr">Od ${hmSel(o.from, 'rOff', 'from')} do ${hmSel(o.to, 'rOff', 'to')}</div>
      <label>Folder ze zdjęciami na Dysku Google (link)<input value="${esc(S.rDrive || '')}" placeholder="https://drive.google.com/drive/folders/..." onchange="S.rDrive=this.value.trim();saveAll();drvSync(true)"></label>
      <label><input type="checkbox" ${S.rLocal ? 'checked' : ''} onchange="S.rLocal=this.checked;saveAll();phReset()"> Pokazuj też zdjęcia z pamięci ramki (DCIM, Pictures, Download)</label>
      <button class="hb" onclick="drvSync(true)">⟳ Pobierz zdjęcia z Dysku teraz</button>
      <p class="sub">Zdjęcia z Dysku + folder „AS Ramka” w pamięci ramki. Znaleziono: <b id="frPhN">…</b></p>
      <button class="hb" onclick="frPhPerm()">Zezwól na zdjęcia</button><button class="hb" onclick="ssShow(true)">Pokaż wygaszacz teraz</button></div>`;
    h += frPlusOpts();
    h += `<div class="opt"><h2>🆘 SOS</h2><label>Adresy e-mail do alarmu (po przecinku)<input value="${esc(S.rSos || '')}" onchange="S.rSos=this.value.trim();saveAll()"></label></div>`;
    h += `<div class="opt"><h2>🎨 Motyw</h2>${[['light', '☀️ Jasny'], ['dark', '🌙 Ciemny'], ['auto', '🌗 Automatyczny']].map(([k, l]) => `<button class="hb${th === k ? ' pri' : ''}" onclick="S.theme='${k}';saveAll();applyTheme();frRender()">${l}</button>`).join('')}</div>`;
    h += `<div class="opt"><h2>🔗 Połączenie z telefonami</h2><p class="sub">${S.syncErr ? '<b style="color:#ff8a7a">Błąd: ' + esc(S.syncErr) + '</b>' : S.lastSync ? 'Ostatnie pobranie: <b>' + new Date(S.lastSync).toLocaleTimeString('pl-PL') + '</b>' : 'Jeszcze nie połączono'}${Object.keys(P).length ? ' · do wysłania: ' + Object.keys(P).length : ''}. Ramka sprawdza arkusz co 20 sekund.</p><button class="hb pri" onclick="syncAll().then(frRender)">Pobierz wszystko od nowa</button></div><div class="opt"><h2>🔄 Aktualizacje i system</h2><p class="sub">Wersja: ${esc(appVer())}. Ramka szuka na Dysku plików <b>AS-Ramka-X.Y.apk</b> (przez skrypt arkusza).</p>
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
    document.documentElement.classList.toggle('frHome', frView === 'home'); if (frView === 'home') setTimeout(notesDraw, 0); else notesHide();
    if (!frView) { document.documentElement.classList.remove('frOn'); f.style.display = 'none'; $('#frBg').style.display = 'none'; $('#frBack').style.display = 'block'; return; }
    document.documentElement.classList.add('frOn'); f.style.display = 'flex'; $('#frBg').style.display = ''; $('#frBack').style.display = 'none';
    f.innerHTML = frView === 'qshop' ? vQshop() : frView === 'wifi' ? vWifi() : frView === 'luck' ? vLuck() : frView === 'help' ? vHelp() : frView === 'word' ? vWord() : frView === 'dom' ? vDom() : frView === 'time' ? vTime() : frView === 'dot' ? vDot() : frView === 'ttt' ? vTtt() : frView === 'chk' ? vChk() : frView === 'wheel' ? vWheel() : frView === 'mem' ? vMem() : frView === 'cal' ? vCal() : frView === 'plan' ? vPlan() : frView === 'opts' ? vOpts() : frView.startsWith('p:') ? bar(esc(kidName(frView.slice(2)))) + '<div class="vw">' + personHtml(frView.slice(2), true) + '</div>' : vHome();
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
    o.innerHTML = `<span class="c">${hm(n)}</span><span class="a">${n.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</span>${c ? `<span class="w">${(WX[c.weather_code] || [''])[0]} ${Math.round(c.temperature_2m)}° ${esc(S.rCity.n)}</span>` : ''}${window.moonNow && !$('#ss').classList.contains('night') ? (m => `<span class="w mnw">${moonSvg(m.e, 30)} ${m.name}</span>`)(moonNow()) : ''}`;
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
  window.ssOff = () => ssHide();
  function ssHide() { if (!ssOn) return; ssOn = false; clearInterval(ssT); $('#ss').style.display = 'none'; if (N && N.bright) N.bright(-1); frView = 'home'; frRender(); }
  // pierwsze dotknięcie tylko budzi ekran – nic pod spodem się nie klika
  let swallow = 0;
  const wake = e => { last = Date.now();
    if (e.target && e.target.closest && e.target.closest('#santa')) return;   // kartka od Mikołaja działa od pierwszego dotknięcia
    if (ssOn && e.target && e.target.closest && e.target.closest('#ssLamp')) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); ssHide(); swallow = Date.now() + 700; if (window.lamp) lamp(); return; }
    if (ssOn || Date.now() < swallow) { if (ssOn) { ssHide(); swallow = Date.now() + 700; } e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } };
  ['touchstart', 'touchend', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, wake, { capture: true, passive: false }));

  // --- zegar i odświeżanie ---
  setInterval(() => {
    const c = $('#frClk'); if (c) c.textContent = hm(new Date());
    if (!ssOn && (Date.now() - last > S.rIdle * 6e4 || isNight() && Date.now() - last > 6e4)) ssShow();
    if (!ssOn && !frView && Date.now() - last > 3 * 6e4) { frView = 'home'; frRender(); }   // z AS Rodzina wraca sama na ekran ramki
  }, 5000);
  setInterval(() => { if (frView === 'home' && !$('#ov.on')) frRender(); }, 6e4);
  setInterval(loadWx, 30 * 6e4); setInterval(loadEv, 15 * 6e4);
  // ---- sterowanie ramką z telefonu: rekord 'frame' (ustawienia + polecenia) ----
  const RK = ['rWifi', 'rAlarms', 'rLock', 'rIgnore', 'rWheels', 'rOri', 'rIdle', 'rSlide', 'rOff', 'rCals', 'rCalOff', 'rCity', 'theme', 'rClock', 'rDrive', 'rSos'];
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
    if (!S.url) return;
    frApply(); if (S.rFrSig === rSig()) return;
    const rec = byId('frame', 'frame') || { id: 'frame' }; RK.forEach(k => rec[k] = S[k]); rec.seen = Date.now(); rec.ver = appVer();
    put('frame', rec); S.rFrU = rec.u; S.rFrSig = rSig(); saveAll();
  }
  { const sa = saveAll; saveAll = function () { sa(); clearTimeout(window.__frP); window.__frP = setTimeout(frPush, 2000); }; }
  { const r1 = render; render = function () { r1(); frApply(); }; }
  setInterval(frApply, 2000);
  setInterval(() => { if (!syncing) sync(false); }, 20000);   // ramka sprawdza arkusz co 20 s
  // „ramka online”: osobny wpis, żeby nie nadpisywać ustawień zmienionych w telefonie
  const ping = () => { frApply(); if (!S.url) return; const r = byId('frame', 'ping') || { id: 'ping' }; if (Date.now() - (r.seen || 0) > 15 * 6e4 || r.ver !== appVer()) { r.seen = Date.now(); r.ver = appVer(); put('frame', r); } };
  setInterval(ping, 6e4); setTimeout(ping, 15000);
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
  const EMO = ['🐶', '🐱', '🦊', '🐻', '🐼', '🐸', '🦁', '🐵', '🦄', '🐙', '🦋', '🐞', '🍓', '🍉', '🚗', '🚀', '⚽', '🎈', '🐧', '🐢', '🦒', '🐘', '🍌', '🍕', '🍦', '🎂', '🚂', '✈️', '🌈', '⭐', '🎁', '🐳'];
  window.memStart = () => {
    sheet(`<h2>🧠 Memory</h2><p>Ile par?</p><div class="btns">${[6, 8, 12, 16, 20, 24].map(n => `<button class="b pri" style="font-size:22px;padding:14px 22px" onclick="memSize(${n})">${n} par</button>`).join('')}</div>`);
  };
  window.memSize = n => {
    sheet(`<h2>Kto gra?</h2><p class="mut">Zaznacz od 1 do 6 osób, potem Start.</p><div class="pk2">${gamerTiles('pickMax(this,6)', 1)}</div>
      <div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="memGo(${n})">Start ▶</button></div>`);
  };
  window.memGo = n => {
    const pl = [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id).slice(0, 6); closeSheet();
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
    win.filter(w => w && !isGuest(w)).forEach(w => { put('done', { chore: 'gra', who: w, date: today(), pts: 2 }); cheer(w, 2); });
    setTimeout(() => sheet(`<h2>🏆 ${win[0] ? esc(win.map(kidName).join(' i ')) + ' – brawo!' : 'Brawo! Wszystkie pary w ' + m.moves + ' ruchach'}</h2>${win.some(w => w && !isGuest(w)) ? '<p>+2 ⭐ za wygraną</p>' : ''}<div class="row2"><button class="b" onclick="closeSheet();frGo('home')">Koniec</button><button class="b pri" onclick="closeSheet();memStart()">Jeszcze raz</button></div>`), 900);
  }
  function vMem() {
    const m = mem, N = m.cards.length, H = innerHeight - 110, ideal = Math.sqrt(N * innerWidth / H);
    let cols = 4, bd = 9; for (let c = 3; c <= N; c++) if (N % c === 0) { const d = Math.abs(Math.log(c / ideal)); if (d < bd) { bd = d; cols = c; } }
    const rows = Math.ceil(N / cols), fs = Math.max(26, Math.min(72, Math.min(H / rows, innerWidth / cols) * .55));
    let h = bar('Memory', m.pl.filter(Boolean).map((p, i) => `<span class="mpl${i === m.turn ? ' on' : ''}">${avatar(gamer(p), 44)} ${m.sc[p] || 0}</span>`).join('') + `<button class="hb" onclick="memStart()">Nowa gra</button>`);
    h += `<div class="vw"><div class="mgrid" style="grid-template-columns:repeat(${cols},1fr);grid-gap:${N > 24 ? 8 : 12}px;--mfs:${fs}px">${m.cards.map((c, i) => `<button class="mc${c.open || c.done ? ' up' : ''}${c.done ? ' ok' : ''}" onclick="memTap(${i})">${c.open || c.done ? (c.img ? `<img src="${c.img}">` : `<span>${c.emo}</span>`) : '<b>?</b>'}</button>`).join('')}</div></div>`;
    return h;
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
#fr .mgrid{display:grid;grid-gap:12px;height:calc(100vh - 110px)}#fr .mc{border:0;border-radius:18px;background:linear-gradient(135deg,#7c3aed,#2b7a9e);color:#fff;font:inherit;overflow:hidden;padding:0;position:relative;min-height:0}
#fr .mc b{font-size:calc(var(--mfs,72px) * .8);opacity:.7}#fr .mc.up{background:var(--card)}#fr .mc img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover}#fr .mc span{font-size:var(--mfs,72px)}#fr .mc.ok{opacity:.55;box-shadow:inset 0 0 0 5px var(--ok)}
#fr .mpl{display:inline-flex;align-items:center;margin-right:14px;font-size:24px;font-weight:800;padding:4px 10px;border-radius:30px}#fr .mpl .av{margin-right:6px}#fr .mpl.on{background:#f59e0b;color:#fff}
</style>`);

  window.frGames = () => sheet(`<h2>🎮 Gry</h2><div class="gmg">${GAMES.map(([id, e, t, c]) => `<button class="gmi" onclick="frPlay('${id}')"><span style="background:${c}">${e}</span><b>${window.gLocked && gLocked(id) ? '🔒 ' : ''}${t}</b></button>`).join('')}</div>`);
  // ---- wybór 2 graczy ----
  window.pick2 = g => sheet(`<h2>Kto gra? (2 osoby)</h2><div class="pk2">${gamerTiles('pk2tog(this)')}</div>
    <div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="g2go('${g}')">Start ▶</button></div>`);
  window.pk2tog = b => { b.classList.toggle('sel'); const s = [...document.querySelectorAll('#sheet .pkb.sel')]; if (s.length > 2) s.filter(x => x !== b)[0].classList.remove('sel'); };
  window.g2go = g => { const p = [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id).slice(0, 2); closeSheet(); while (p.length < 2) p.push(null); if (g === 'ttt') tttNew(p); else if (g === 'dot') dotNew(p); else chkNew(p); };
  const pName = (p, i) => p ? kidName(p) : 'Gracz ' + (i + 1);
  const pAv = (p, sz) => p ? avatar(gamer(p), sz) : '';
  function g2win(p) { if (p && !isGuest(p)) { put('done', { chore: 'gra', who: p, date: today(), pts: 2 }); cheer(p, 2); } }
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
    let h = `<div class="dgb" style="width:${sz}px;height:${sz}px;grid-template-columns:repeat(${DN},${u}px ${4 * u}px) ${u}px;grid-template-rows:repeat(${DN},${u}px ${4 * u}px) ${u}px">`;
    for (let R = 0; R <= 2 * DN; R++) for (let C = 0; C <= 2 * DN; C++) { const r = R >> 1, c = C >> 1;
      if (R % 2 === 0 && C % 2 === 0) h += '<i class="dt"></i>';
      else if (R % 2 === 0) { const id = r + '_' + c, o = g.h[id]; h += `<b class="ln h${o !== undefined ? ' on' : ''}" style="${o !== undefined ? 'background:' + DC[o] : ''}" onclick="dotTap('h','${id}')"></b>`; }
      else if (C % 2 === 0) { const id = r + '_' + c, o = g.v[id]; h += `<b class="ln v${o !== undefined ? ' on' : ''}" style="${o !== undefined ? 'background:' + DC[o] : ''}" onclick="dotTap('v','${id}')"></b>`; }
      else { const o = g.box[r + '_' + c]; h += `<span class="dgx" style="${o !== undefined ? 'background:' + DC[o] + '55' : ''}">${o !== undefined && g.p[o] ? avatar(gamer(g.p[o]), Math.round(u * 2.4)) : ''}</span>`; } }
    h += '</div>';
    const res = g.end ? (g.sc[0] === g.sc[1] ? 'Remis 🤝' : '🏆 Wygrywa ' + esc(pName(g.p[g.sc[0] > g.sc[1] ? 0 : 1], g.sc[0] > g.sc[1] ? 0 : 1)) + '!') : 'Ruch: ' + esc(pName(g.p[g.t], g.t)) + ' – zamknięty kwadrat = ruch jeszcze raz';
    return bar('Kropki i kreski', hd + `<button class="hb" onclick="dotNew()">Nowa gra</button>`) + `<div class="vw" style="text-align:center">${h}<div style="font-size:${g.end ? 38 : 20}px;font-weight:700;margin-top:8px;color:${g.end ? '#f2f2f4' : '#9a9ba3'}">${res}</div></div>`; }
  document.head.insertAdjacentHTML('beforeend', `<style>#sheet .pk2+.row2{position:sticky;bottom:0;z-index:3;padding:6px 0}#fr .dgb{display:inline-grid;margin-top:6px}#fr .dgb .dt{background:#f2f2f4;border-radius:50%;z-index:2}
#fr .dgb .ln{background:#33343b;border-radius:6px;cursor:pointer;position:relative}#fr .dgb .ln.h{height:12px;align-self:center}#fr .dgb .ln.v{width:12px;justify-self:center}#fr .dgb .ln::after{content:'';position:absolute;top:-14px;left:-6px;right:-6px;bottom:-14px}#fr .dgb .ln.v::after{top:-6px;bottom:-6px;left:-14px;right:-14px}
#fr .dgb .dgx{display:flex;align-items:center;justify-content:center;border-radius:8px;margin:3px}#fr .dgb .dgx .av{box-shadow:0 0 0 2px #fff6}</style>`);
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
  const WH_ZOO = ['🐶', '🐱', '🦊', '🐻', '🐼', '🐰', '🐸', '🐵', '🦁', '🐯', '🐨', '🐷'];
  let whG = 0;
  window.whStart = () => { const p = WH_PRE(), own = S.rWheels || {}; whG = 0; delete p['Kto?'];
    const tile = (k, del) => `<div class="whT"><button class="pkb" onclick="whOpen('${esc(k).replace(/'/g, '')}')"><span style="font-size:46px">🎡</span><b>${esc(k)}</b></button>${del ? `<button class="whX" onclick="whDel(this,'${esc(k).replace(/'/g, '')}')">✕</button>` : ''}</div>`;
    sheet(`<h2>🎡 Koło losowania</h2>
      <h3>👥 Kto? — zaznacz osoby</h3><div class="pk2" id="whP">${kids().map(k => `<button class="pkb sel" data-n="${esc(k.name)}" onclick="this.classList.toggle('sel')">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}<button class="pkb" onclick="whGuest(this)"><span class="whZ">＋</span><b>Gość</b></button><button class="pkb whK" onclick="whPeople()"><span class="whZ">🎡</span><b>Kręć!</b></button></div>
      <h3>🎡 Gotowe koła</h3><div class="pk2">${Object.keys(p).map(k => tile(k)).join('')}${Object.keys(own).map(k => tile(k, 1)).join('')}</div>
      <h3>🎲 Kostki i moneta</h3><div class="pk2">
        <button class="pkb" onclick="closeSheet();luck('d1')"><span style="font-size:46px">🎲</span><b>Kostka</b></button>
        <button class="pkb" onclick="closeSheet();luck('d2')"><span style="font-size:46px">🎲🎲</span><b>Dwie kostki</b></button>
        <button class="pkb" onclick="closeSheet();luck('coin')"><span style="font-size:46px">🪙</span><b>Orzeł / reszka</b></button></div>
      <h3>✏️ Własne koło</h3><label>Nazwa<input id="whN" placeholder="np. Kto zmywa?"></label><label>Opcje (po przecinku)<input id="whO" placeholder="np. Pizza, Pierogi, Zupa"></label><div class="whGo"><button class="b" onclick="whSave()">Zapisz i kręć</button></div>`); };
  window.whGuest = btn => { const z = WH_ZOO[whG++ % WH_ZOO.length], n = whG; const b = document.createElement('button'); b.className = 'pkb sel'; b.dataset.n = z + ' Gość ' + n;
    b.onclick = () => b.classList.toggle('sel'); b.innerHTML = `<span class="whZ">${z}</span><b>Gość ${n}</b>`; btn.parentNode.insertBefore(b, btn); };
  window.whPeople = () => { const o = [...document.querySelectorAll('#whP .pkb.sel')].map(b => b.dataset.n); if (o.length < 2) return toast('Zaznacz min. 2 osoby');
    closeSheet(); wh = { n: 'Kto?', o, a: 0, res: '' }; frGo('wheel'); setTimeout(whDraw, 0); };
  window.whDel = (el, n) => { if (!el.dataset.c) { el.dataset.c = 1; el.textContent = 'Usuń?'; el.style.width = 'auto'; el.style.padding = '0 12px'; el.style.borderRadius = '17px'; el.style.background = '#b91c1c'; return; } const w = Object.assign({}, S.rWheels); delete w[n]; S.rWheels = w; saveAll(); whStart(); };
  document.head.insertAdjacentHTML('beforeend', `<style>
.whZ{width:84px;height:84px;border-radius:50%;background:#34353c;display:flex;align-items:center;justify-content:center;font-size:52px}
.whT{position:relative;display:flex}.whT .pkb{flex:1}
.whX{position:absolute;top:6px;right:6px;border:0;background:#3a3b42;color:#ccc;border-radius:50%;width:34px;height:34px;font-size:16px}
.whK{background:#1f6b35}.whK .whZ{background:#2c8a47}.whK b{font-weight:800}
.whGo{display:flex;justify-content:flex-end;margin:6px 0 4px}.whGo .b{font-size:22px;padding:14px 28px}
#sheet h3{margin:22px 0 4px}
</style>`);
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
  const lockOn = k => { const L = S.rLock || {}, I = L.items || { opts: 1, rodzina: 1 };
    const set = k === 'games' ? GAMES.every(g => gameSet(I, g[0])) : k.startsWith('g_') ? gameSet(I, k.slice(2)) : I[k];
    return L.on && L.pin && set && Date.now() > unlockT; };
  window.gLocked = id => lockOn('g_' + id);
  window.frPlay = id => { closeSheet(); guard('g_' + id, () => new Function(GAMES.find(g => g[0] === id)[4])()); };
  let waitT = 0;
  const guard = (k, fn) => {
    if (!lockOn(k)) return fn();
    pinAsk('Blokada – PIN rodzica', [S.rLock.pin], () => { unlockT = Date.now() + 3 * 6e4; fn(); });
    // okienko PIN otwarte: pytamy arkusz co 3 s i samo znika, gdy blokadę zdjęto w telefonie
    const d = $('#sheet .pinK'); clearInterval(waitT); if (S.url) sync(false);
    waitT = setInterval(() => {
      if (!d || !d.isConnected) return clearInterval(waitT);
      frApply(); if (!lockOn(k)) { clearInterval(waitT); closeSheet(); fn(); } else if (S.url && !syncing) sync(false);
    }, 3000);
  };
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
      if (r && r.ok) { const busy = (dom || []).filter(d => d.busy).map(d => d.id); dom = r.dev; dom.forEach(d => { if (busy.includes(d.id)) d.busy = 1; }); domAt = Date.now(); ST.set('rDom', dom); if (frView === 'dom' || frView === 'home') frRender(); }
      else if (manual) toast('Smart Life: ' + ((r && r.err) || 'brak odpowiedzi'), 6000); } finally { domBusy = false; } };
  const domOne = async id => { const r = await post(S.url, { key: S.key, action: 'tuya', op: 'one', id }); const d = dom && dom.find(x => x.id === id);
    if (r && r.ok && d) { d.on = r.on; if (r.st && r.st.length) d.st = r.st; ST.set('rDom', dom); if (frView === 'dom' || frView === 'home') frRender(); } };
  window.domTog = async (id, val) => { const d = dom.find(x => x.id === id), c = swCode(d); if (!c) return;
    const st = d.st.find(x => x.code === c), was = st.value; st.value = val === undefined ? !st.value : val; d.busy = 1; frRender();
    const r = await post(S.url, { key: S.key, action: 'tuya', op: 'cmd', id, code: c, value: st.value }); d.busy = 0;
    if (!r || !r.ok) { toast((d.on ? 'Nie udało się: ' : d.n + ' jest offline w chmurze Tuya: ') + ((r && r.err) || ''), 5000); st.value = was; frRender(); }
    else { d.on = true; frRender(); setTimeout(() => domOne(id), 2500); } };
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
    h += `<div class="lab" style="margin:-4px 0 6px">${domAt ? 'odświeżono ' + new Date(domAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' · co 15 s' : ''}</div>`;
    if (!dom) return h + '<p class="lab" style="font-size:20px">Wczytuję urządzenia… Jeśli długo nic: w telefonie AS Rodzina → Ramka w domu → Smart Life wpisz klucze Tuya.</p></div>';
    const ord = (a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0), sw = dom.filter(d => swCode(d)).sort(ord), se = dom.filter(d => !swCode(d) && sensTxt(d)).sort(ord);
    h += `<div class="lab" style="margin:4px 0 8px">PRZEŁĄCZNIKI I ŚWIATŁA</div><div class="dgrid">${sw.map(d => { const on = !!stOf(d, swCode(d));
      return `<button class="dv${d.on && on ? ' on' : ''}${d.on ? '' : ' off'}${d.busy ? ' busy' : ''}" onclick="domTog('${d.id}')"><span class="ic" style="background:${d.on && on ? '#f5d54755' : '#33343b'}">${isLight(d) ? '💡' : '🔌'}</span><b>${esc(d.n)}</b><span class="lab">${d.busy ? '⏳ chwilka…' : d.on ? (on ? 'włączone' : 'wyłączone') : '⚠️ offline'}</span></button>`; }).join('')}</div>`;
    if (se.length) h += `<div class="lab" style="margin:16px 0 8px">CZUJNIKI</div><div class="dgrid">${se.map(d => `<div class="dv${d.on ? '' : ' off'}"><span class="ic" style="background:#5aa9ff33">📟</span><b>${esc(d.n)}</b><span class="lab">${sensTxt(d)}</span></div>`).join('')}</div>`;
    return h + '</div>'; }
  setInterval(() => { if (frView === 'dom' || (frView === 'home' && Date.now() - domAt > 5 * 6e4)) domLoad(); }, 15e3); setTimeout(domLoad, 5000);
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));grid-gap:12px}
#fr .dv{border:0;border-radius:22px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:16px;text-align:left;display:flex;flex-direction:column}#fr .dv b{font-size:20px;font-weight:500;margin:6px 0 2px}
#fr .dv.on{background:#3a3520;box-shadow:inset 0 0 0 2px #f5d547}#fr .dv.off{opacity:.38;filter:grayscale(1)}#fr .dv.busy{animation:dvB 1s infinite alternate}@keyframes dvB{to{opacity:.55}}</style>`);

  // ================= CZAS – minutnik, stoper, budzik =================
  let tm = { tab: 'tim', end: 0, left: 0, run: false, sw: 0, swStart: 0, laps: [] }, ringOn = false, actx = null, ringT = null;
  if (!S.rAlarms) S.rAlarms = [];
  const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
  // odliczanie do daty / godziny (obok zegara) i działający minutnik
  const cdList = () => { const L = cdAll().map(c => ({ at: c.at, l: c.label || 'Odliczanie' })); if (tm.run && tm.end) L.unshift({ at: tm.end, l: 'Minutnik' }); return L; };
  const cdFmt = ms => { const d = Math.floor(Math.max(0, ms) / 864e5), r = fmt(Math.max(0, ms) % 864e5); return d ? d + (d === 1 ? ' dzień ' : ' dni ') + r : r; };
  const cdHtml = () => { const L = cdList().slice(0, 2); return L.length ? `<div class="cds">${L.map(c => `<div class="cdi"><span>⏳ ${esc(c.l)}</span><b data-cd="${c.at}">${cdFmt(c.at - Date.now())}</b></div>`).join('')}</div>` : ''; };
  window.cdSave = () => { const d = $('#cdD').value, t = $('#cdT').value; if (!d && !t) return toast('Wybierz godzinę albo datę');
    let at = new Date((d || dstr(new Date())) + 'T' + (t || '00:00') + ':00').getTime(); if (!d && at <= Date.now()) at = new Date(at).setDate(new Date(at).getDate() + 1);
    if (!(at > Date.now())) return toast('Ten termin już minął');
    cdPut(at, $('#cdL').value.trim()); frGo('home'); };
  window.cdDel = id => { cdRm(id); frRender(); };
  if (window.FRAME && (S.rCd || []).length) { S.rCd.forEach(c => cdPut(c.at, c.label)); S.rCd = []; saveAll(); }   // przeniesienie starych odliczań do wspólnych danych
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
    const done = window.FRAME && cdAll().find(c => Date.now() >= c.at);
    if (done && !ringOn) { cdRm(done.id); if (Date.now() - done.at < 3600000) ring('⏳ ' + (done.label || 'Czas minął!')); if (frView === 'home') frRender(); }
    $$('[data-cd]').forEach(e => { e.textContent = cdFmt(+e.dataset.cd - Date.now()); });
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
    const tabs = [['tim', '⏲️ Minutnik'], ['sw', '⏱️ Stoper'], ['al', '⏰ Budzik'], ['cd', '⏳ Odliczanie']].map(([k, l]) => `<button class="hb${tm.tab === k ? ' pri' : ''}" onclick="tmTab('${k}')">${l}</button>`).join('');
    let h = bar('Czas', tabs) + '<div class="vw" style="text-align:center">';
    if (tm.tab === 'tim') h += `<div id="tmBig" class="tbig">${fmt(tm.run ? tm.end - Date.now() : tm.left)}</div><div class="btns" style="justify-content:center">${[1, 3, 5, 10, 15, 30, 60].map(m => `<button class="hb" onclick="tmAdd(${m})">+${m} min</button>`).join('')}</div>
      <div class="btns" style="justify-content:center;margin-top:16px"><button class="hb pri big2" onclick="tmGo()">${tm.run ? '⏸ Pauza' : '▶ Start'}</button><button class="hb big2" onclick="tmReset()">↺ Zeruj</button></div>`;
    else if (tm.tab === 'sw') h += `<div id="tmBig" class="tbig">${fmt(tm.sw + (tm.swStart ? Date.now() - tm.swStart : 0))}</div><div class="btns" style="justify-content:center"><button class="hb pri big2" onclick="swGo()">${tm.swStart ? '⏸ Stop' : '▶ Start'}</button><button class="hb big2" onclick="swLap()">🏁 Okrążenie</button><button class="hb big2" onclick="swReset()">↺ Zeruj</button></div>
      <div style="margin-top:14px;font-size:22px">${tm.laps.map((l, i) => `<div class="lab" style="font-size:22px">#${tm.laps.length - i} &nbsp; ${fmt(l)}</div>`).join('')}</div>`;
    else if (tm.tab === 'cd') h += `<div style="max-width:760px;margin:0 auto;text-align:left"><div class="k"><label>Do godziny<input id="cdT" type="time"></label><label>Data (puste = najbliższa taka godzina)<input id="cdD" type="date"></label><label>Opis<input id="cdL" placeholder="np. Wyjazd, Kolacja"></label><button class="hb pri big2" onclick="cdSave()">⏳ Odliczaj</button></div>
      ${cdAll().map(c => `<div class="k" style="display:flex;align-items:center;margin-top:10px"><span style="flex:1"><b>${esc(c.label || 'Odliczanie')}</b><br><span class="lab">${new Date(c.at).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span></span><b class="thin" style="font-size:34px;margin-right:16px" data-cd="${c.at}">${cdFmt(c.at - Date.now())}</b><button class="hb" onclick="cdDel('${c.id}')">Usuń</button></div>`).join('')}</div>`;
    else h += `<div style="max-width:760px;margin:0 auto;text-align:left">${(S.rAlarms || []).map((a, i) => `<div class="k" style="display:flex;align-items:center;margin-bottom:10px"><span class="thin" style="font-size:56px;color:${a.on ? '#7dff8a' : '#9a9ba3'}" onclick="alAdd(${i})">${a.t}</span><span style="flex:1;margin-left:20px" onclick="alAdd(${i})"><b>${esc(a.label || 'Budzik')}</b><br><span class="lab">${a.days && a.days.length ? a.days.map(d => RDOW[d - 1]).join(' ') : 'jednorazowo'}</span></span><button class="hb${a.on ? ' pri' : ''}" onclick="alTog(${i})">${a.on ? 'WŁ' : 'WYŁ'}</button></div>`).join('') || '<p class="lab" style="font-size:20px">Brak budzików</p>'}
      <button class="hb pri big2" onclick="alAdd(-1)">＋ Dodaj budzik</button></div>`;
    return h + '</div>'; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .clkrow{display:flex;align-items:center;justify-content:center;max-width:100%}#fr .clkk.hascd .clk{font-size:calc(135px * var(--clk))}#fr .cds{margin-left:22px;text-align:left}#fr .cdi{background:#3a3520;border-radius:14px;padding:3px 12px;margin:4px 0;line-height:1.15;color:#ffd77a}#fr .cdi span{display:block;font-size:13px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fr .cdi b{font-family:Roboto,sans-serif;font-weight:300;font-size:26px;font-variant-numeric:tabular-nums;white-space:nowrap}#fr .tbig{font-family:Roboto,sans-serif;font-weight:200;font-size:200px;color:#7dff8a;text-shadow:0 0 18px rgba(125,255,138,.45);line-height:1.1;margin:10px 0 20px}#fr .big2{font-size:28px;padding:18px 30px}
#ring{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99;background:#1b1c20;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:rng 1s infinite}
#ring .rc{font-family:Roboto,sans-serif;font-weight:200;font-size:180px;color:#7dff8a;text-shadow:0 0 22px rgba(125,255,138,.5)}#ring .rt{font-size:46px;color:#f5b544;margin:10px 0 40px}
#ring .rb button{border:0;border-radius:28px;font:inherit;font-size:34px;padding:24px 40px;margin:0 12px;background:#2a2b31;color:#f2f2f4}#ring .rb .st{background:#ff6b4a;color:#fff}
@keyframes rng{50%{background:#2a2420}}</style>`);

  // aktualizacja z Opcji ramki: sprawdź → od razu zaproponuj instalację
  window.frUpd = async () => { await checkUpd(true); if (typeof UPD !== 'undefined' && UPD)
    sheet(`<h2>⬆️ Dostępna wersja ${esc(UPD.v)}</h2><p>Masz ${esc(appVer())}. Ramka pobierze plik z Dysku i otworzy instalator – stuknij w nim <b>Zainstaluj</b>. Po instalacji AS Ramka uruchomi się sama.</p><div class="row2"><button class="b" onclick="closeSheet()">Później</button><button class="b pri" onclick="closeSheet();doUpd()">Pobierz i zainstaluj</button></div>`); };
  // ================= MAŁY RATOWNIK – pierwsza pomoc dla dzieci =================
  const HELP = [
    { e: '📞', c: '#dc2626', t: 'Ktoś się nie budzi', s: ['Zawołaj go głośno i lekko potrząśnij za ramię.', 'Nie odpowiada? Zawołaj dorosłego albo od razu dzwoń 112.', 'Powiedz: KTO, CO SIĘ STAŁO i GDZIE JESTEŚ.', 'Nie rozłączaj się – pani albo pan z telefonu powie, co robić.'], rko: 1 },
    { e: '🔥💧', c: '#ea580c', t: 'Oparzenie', s: ['Polewaj oparzone miejsce chłodną wodą z kranu przez 20 minut.', 'Bez lodu, masła i kremów!', 'Pokaż oparzenie dorosłemu.'] },
    { e: '🩸', c: '#b91c1c', t: 'Rana i krew', s: ['Przyciśnij ranę czystym gazikiem albo ręcznikiem.', 'Trzymaj mocno.', 'Leci dużo krwi? Zawołaj dorosłego albo dzwoń 112.'] },
    { e: '👃', c: '#db2777', t: 'Krew z nosa', s: ['Usiądź i pochyl głowę do przodu – nie do tyłu!', 'Ściśnij miękką część nosa i trzymaj około 10 minut.', 'Oddychaj buzią.'] },
    { e: '😮‍💨', c: '#7c3aed', t: 'Ktoś się dławi', s: ['Powiedz: „Kaszl mocno!”', 'Nie może kaszleć ani mówić? Szybko zawołaj dorosłego albo dzwoń 112.', 'Nie wkładaj palców do buzi.'] },
    { e: '🤕', c: '#0891b2', t: 'Uderzenie w głowę', s: ['Usiądź spokojnie.', 'Przyłóż coś zimnego owiniętego w ściereczkę.', 'Bardzo boli, wymiotujesz, kręci się w głowie? Powiedz dorosłemu od razu.'] },
    { e: '🐝', c: '#16a34a', t: 'Ukąszenie, kleszcz', s: ['Pokaż ukąszenie dorosłemu.', 'Puchnie buzia albo trudno oddychać? Dzwoń 112.', 'Kleszcza wyjmuje dorosły.'] },
    { e: '🧪', c: '#ca8a04', t: 'Coś połknął lub wypił', s: ['Na przykład leki, chemię albo baterię.', 'Od razu powiedz dorosłemu.', 'Zabierz opakowanie, żeby je pokazać.'] }
  ];
  let helpI = -1, met = null;
  window.helpOpen = i => { helpI = i; frRender(); };
  window.rkoBeat = () => {
    if (met) { met.stop = true; clearInterval(met.sch); met = null; return frRender(); }
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { }
    const P = 60 / 110, t0 = actx ? actx.currentTime + .15 : 0; met = { n: 1, next: 0, t0 }; frRender();
    // dźwięk planowany z wyprzedzeniem na zegarze audio → równy rytm mimo pracy reszty ramki
    met.sch = setInterval(() => { if (!actx) return; while (t0 + met.next * P < actx.currentTime + .4) { const at = t0 + met.next * P, k = met.next % 30;
        const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = k === 29 ? 1200 : 700; g.gain.value = .22; o.connect(g); g.connect(actx.destination); o.start(at); o.stop(at + .05); met.next++; } }, 50);
    const draw = () => { if (!met || met.stop) return; const b = actx ? Math.floor((actx.currentTime - t0) / P) : 0;
      if (b >= 0 && b + 1 !== met.shown) { met.shown = b + 1; met.n = b % 30 + 1; const h = $('#rkoH'), c = $('#rkoN'); if (c) c.textContent = met.n; if (h) { h.classList.remove('b'); void h.offsetWidth; h.classList.add('b'); } }
      requestAnimationFrame(draw); };
    requestAnimationFrame(draw);
  };
  function vHelp() {
    const f = typeof fam === 'function' ? fam() : {}, addr = f.addr || '';
    let h = bar('🦸 Mały ratownik', `<button class="hb" onclick="frRodzina('sos')">Karta ICE (dorośli)</button>`) + '<div class="vw">';
    h += `<div class="k" style="display:flex;align-items:center;margin-bottom:12px;background:#3a1f1f"><span style="font-size:64px;margin-right:18px">📞</span><div><div style="font-size:40px;font-weight:800;color:#ff6b4a">112</div><div style="font-size:20px">Zawsze najpierw <b>zawołaj dorosłego</b>. Gdy nikogo nie ma – dzwoń <b>112</b>.</div>${addr ? `<div class="lab" style="font-size:18px;margin-top:4px">🏠 Nasz adres: <b style="color:#f2f2f4">${esc(addr)}</b></div>` : ''}</div></div>`;
    if (helpI < 0) {
      h += `<div class="hgrid">${HELP.map((x, i) => `<button class="hc" style="--c:${x.c}" onclick="helpOpen(${i})"><span>${x.e}</span><b>${x.t}</b></button>`).join('')}<button class="hc" style="--c:#ff6b4a" onclick="helpOpen(99)"><span>❤️</span><b>RKO – jak pomóc</b></button></div>`;
    } else if (helpI === 99) {
      h += `<button class="hb" onclick="helpOpen(-1)">‹ Wróć</button><div class="hstep"><h2>❤️ RKO – gdy ktoś nie oddycha</h2><ol>
        <li>Sprawdź, czy jest <b>bezpiecznie</b>.</li><li>Zawołaj i potrząśnij za ramiona. <b>Nie reaguje?</b></li><li><b>Dzwoń 112</b>, włącz głośnik. Pani albo pan z telefonu pomoże.</li>
        <li>Sprawdź, czy <b>normalnie oddycha</b> (patrz, słuchaj – do 10 sekund).</li><li>Nie oddycha? <b>Uciskaj środek klatki piersiowej</b> mocno i szybko – <b>30 razy</b>.</li>
        <li>Rytm jak w piosence „Stayin’ Alive” – około 2 uciski na sekundę.</li><li>Uciskaj, aż przyjedzie pomoc albo dorosły przejmie.</li></ol>
        <div style="text-align:center;margin-top:14px"><button class="hb pri big2" onclick="rkoBeat()">${met ? '⏹ Stop' : '▶ Ćwicz rytm uciśnięć'}</button>${met ? `<div id="rkoH" class="rkoh b">❤️</div><div id="rkoN" class="rkon">${met.n || 1}</div>` : ''}</div>
        <p class="lab" style="font-size:16px">Ćwicz tylko na poduszce albo misiu – nigdy na zdrowej osobie! Zgodne z wytycznymi ERC 2025.</p></div>`;
    } else { const x = HELP[helpI];
      h += `<button class="hb" onclick="helpOpen(-1)">‹ Wróć</button><div class="hstep" style="--c:${x.c}"><div class="he">${x.e}</div><h2>${x.t}</h2><ol>${x.s.map(t => `<li>${t}</li>`).join('')}</ol>${x.rko ? '<button class="hb pri big2" onclick="helpOpen(99)">❤️ Nie oddycha? RKO</button>' : ''}</div>`; }
    return h + '</div>'; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .hgrid{display:grid;grid-template-columns:repeat(3,1fr);grid-gap:12px}
#fr .hc{border:0;border-radius:22px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:18px;display:flex;align-items:center;box-shadow:inset 6px 0 0 var(--c);min-height:110px;text-align:left}#fr .hc span{font-size:52px;margin-right:16px}#fr .hc b{font-size:24px;font-weight:600}
#fr .hstep{background:#2a2b31;border-radius:24px;padding:22px 30px;margin-top:12px;box-shadow:inset 8px 0 0 var(--c,#ff6b4a)}#fr .hstep .he{font-size:80px}#fr .hstep h2{font-size:36px;margin:6px 0 10px}#fr .hstep ol{font-size:28px;line-height:1.5;padding-left:34px}#fr .hstep li{margin:6px 0}
#fr .rkoh{font-size:110px;display:inline-block;margin:10px 30px 0 0;vertical-align:middle}#fr .rkoh.b{animation:hb .5s}#fr .rkon{display:inline-block;font-size:110px;font-weight:200;color:#7dff8a;vertical-align:middle;width:180px}
@keyframes hb{0%{transform:scale(1.35)}100%{transform:scale(1)}}</style>`);

  // ================= BALONOWE HASŁO (zamiast wisielca) =================
  const W0 = [['KOT', 'zwierzę', '🐱'], ['PIES', 'zwierzę', '🐶'], ['SŁOŃ', 'zwierzę', '🐘'], ['ŻABA', 'zwierzę', '🐸'], ['BANAN', 'owoc', '🍌'], ['JABŁKO', 'owoc', '🍎'], ['TRUSKAWKA', 'owoc', '🍓'],
    ['SAMOCHÓD', 'pojazd', '🚗'], ['ROWER', 'pojazd', '🚲'], ['RAKIETA', 'pojazd', '🚀'], ['CHOINKA', 'święta', '🎄'], ['MIKOŁAJ', 'święta', '🎅'], ['PREZENT', 'święta', '🎁'], ['BAŁWAN', 'zima', '⛄'],
    ['SŁOŃCE', 'pogoda', '☀️'], ['TĘCZA', 'pogoda', '🌈'], ['PIŁKA', 'zabawka', '⚽'], ['LALKA', 'zabawka', '🪆'], ['KSIĄŻKA', 'w domu', '📖'], ['ŁÓŻKO', 'w domu', '🛏️']];
  const ALPH = 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPQRSŚTUVWXYZŹŻ'.split('');
  let wd = null;
  window.wordNew = () => { const own = live('words').filter(x => x.w), pool = own.length ? own.map(x => [x.w.toUpperCase(), x.cat || x.hint || '', x.e || '❓']) : W0;
    const p = pool[Math.floor(Math.random() * pool.length)]; wd = { w: p[0], cat: p[1], e: p[2], got: [], miss: [], bal: 7 }; frGo('word'); };
  window.wordTap = L => { const g = wd; if (!g || g.end || g.got.includes(L) || g.miss.includes(L)) return;
    if (g.w.includes(L)) g.got.push(L); else { g.miss.push(L); g.bal--; }
    const done = g.w.split('').every(c => c === ' ' || g.got.includes(c)); if (done) g.end = 'win'; else if (g.bal <= 0) g.end = 'lose';
    frRender(); };
  function vWord() { const g = wd;
    const word = g.w.split('').map(c => c === ' ' ? '<i class="sp"></i>' : `<span class="lt${g.got.includes(c) || g.end ? ' on' : ''}">${g.got.includes(c) || g.end ? c : ''}</span>`).join('');
    const bal = Array.from({ length: 7 }, (_, i) => `<span class="bl${i < g.bal ? '' : ' pop'}" style="--h:${i * 47}">${i < g.bal ? '🎈' : '💥'}</span>`).join('');
    let h = bar('🎈 Balonowe hasło', `<button class="hb" onclick="wordNew()">Nowe hasło</button>`) + '<div class="vw" style="text-align:center">';
    h += `<div class="bls">${bal}</div><div class="lab" style="font-size:24px;margin:6px 0">Podpowiedź: <b style="color:#f5b544">${esc(g.cat || '—')}</b> ${g.bal <= 4 || g.end ? `<span style="font-size:40px;vertical-align:middle">${g.e}</span>` : ''}</div><div class="wd">${word}</div>`;
    if (g.end) h += `<div style="font-size:44px;font-weight:800;margin:18px 0">${g.end === 'win' ? '🎉 Brawo! Zgadliście!' : '🙈 Balony odleciały… To było: ' + esc(g.w)}</div><button class="hb pri big2" onclick="wordNew()">Następne hasło ▶</button>`;
    else h += `<div class="kb">${ALPH.map(L => `<button class="${g.got.includes(L) ? 'ok' : g.miss.includes(L) ? 'no' : ''}" onclick="wordTap('${L}')">${L}</button>`).join('')}</div>`;
    return h + '</div>'; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .bls{font-size:64px;letter-spacing:6px;min-height:84px}#fr .bl{display:inline-block;animation:fl 3s ease-in-out infinite;animation-delay:calc(var(--h) * 10ms);filter:hue-rotate(calc(var(--h) * 1deg))}#fr .bl.pop{animation:none;opacity:.5}
@keyframes fl{50%{transform:translateY(-10px)}}#fr .wd{margin:14px 0 18px}#fr .wd .lt{display:inline-block;width:64px;height:80px;margin:0 5px;border-bottom:5px solid #9a9ba3;font-size:60px;font-weight:700;line-height:80px;color:#f2f2f4}#fr .wd .lt.on{border-color:#7dff8a}#fr .wd .sp{display:inline-block;width:40px}
#fr .kb{display:grid;grid-template-columns:repeat(12,1fr);grid-gap:8px;max-width:1300px;margin:0 auto}#fr .kb button{height:72px;border:0;border-radius:16px;background:#2a2b31;color:#f2f2f4;font:inherit;font-size:30px;font-weight:600}#fr .kb .ok{background:#2f7d4f}#fr .kb .no{background:#3a2a2a;color:#6b6b6b}</style>`);

  // ---- kostki i moneta ----
  let lk = { m: 'd1', v: [], spin: false };
  window.luck = m => { lk = { m, v: m === 'coin' ? [] : m === 'd2' ? [1, 1] : [1], spin: false }; frGo('luck'); };
  window.luckGo = () => { if (lk.spin) return; lk.spin = true; lk.res = ''; let n = 0;
    const t = setInterval(() => { n++; if (lk.m === 'coin') lk.v = [n % 2]; else lk.v = lk.v.map(() => 1 + Math.floor(Math.random() * 6)); frRender();
      if (n >= 12) { clearInterval(t); lk.spin = false; if (lk.m === 'coin') lk.v = [Math.random() < .5 ? 0 : 1]; frRender(); } }, 80); };
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const die = v => `<div class="die${lk.spin ? ' sp' : ''}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<i${PIPS[v].includes(i) ? ' class="p"' : ''}></i>`).join('')}</div>`;
  function vLuck() {
    const tabs = [['d1', '🎲 Kostka'], ['d2', '🎲🎲 Dwie'], ['coin', '🪙 Moneta']].map(([k, l]) => `<button class="hb${lk.m === k ? ' pri' : ''}" onclick="luck('${k}')">${l}</button>`).join('');
    let h = bar('Losowanie', tabs + `<button class="hb" onclick="whStart()">🎡 Koło</button>`) + '<div class="vw" style="text-align:center;padding-top:40px">';
    if (lk.m === 'coin') { const c = lk.v[0]; h += `<div class="coin${lk.spin ? ' sp' : ''}" onclick="luckGo()">${c === undefined ? '?' : c ? '1' : '🦅'}</div><div class="lres">${lk.spin || c === undefined ? 'Dotknij monetę' : c ? 'RESZKA' : 'ORZEŁ'}</div>`; }
    else { h += `<div class="dice" onclick="luckGo()">${lk.v.map(die).join('')}</div><div class="lres">${lk.spin ? '…' : lk.v.length > 1 ? 'Razem: ' + lk.v.reduce((a, b) => a + b, 0) : 'Dotknij kostkę'}</div>`; }
    return h + `<button class="hb pri big2" onclick="luckGo()">${lk.m === 'coin' ? '🪙 Rzuć monetą' : '🎲 Rzuć'}</button></div>`; }
  document.head.insertAdjacentHTML('beforeend', `<style>#fr .dice{display:inline-flex}#fr .die{width:240px;height:240px;margin:0 24px;background:#f2f2f4;border-radius:40px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:26px;box-shadow:0 10px 30px #0008}
#fr .die i{display:block;margin:12%;border-radius:50%}#fr .die i.p{background:#1b1c20}#fr .die.sp{transform:rotate(12deg) scale(.94)}
#fr .coin{display:inline-flex;align-items:center;justify-content:center;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a3,#d4a017 60%,#9a7210);color:#5b4307;font-size:140px;font-weight:900;box-shadow:0 10px 30px #0008,inset 0 0 0 12px #c9961466}#fr .coin.sp{transform:scaleX(.15)}
#fr .lres{font-size:56px;font-weight:800;margin:26px 0 20px;color:#f5b544}</style>`);

  // ================= KARTECZKI =================
  window.notesHide = () => { const d = $('#notes'); if (d) d.innerHTML = ''; };
  window.notesDraw = () => { if (ndr) return; let d = $('#notes'); if (!d) { document.body.insertAdjacentHTML('beforeend', '<div id="notes"></div>'); d = $('#notes'); }
    if (frView !== 'home' || ssOn) return notesHide();
    d.innerHTML = live('notes').slice(-8).map((n, i) => `<div class="note${n.m ? '' : ' auto'}" style="${n.m ? `left:${8 + (n.x || .5) * 70}%;top:${12 + (n.y || .5) * 60}%` : `right:${18 + i * 14}px;bottom:calc(28vh + ${i * 46}px)`};background:${n.c || '#fde68a'};transform:rotate(${(n.r || 0).toFixed(1)}deg)" data-id="${n.id}" onpointerdown="noteDrag(event,this)"><i></i><button class="nx" onpointerdown="event.stopPropagation()" onclick="noteDone('${n.id}',this.parentNode)">✕</button>${esc(n.t)}${n.by ? `<small>– ${esc(n.by)}</small>` : ''}</div>`).join(''); };
  let ndr = null;
  window.noteDrag = (ev, el) => { ev.preventDefault(); const r = el.getBoundingClientRect(); el.style.left = el.offsetLeft + 'px'; el.style.top = el.offsetTop + 'px'; el.style.right = el.style.bottom = 'auto'; ndr = { el, id: el.dataset.id, dx: ev.clientX - r.left, dy: ev.clientY - r.top, mv: 0 }; el.style.zIndex = 5; el.style.transition = 'none';
    try { el.setPointerCapture(ev.pointerId); } catch (e) { }
    el.onpointermove = e => { if (!ndr) return; ndr.mv = 1; el.style.left = Math.max(0, Math.min(innerWidth - el.offsetWidth, e.clientX - ndr.dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - el.offsetHeight, e.clientY - ndr.dy)) + 'px'; };
    el.onpointerup = el.onpointercancel = () => { const d = ndr; ndr = null; el.onpointermove = null; el.style.transition = ''; if (!d || !d.mv) return;
      const n = byId('notes', d.id); if (!n) return; const lx = el.offsetLeft / innerWidth * 100, ty = el.offsetTop / innerHeight * 100;
      n.m = 1; n.x = Math.max(-0.1, Math.min(1.3, (lx - 8) / 70)); n.y = Math.max(-0.2, Math.min(1.4, (ty - 12) / 60)); put('notes', n); }; };
  window.noteDone = (id, el) => { el.classList.add('off'); setTimeout(() => { del('notes', id); notesDraw(); }, 400); };
  // ================= CHIPY: odliczania + śmieci =================
  window.clkChips = () => { const n = new Date(), tm = new Date(); tm.setDate(tm.getDate() + 1); let c = '';
    const tr = n.getHours() >= 16 ? trashOn(dstr(tm)) : trashOn(today()).filter(() => n.getHours() < 10);
    if (tr.length) c += `<span class="chip2 tr">🗑️ ${n.getHours() >= 16 ? 'Jutro' : 'Dziś'}: ${tr.map(t => (TRASH_E[t.type] || '') + ' ' + esc(t.type)).join(', ')}</span>`;
    c += cntList().map(x => `<span class="chip2${x.d <= 7 ? ' hot' : ''}">${x.e} ${esc(x.n)} ${x.d === 0 ? '– dziś!' : x.d === 1 ? 'jutro' : x.e === '🎂' ? x.d + ' d.' : 'za ' + x.d + ' dni'}</span>`).join('');
    return c ? `<div class="chips2">${c}</div>` : ''; };
  // ================= SZYBKIE ZAKUPY =================
  const QE = { mleko: '🥛', chleb: '🍞', masło: '🧈', jajka: '🥚', ser: '🧀', jogurt: '🥛', banany: '🍌', jabłka: '🍎', woda: '💧', makaron: '🍝', ryż: '🍚', kawa: '☕', herbata: '🍵', 'papier toaletowy': '🧻', pieluchy: '👶', ziemniaki: '🥔', pomidory: '🍅', ogórki: '🥒', kurczak: '🍗', szynka: '🥓', cukier: '🍬', mąka: '🌾', płatki: '🥣', sok: '🧃', keczup: '🥫', marchew: '🥕', cebula: '🧅' };
  const QBASE = ['mleko', 'chleb', 'masło', 'woda 5 l', 'ziemniaki', 'cebula', 'szynka', 'pomidor', 'ogórek', 'mąka', 'cukier', 'coś słodkiego', 'jajka', 'ser żółty', 'jogurt', 'banany'];
  Object.assign(QE, { 'woda 5 l': '💧', cebula: '🧅', pomidor: '🍅', ogórek: '🥒', cukier: '🧂', 'coś słodkiego': '🍫', 'ser żółty': '🧀', masło: '🧈', jajka: '🥚' });
  function qList() { // stałe podstawy + najczęstsze jedzenie (bez rzeczy z apteczki)
    const med = new Set(live('stock').map(x => String(x.name || '').toLowerCase().trim())), cnt = {};
    (D.shop || []).forEach(x => { const k = String(x.name || '').toLowerCase().trim(); if (!k || med.has(k) || /apte|lek|zdrow|leki/i.test(x.cat || '') || /syrop|tabl|mg|plastr|bandaż|gaza|opatr|rękawiczk/i.test(k)) return; cnt[k] = (cnt[k] || 0) + 1; });
    const top = (S.qBase || QBASE).slice(); Object.keys(cnt).filter(k => cnt[k] >= 3).sort((a, b) => cnt[b] - cnt[a]).forEach(k => { if (top.length < 24 && !top.includes(k)) top.push(k); }); return top; }
  window.qAdd = n => { const on = live('shop').find(x => !x.done && String(x.name).toLowerCase() === n);
    if (on) { on.del = 1; put('shop', on); toast('Usunięto: ' + n); } else { const p = (typeof prodMap === 'function' ? prodMap() : {})[n] || {}; put('shop', { name: p.name || n.charAt(0).toUpperCase() + n.slice(1), qty: '', shop: p.shop || '', cat: p.cat || 'Inne', done: 0 }); toast('🛒 Dopisano: ' + n); }
    sync(false); frRender(); };
  function vQshop() { const on = live('shop').filter(x => !x.done), onN = on.map(x => String(x.name).toLowerCase());
    let h = bar('🛒 Szybkie zakupy', `<button class="hb" onclick="frRodzina('shop')">Pełna lista ›</button>`) + '<div class="vw">';
    h += `<div class="lab" style="margin:4px 0 8px">STUKNIJ, ŻEBY DOPISAĆ (DRUGI RAZ – USUŃ)</div><div class="qgrid">${qList().map(n => `<button class="${onN.includes(n) ? 'on' : ''}" onclick="qAdd('${esc(n).replace(/'/g, '')}')"><span>${QE[n] || '🛍️'}</span><b>${esc(n)}</b></button>`).join('')}</div>`;
    h += `<div class="lab" style="margin:16px 0 8px">NA LIŚCIE (${on.length})</div><div style="font-size:22px">${on.map(x => esc(x.name)).join(' · ') || '—'}</div>`;
    return h + '</div>'; }
  // ================= LAMPKA NOCNA =================
  let lampOn = false, lampT = null;
  window.lamp = (min) => { const d = document.createElement('div'); d.id = 'lamp'; lampOn = true; if (N && N.bright) N.bright(.35);
    d.innerHTML = `<div class="lw"><div class="lt">🌙 Dobranoc</div><div class="lb">${[0, 20, 40, 60].map(m => `<button onclick="event.stopPropagation();lampSet(${m})">${m ? m + ' min' : 'bez końca'}</button>`).join('')}<button onclick="event.stopPropagation();lampOff()">✕ Wyłącz</button></div></div>`;
    document.body.appendChild(d); lampSet(min || 0); };
  window.lampSet = m => { clearTimeout(lampT); if (m) lampT = setTimeout(lampOff, m * 6e4); const b = $('#lamp .lw'); if (b) { b.style.opacity = 1; setTimeout(() => { if (b) b.style.opacity = 0; }, 2500); } };
  window.lampOff = () => { lampOn = false; clearTimeout(lampT); const d = $('#lamp'); if (d) d.remove(); if (N && N.bright) N.bright(-1); last = Date.now(); };
  document.addEventListener('click', e => { if (lampOn && e.target.id === 'lamp') { const b = $('#lamp .lw'); if (b) { b.style.opacity = 1; setTimeout(() => { b.style.opacity = 0; }, 3000); } } });
  { const s0 = window.ssShow; window.ssShow = f => { if (lampOn) return; s0(f); }; }
  // ================= WI-FI QR =================
  function vWifi() { const w = S.rWifi || {};
    if (!w.s) return bar('📶 Wi-Fi dla gości') + '<div class="vw"><p class="lab" style="font-size:22px">Wpisz nazwę sieci i hasło w telefonie: AS Rodzina → Ramka w domu → Wi-Fi dla gości.</p></div>';
    const esc2 = x => String(x || '').replace(/([\\;,:"])/g, '\\$1'), qr = qrcode(0, 'M'); qr.addData('WIFI:T:WPA;S:' + esc2(w.s) + ';P:' + esc2(w.p) + ';;'); qr.make();
    return bar('📶 Wi-Fi dla gości') + `<div class="vw" style="text-align:center"><div class="qrw">${qr.createSvgTag({ cellSize: 10, margin: 2, scalable: true })}</div><div style="font-size:34px;margin-top:16px">📶 <b>${esc(w.s)}</b></div><div class="lab" style="font-size:24px">hasło: <b style="color:#f2f2f4">${esc(w.p || '—')}</b></div><p class="lab" style="font-size:18px">Zeskanuj aparatem telefonu, żeby się połączyć.</p></div>`; }
  $('#ss').insertAdjacentHTML('beforeend', '<button id="ssLamp" title="Lampka nocna">🌙</button>');
  document.body.insertAdjacentHTML('beforeend', '<div id="frTop"><button onclick="lamp()" title="Lampka nocna">🌙</button><button onclick="frGo(\'wifi\')" title="Wi-Fi dla gości">📶</button></div>');
  document.head.insertAdjacentHTML('beforeend', `<style>
#notes{position:fixed;top:0;left:0;right:0;bottom:0;z-index:35;pointer-events:none}.note{position:absolute;pointer-events:auto;touch-action:none;width:320px;min-height:200px;padding:38px 24px 20px;color:#2a2416;font-size:32px;font-weight:600;line-height:1.25;box-shadow:0 10px 24px #0007;border-radius:3px 3px 18px 3px;transition:transform .35s,opacity .35s;font-family:Caveat,'Segoe Print',cursive}
.note i{position:absolute;top:-10px;left:50%;width:70px;height:24px;margin-left:-35px;background:#ffffff88;transform:rotate(-3deg)}.note .nx{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;border-radius:50%;background:#0000001f;color:#2a2416;font-size:22px;font-weight:900}
.note small{display:block;font-size:20px;font-weight:400;margin-top:8px;opacity:.7}.note.off{transform:scale(.2) rotate(40deg)!important;opacity:0}
#fr .chips2{margin-top:12px;display:flex;flex-wrap:wrap;justify-content:center}#fr .chip2{background:#33343b;border-radius:14px;padding:4px 11px;margin:3px;font-size:16px;color:#f2f2f4;white-space:nowrap}.chip2.hot{background:#4a3a12;color:#ffd77a}#fr .chip2.tr{background:#4a3a14;color:#f5d547}
#fr .pplk{position:relative}#fr .heroB{position:absolute;top:10px;left:50%;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(90deg,#f5b544,#f97316);color:#1b1c20;border-radius:18px;padding:10px 20px;font-size:24px;font-weight:700}#fr .pp{position:relative}#fr .crown{position:absolute;top:-14px;left:50%;margin-left:-18px;font-size:36px;z-index:2}
#fr .qgrid{display:grid;grid-template-columns:repeat(8,1fr);grid-gap:10px}#fr .qgrid button{border:0;border-radius:18px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:14px 6px;display:flex;flex-direction:column;align-items:center}#fr .qgrid span{font-size:44px}#fr .qgrid b{font-size:16px;font-weight:500;margin-top:4px}#fr .qgrid .on{background:#2f4a33;box-shadow:inset 0 0 0 2px #7dff8a}
#lamp{position:fixed;top:0;left:0;right:0;bottom:0;z-index:97;background:radial-gradient(circle at 50% 45%,#ffcf8a,#ff9a4a 55%,#b4542a)}#lamp .lw{position:absolute;bottom:40px;left:0;right:0;text-align:center;transition:opacity 1s}#lamp .lt{font-size:44px;color:#5a2a10;margin-bottom:16px}#lamp .lb button{border:0;border-radius:20px;background:#ffffff66;color:#5a2a10;font:inherit;font-size:22px;padding:14px 20px;margin:0 6px}
#ssLamp{position:absolute;right:24px;bottom:24px;z-index:5;border:0;width:76px;height:76px;border-radius:50%;background:#0006;color:#fff;font-size:36px;opacity:.55}
#frTop{position:fixed;top:14px;right:16px;z-index:36;display:flex}#frTop button{border:0;width:52px;height:52px;border-radius:50%;background:#2a2b31cc;color:#f2f2f4;font-size:24px;margin-left:8px}html:not(.frHome) #frTop{display:none}
#fr .qrw{display:inline-block;background:#fff;padding:18px;border-radius:24px;width:440px;height:440px}#fr .qrw svg{width:100%;height:100%}
</style>`);
  setInterval(() => { if (frView === 'home' && !ssOn) notesDraw(); }, 30000);

  // ================= czytelność, przyciski, gry =================
  document.head.insertAdjacentHTML('beforeend', `<style>
#fr{--mut:#c4c5cd}#fr .lab{color:#c4c5cd;font-size:19px}#fr .sm .v{font-size:48px}#fr .ev2{font-size:19px}#fr .ev2 b{width:58px;color:#c4c5cd}#fr .dh2{font-size:17px}#fr .pp .lab{font-size:19px}#fr .pp b{font-size:24px}
#fr .duo.q4 .lab{font-size:16px}#fr .gh>div{font-size:17px;color:#c4c5cd}#fr .ga .gl{font-size:15px}#fr .gae{font-size:17px}#fr .gt>div{font-size:16px;color:#b6b7bf}#fr .gev{font-size:18px}#fr .gev span{font-size:16px}#fr .mo>div{font-size:16px}#fr .mo .d{font-size:19px}#fr .e2{font-size:18px}#fr .e2 b{font-size:16px}#fr .wk h4{font-size:20px}#fr .chip2{font-size:clamp(12px,1.9vh,18px);padding:2px 8px;margin:2px}#fr .chore small,#fr .chore .due{font-size:15px}
#fr .vbar .hb{min-height:58px;min-width:58px;font-size:22px}#fr .vbar>.hb:first-child{width:76px;height:66px;font-size:36px}#fr .calc{min-height:48px;font-size:19px}
.hmr{display:flex;align-items:center;flex-wrap:wrap;margin:10px 0;font-size:20px}.hmr span{display:inline-flex;align-items:center;margin:0 10px}#fr .hmr select{width:auto;font-size:24px;padding:10px 14px;min-width:92px}
.gmg{display:grid;grid-template-columns:repeat(4,1fr);grid-gap:16px;margin:14px 0 6px}.gmi{border:0;border-radius:24px;background:#2a2b31;color:#f2f2f4;font:inherit;padding:20px 8px 16px;display:flex;flex-direction:column;align-items:center}.gmi span{width:104px;height:104px;border-radius:28px;display:flex;align-items:center;justify-content:center;font-size:58px;margin-bottom:12px;box-shadow:0 6px 16px #0006}.gmi b{font-size:20px;font-weight:600;line-height:1.2;min-height:48px;text-align:center}
#fr .kb{max-width:1760px;grid-gap:10px}#fr .kb button{height:11vh;font-size:46px}
html.ramka #fr .nk-pad{grid-template-columns:repeat(6,190px)}html.ramka #fr .nk-pad button{height:13vh;font-size:58px}
#fr .opt label{font-size:21px}#fr .opt .sub{font-size:18px}#fr .opt label input[type=checkbox]{width:26px;height:26px;vertical-align:middle;margin-right:8px}
#fr .dgb .ln{background:#4a4b55}#fr .dgb .ln.h{height:24px;border-radius:12px}#fr .dgb .ln.v{width:24px;border-radius:12px}
.note{width:270px;min-height:150px;font-size:30px}
#eve,#morn,#stars{position:fixed;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Roboto,sans-serif;color:#f2f2f4;text-align:center;overflow:hidden}
#eve{z-index:92;background:#05060a}#eve .c{font-size:24vh;font-weight:300;color:#5fbf6c;line-height:1}#eve h3{font-size:4vh;color:#8d8f99;font-weight:500;margin:3vh 0 1vh}#eve .l{font-size:4vh;color:#a9abb3;margin:.6vh 0}
#morn{z-index:93;background:linear-gradient(160deg,#1d3b5c,#6a3f6f 60%,#c9773b)}#morn h1{font-size:8vh;margin:0}#morn .w{font-size:5vh;margin:1vh 0 3vh}#morn .g{display:flex;justify-content:center;align-items:stretch;width:96%}#morn .p{background:#0006;border-radius:28px;padding:2vh 1.4vw;margin:0 .6vw;flex:1;max-width:420px}#morn .p b{display:block;font-size:4.2vh;margin:1vh 0}#morn .p div{font-size:3vh;margin:.8vh 0;line-height:1.3}#morn .p .av{margin:0 auto}#morn small{font-size:2.6vh;opacity:.75;margin-top:3vh}
#stars{z-index:94;background:#0d0f18f2}#stars h1{font-size:7vh;margin:0 0 3vh}#stars .r{display:flex;align-items:center;width:80%;margin:1vh 0}#stars .r b{font-size:4vh;width:20%;text-align:left;margin-left:2vw}#stars .r .s{flex:1;text-align:left;font-size:4.4vh;line-height:1.1}#stars .r .s i{font-style:normal;display:inline-block;animation:stin .5s backwards}#stars .r em{font-style:normal;font-size:5vh;font-weight:800;color:#f5b544;width:10%}
@keyframes stin{from{opacity:0;transform:scale(3) rotate(-90deg)}}
#doseBar{order:-1;flex:none;display:flex;align-items:center;box-sizing:border-box;height:52px;margin:14px 14px 0;padding:0 18px;border-radius:18px;background:rgba(62,76,108,.42);border:1px solid rgba(255,255,255,.15);color:#f4f6fb;font-size:20px;overflow:hidden}#doseBar .dsz{flex:none;color:#b6bfd3;margin-right:14px}#doseBar .dsi{flex:none;color:#7ee0c0;margin-right:14px;line-height:0}#doseBar .ds{display:flex;align-items:baseline;min-width:0;padding-right:18px;margin-right:18px;border-right:1px solid rgba(255,255,255,.14)}#doseBar .ds:last-child{border:0;margin:0;padding:0}#doseBar .dst{flex:none;font-weight:600;color:#7ee0c0;font-variant-numeric:tabular-nums;margin-right:10px}#doseBar .dsm{flex:none;font-weight:600;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:14px}#doseBar .dsw{color:#b6bfd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#doseBar .now .dst{color:#ffc46b}
</style>`);
  if (!S.rNight) S.rNight = { on: true, from: '21:00', to: '07:00' };
  if (!S.rMorn) S.rMorn = { on: true, from: '07:45' };
  const hmSel = (v, o, k) => { const [h, m] = String(v || '00:00').split(':').map(Number);
    const opt = (n, sel, step) => Array.from({ length: n }, (_, i) => i * step).map(x => `<option value="${pad(x)}"${x === sel ? ' selected' : ''}>${pad(x)}</option>`).join('');
    return `<span><select onchange="frHm('${o}','${k}',0,this.value)">${opt(24, h, 1)}</select>&nbsp;:&nbsp;<select onchange="frHm('${o}','${k}',1,this.value)">${opt(12, Math.floor(m / 5) * 5, 5)}</select></span>`; };
  window.frHm = (o, k, i, val) => { const p = String(S[o][k] || '00:00').split(':'); p[i] = val; S[o][k] = p.join(':'); saveAll(); };
  window.frSw = (o, on) => { if (o === 'rStars') S.rStars = on; else S[o].on = on; saveAll(); frTopUpd(); doseDraw(); };
  const micExt = () => { try { return !!(N && N.micExt && N.micExt()); } catch (e) { return false; } };
  function frPlusOpts() {
    const ck = (o, on, t) => `<label><input type="checkbox" ${on ? 'checked' : ''} onchange="frSw('${o}',this.checked)"> ${t}</label>`;
    return `<div class="opt"><h2>🌙 Tryb nocny</h2>${ck('rNight', S.rNight.on, 'Po minucie bez dotyku: ciemny ekran, duży zegar i plan na jutro')}<div class="hmr">Od ${hmSel(S.rNight.from, 'rNight', 'from')} do ${hmSel(S.rNight.to, 'rNight', 'to')}</div><p class="sub">Czarny ekran („Wyłącz ekran w nocy” wyżej) ma pierwszeństwo.</p><button class="hb" onclick="frEve(true)">Pokaż teraz</button></div>
      <div class="opt"><h2>☀️ Dzień dobry</h2>${ck('rMorn', S.rMorn.on, 'Rano przez 15 minut: plan dzieci, pogoda, co spakować, leki')}<div class="hmr">Od godziny ${hmSel(S.rMorn.from, 'rMorn', 'from')}</div><button class="hb" onclick="frMorn(true)">Pokaż teraz</button></div>
      <div class="opt"><h2>⭐ Tablica gwiazdek</h2>${ck('rStars', S.rStars, 'Po odhaczeniu obowiązku pokaż gwiazdki z ostatnich 7 dni')}<button class="hb" onclick="frStars()">Pokaż teraz</button></div>
      <div class="opt"><h2>🎤 Kartka głosem</h2><p class="sub">Mikrofon na słuchawkach (jack lub USB-C): <b>${micExt() ? 'wykryty – przycisk 🎤 jest na ekranie głównym' : 'nie wykryty'}</b></p><button class="hb" onclick="frTopUpd();frRender()">Sprawdź ponownie</button></div>
      <div class="opt"><h2>🔍 Co potrafi to urządzenie</h2><p class="sub">Mikrofon, jack, USB, karta SD, pamięć</p><button class="hb" onclick="hwDlg()">Sprawdź zasoby</button></div>`;
  }
  // --- kartka głosem ---
  window.frVoice = () => listen('Powiedz, co napisać na kartce', t => { const x = String(t).trim().replace(/^kartka[:,]?\s*/i, ''); if (!x) return;
    put('notes', { t: x.charAt(0).toUpperCase() + x.slice(1), c: '#fde68a', by: 'Ramka', at: Date.now(), x: .5, y: .5, r: Math.random() * 6 - 3 }); toast('📝 Przyklejone'); notesDraw(); });
  function frTopUpd() { const box = $('#frTop'); if (!box) return;
    const btn = (id, on, html, title, fn) => { let b = $('#' + id); if (!on) { if (b) b.remove(); return; } if (!b) { b = document.createElement('button'); b.id = id; b.title = title; b.innerHTML = html; b.onclick = fn; box.insertBefore(b, box.firstChild); } };
    btn('frMicB', micExt(), '🎤', 'Kartka głosem', () => frVoice()); btn('frStarB', !!S.rStars, '⭐', 'Tablica gwiazdek', () => frStars()); }
  // --- następna dawka leku ---
  // Zaplanowana dawka może być za wiele dni: pokazujemy ją od razu, zawsze z dniem. Najnowsze podanie leku zastępuje wcześniejsze.
  function doseNext() {
    const out = [], now = Date.now();
    kids().forEach(k => { const last = {}; live('doses').filter(x => x.child === k.id && x.dt && toDate(x.dt).getTime() <= now + 6e4).sort((a, b) => a.dt.localeCompare(b.dt)).forEach(d => { last[subOf(d)] = d; });
      const sick = live('episodes').some(e => e.child === k.id && !e.end);
      Object.entries(last).forEach(([sub, d]) => {   // „przypomnij” przy dawce, a w chorobie także odstęp wpisany przy leku
        const gap = sick && now - toDate(d.dt).getTime() < 864e5 ? Math.max(0, ...medsAll().filter(x => String(x.s || x.n).toLowerCase() === sub).map(x => +x.gap || 0)) : 0;
        const at = d.remAt ? toDate(d.remAt).getTime() : gap ? toDate(d.dt).getTime() + gap * 36e5 : 0;
        if (!at) return;
        if (now - at < (d.remAt && d.remDay ? 24 : 2) * 36e5) out.push({ k, d, at }); }); });
    return out.sort((a, b) => a.at - b.at);
  }
  // ten sam lek o tej samej porze = jedna pozycja z listą osób
  function doseGrp(L, now) {
    const G = {}, d0 = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x.getTime(); };
    L.forEach(x => { const n = Math.round((d0(x.at) - d0(now)) / 864e5), dt = new Date(x.at), h = hm(dt), past = x.at <= now, w = String(x.d.med).split(' ')[0], key = (past ? 'now' : x.at) + '|' + w.toLowerCase();
      const g = G[key] || (G[key] = { past, w, meds: new Set(), who: [], t: past ? 'Do podania' : n === 0 ? 'dziś ' + h : n === 1 ? 'jutro ' + h : dt.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'long' }) + ', ' + h, za: n > 1 ? 'za ' + n + ' dni' : '' });
      g.meds.add(x.d.med); g.who.push(x.k.name); });
    return Object.values(G);
  }
  const DOSE_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9.2 9.2l5.6 5.6"/></svg>';
  window.doseDraw = () => doseDraw();
  const doseRang = {};
  function doseDraw() {
    const L = doseNext(), now = Date.now(), G = doseGrp(L, now), fr = $('#fr'); let box = $('#doseBar');
    if (frView !== 'home' || !G.length || !fr) { if (box) box.remove(); }
    else {
      if (!box || box.parentNode !== fr) { if (box) box.remove(); box = document.createElement('div'); box.id = 'doseBar'; fr.insertBefore(box, fr.firstChild); }
      const ft = $('#frTop'); box.style.marginRight = (ft ? ft.offsetWidth + 28 : 14) + 'px';
      const h = `<span class="dsi">${DOSE_IC}</span>` + G.slice(0, 3).map(g => `<div class="ds${g.past ? ' now' : ''}"><span class="dsm">${esc(g.meds.size > 1 ? g.w : [...g.meds][0])}</span><b class="dst">${g.t}</b>${g.za ? `<span class="dsz">${g.za}</span>` : ''}<span class="dsw">${esc(g.who.join(', '))}</span></div>`).join('') + (G.length > 3 ? `<span class="dsw">+${G.length - 3}</span>` : '');
      if (box._h !== h) { box._h = h; box.innerHTML = h; }
    }
    L.forEach(x => { const key = x.d.id + x.at; if (x.at <= now && now - x.at < 6e4 * 2 && !doseRang[key] && !isNight()) { doseRang[key] = 1; beep(); toast(`💊 ${x.k.name}: można podać ${x.d.med}`, 8000); if (ssOn) ssHide(); } });
  }
  // --- plan dziecka na dany dzień ---
  function dayLines(k, d) {
    const free = typeof freeDay === 'function' ? freeDay(dstr(d), k.id) : '';
    const out = [], l = free ? null : lessonsOf(k.id), wd = rDow(dstr(d)), r = l && wd <= 5 ? lesDay(l, wd) : null;
    if (free && wd <= 5) out.push('🏖 wolne: ' + free);
    if (typeof packsOn === 'function') packsOn(dstr(d)).filter(p => !p.kid || p.kid === k.id).forEach(p => out.push('🎒 spakuj: ' + p.what));
    if (r && r.rows.length) { out.push(`🏫 ${r.in}–${r.out}`); const pk = r.rows.filter(x => PACK_RE.test(x.sub)); if (pk.length) out.push('🎒 spakuj: ' + [...new Set(pk.map(x => /basen|pływ/i.test(x.sub) ? 'strój na basen' : 'strój na WF'))].join(', ')); }
    (typeof actsOn === 'function' ? actsOn(dstr(d)) : []).filter(a => a.child === k.id).forEach(a => out.push(`📌 ${a.time || ''} ${a.name}`));
    return out;
  }
  // --- tryb nocny ---
  let touched = Date.now(), eveT = null;
  window.frEve = force => {
    if ($('#eve')) return; const d = document.createElement('div'); d.id = 'eve'; if (force) d.dataset.f = '1'; document.body.appendChild(d); closeSheet(); eveFill(); if (N && N.bright) N.bright(.08); };
  function eveFill() {
    const e = $('#eve'); if (!e) return; const n = new Date(), d = new Date(n); if (n.getHours() >= 12) d.setDate(d.getDate() + 1);
    const lines = kids().filter(k => !isAdult(k)).map(k => { const L = dayLines(k, d); return L.length ? `<div class="l"><b>${esc(k.name)}</b> · ${L.map(esc).join(' · ')}</div>` : ''; }).join('');
    const ev2 = evDay(d).filter(x => x.cal !== '_act').slice(0, 4).map(x => `<div class="l">${x.all ? '•' : hm(new Date(x.s))} ${esc(x.t)}</div>`).join('');
    e.innerHTML = `<div class="c">${hm(n)}</div><h3>${n.getHours() >= 12 ? 'Jutro' : 'Dziś'}, ${d.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>${lines + ev2 || '<div class="l">Nic zaplanowanego</div>'}`;
  }
  // --- dzień dobry ---
  window.frMorn = force => {
    if ($('#morn')) return; const n = new Date(), c = wx && wx.current, w = c ? (WX[c.weather_code] || ['🌡️', '']) : null, dy = wx && wx.daily, doses = doseNext();
    const P = kids().filter(k => !isAdult(k)).map(k => { const L = dayLines(k, n); doses.filter(x => x.k.id === k.id).forEach(x => L.push(`💊 ${x.d.med} ${x.at <= Date.now() ? '– można podać' : hm(new Date(x.at))}`));
      return `<div class="p">${avatar(k, 110)}<b>${esc(k.name)}</b>${(L.length ? L : ['wolne 🙂']).map(x => `<div>${esc(x)}</div>`).join('')}</div>`; }).join('');
    const d = document.createElement('div'); d.id = 'morn'; if (force) d.dataset.f = '1';
    d.innerHTML = `<h1>☀️ Dzień dobry!</h1><div class="w">${n.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}${c ? ` · ${w[0]} ${Math.round(c.temperature_2m)}°${dy ? `, w dzień do ${Math.round(dy.temperature_2m_max[0])}°${dy.precipitation_probability_max[0] > 30 ? ' · weźcie coś od deszczu 💧' : ''}` : ''}` : ''}</div><div class="g">${P}</div><small>dotknij, żeby zamknąć</small>`;
    document.body.appendChild(d); closeSheet(); if (N && N.bright) N.bright(-1); };
  // --- tablica gwiazdek ---
  window.frStars = () => {
    let e = $('#stars'); if (e) e.remove(); e = document.createElement('div'); e.id = 'stars';
    const L = kids().filter(k => !isAdult(k)).map(k => ({ k, p: weekPts(k.id) })).sort((a, b) => b.p - a.p);
    e.innerHTML = `<h1>⭐ Gwiazdki – ostatnie 7 dni</h1>` + L.map((x, i) => `<div class="r">${avatar(x.k, 90)}<b>${i === 0 && x.p > 0 ? '👑 ' : ''}${esc(x.k.name)}</b><span class="s">${Array.from({ length: Math.min(30, Math.max(0, x.p)) }, (_, j) => `<i style="animation-delay:${(j * .05).toFixed(2)}s">⭐</i>`).join('')}</span><em>${x.p}</em></div>`).join('');
    document.body.appendChild(e); clearTimeout(eveT); eveT = setTimeout(() => e.remove(), 8000); };
  { const ch0 = cheer; cheer = function (who, pts) { ch0.apply(this, arguments); if (S.rStars && pts > 0) setTimeout(frStars, 2000); }; }
  // dotknięcie zamyka nakładki i nie klika niczego pod spodem
  let ovSwallow = 0;
  ['touchstart', 'touchend', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click'].forEach(t => window.addEventListener(t, ev => {
    touched = Date.now(); const o = $('#eve') || $('#morn') || $('#stars');
    if (!o && Date.now() >= ovSwallow) return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); last = Date.now();
    if (o && (t === 'pointerdown' || t === 'touchstart' || t === 'mousedown')) { o.remove(); ovSwallow = Date.now() + 700; if (o.id === 'eve' && N && N.bright) N.bright(-1); if (ssOn) ssHide(); }
  }, { capture: true, passive: false }));
  const inSpan = (from, to) => { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), f = mins(from), t = mins(to); return f < t ? m >= f && m < t : m >= f || m < t; };
  function plusTick() {
    const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), busy = $('#ring') || $('#lamp');
    const mf = mins(S.rMorn.from), inMorn = m >= mf && m < mf + 15;
    const mo = $('#morn'); if (mo && !mo.dataset.f && !inMorn) mo.remove();
    if (S.rMorn.on && inMorn && !busy && S.rMornDay !== today()) { S.rMornDay = today(); saveAll(); frMorn(); }
    const eve = $('#eve'), want = S.rNight.on && inSpan(S.rNight.from, S.rNight.to) && !isNight() && !busy;
    if (eve) { if (!eve.dataset.f && !want) { eve.remove(); if (N && N.bright) N.bright(isNight() ? .01 : -1); } else eveFill(); }
    else if (want && !$('#morn') && Date.now() - touched > 6e4) frEve();
    doseDraw();
  }
  setInterval(plusTick, 5000);
  { const f0 = window.frRender; window.frRender = function () { f0.apply(this, arguments); doseDraw(); }; }
  setTimeout(() => { frTopUpd(); doseDraw(); }, 800);
  setInterval(frTopUpd, 6e4);

  frApply();
  // błąd przy pierwszym rysowaniu nie może zatrzymać reszty pliku – spróbuj jeszcze raz, gdy wszystko się wczyta
  frView = 'home'; try { frRender(); } catch (e) { console.error(e); setTimeout(() => frRender(), 0); }
  setTimeout(() => { loadWx(); loadEv(); }, 1500);
  // po synchronizacji odśwież ekran ramki
  { const r0 = render; render = function () { if (frView) { if (!ssOn) frRender(); return; } r0(); }; }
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
// ---- plan lekcji: tabela (przedmiot z listy, godziny z dzwonków, przerwy, zajęcia po lekcjach) ----
const SUBJ = ['Matematyka', 'J. polski', 'J. angielski', 'Edukacja wczesnoszkolna', 'Przyroda', 'Historia', 'Plastyka', 'Muzyka', 'Technika', 'Informatyka', 'WF', 'Religia', 'Godz. wychowawcza', 'Biologia', 'Geografia', 'Fizyka', 'Chemia', 'J. niemiecki', 'Zajęcia rozwijające', 'Logopeda', 'Świetlica', 'Basen'];
const tAdd = (t, m) => { const [h, mi] = String(t || '08:00').split(':').map(Number), x = h * 60 + mi + m; return String(Math.floor(x / 60) % 24).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
// Dzwonki szkoły (raz na dziecko): { start, rows:[{len, br}] } → godziny lekcji 1..10
// Dzień: { first: 1, rows:[{ sub }], out: '' } – godziny biorą się z dzwonków
const BELL0 = () => ({ start: '08:00', rows: [45, 45, 45, 45, 45, 45, 45, 45, 45, 45].map((len, i) => ({ len, br: [10, 10, 15, 10, 20, 10, 10, 5, 5, 5][i] })) });
function bellTimes(B) { B = B || BELL0(); let t = B.start || '08:00'; return B.rows.map(r => { const s = t, e = tAdd(s, +r.len || 45); t = tAdd(e, +r.br || 0); return [s, e]; }); }
function lesMig(l) { // stare formaty → dzwonki + dni
  if (l.bells) { const dd = Object.assign({}, l.days); [1, 2, 3, 4, 5].forEach(d => { if (!dd[d] || !dd[d].rows) dd[d] = { first: 1, rows: [], out: '' }; }); return { bells: l.bells, days: dd }; }
  const B = BELL0(), days = {};
  const d1 = Object.values(l.days || {}).find(D => D && D.rows && D.rows.length && D.rows[0].len);
  if (d1) { B.start = d1.in || B.start; d1.rows.forEach((r, i) => { if (B.rows[i]) B.rows[i] = { len: +r.len || 45, br: +r.br || 0 }; }); }
  else if (l.cfg) { B.start = l.cfg.start || B.start; B.rows.forEach((r, i) => { r.len = +l.cfg.len || 45; if (l.cfg.br && l.cfg.br[i] != null) r.br = +l.cfg.br[i]; }); }
  [1, 2, 3, 4, 5].forEach(d => { const D = (l.days || {})[d];
    if (D && D.rows) days[d] = { first: +D.first || 1, rows: D.rows.map(r => ({ sub: r.sub })), out: D.out || '' };
    else if (D && D.sub) days[d] = { first: (+D.off || 0) + 1, rows: D.sub.filter(Boolean).map(x => ({ sub: x })), out: D.out || '' };
    else { const L = (l['d' + d] || '').split('\n').map(x => x.trim()).filter(Boolean); days[d] = { first: 1, rows: L.map(x => ({ sub: x.replace(/^\d{1,2}[:.]\d{2}\s*/, '') })), out: '' }; } });
  return { bells: B, days };
}
function lesDay(l, d) {
  const M = lesMig(l), D = M.days[d]; if (!D || !D.rows.length) return null; const T = bellTimes(M.bells), f = +D.first || 1;
  const rows = D.rows.map((r, i) => ({ n: f + i, s: (T[f - 1 + i] || T[T.length - 1])[0], e: (T[f - 1 + i] || T[T.length - 1])[1], sub: r.sub })).filter(r => r.sub);
  return { rows, in: rows.length ? rows[0].s : '', out: D.out || (rows.length ? rows[rows.length - 1].e : '') };
}
function lesText(l, d) { const r = lesDay(l, d); return r ? r.rows.map(x => x.s.replace(/^0/, '') + ' ' + x.sub).join('\n') : ''; }
// wybór godziny dwiema listami (bez systemowego zegara – na ramce się ucinał)
const tSel = (v, on, id) => { const [h, m] = String(v || '').split(':'); const mm = Math.round((+m || 0) / 5) * 5 % 60;
  return `<span style="display:inline-flex;align-items:center;white-space:nowrap"${id ? ` id="${id}"` : ''} data-v="${esc(v || '')}"><select onchange="const p=this.parentNode,m=p.children[2].value;if(this.value){p.dataset.v=this.value+':'+m;${on}}" style="width:auto;padding-right:22px">${v ? '' : '<option value="">--</option>'}${Array.from({ length: 17 }, (_, i) => String(i + 6).padStart(2, '0')).map(x => `<option${x === h ? ' selected' : ''}>${x}</option>`).join('')}</select><b style="margin:0 3px">:</b><select onchange="const p=this.parentNode,hh=p.children[0].value;if(hh){p.dataset.v=hh+':'+this.value;${on}}" style="width:auto;padding-right:22px">${Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0')).map(x => `<option${+x === mm ? ' selected' : ''}>${x}</option>`).join('')}</select></span>`; };
const nSel = (v, list, on) => `<select onchange="${on}" style="width:auto;padding-right:22px">${list.map(x => `<option value="${x}"${+x === +v ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
let LE = null;
function lessonsDlg(id, day) {
  const l0 = lessonsOf(id) || { who: id };
  if (!LE || LE.id !== id) { const dw = (new Date().getDay() + 6) % 7 + 1, M = lesMig(l0); LE = { id, d: dw <= 5 ? dw : 1, bells: JSON.parse(JSON.stringify(M.bells)), days: JSON.parse(JSON.stringify(M.days)), bOpen: !l0.bells }; LE.last = l0.bells ? JSON.stringify([LE.bells, LE.days]) : ''; }
  else leAuto();
  if (day) LE.d = day;
  const all = [...new Set(SUBJ.concat(...Object.values(LE.days).map(x => x.rows.map(r => r.sub))).filter(Boolean))];
  const T = bellTimes(LE.bells), D = LE.days[LE.d], F = +D.first || 1, td = 'style="padding:5px 4px;vertical-align:middle"';
  const last = D.rows.length ? (T[F - 2 + D.rows.length] || T[T.length - 1])[1] : '';
  const acts = live('acts').filter(a => a.child === id && (a.days || []).includes(LE.d - 1)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const sel = (i, v) => `<select onchange="leSub(${i},this.value,this)" style="width:100%">${v ? '' : '<option value="">＋ dodaj lekcję…</option>'}${all.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}<option value="__">✏️ inny…</option></select>`;
  const others = live('lessons').filter(x => x.who !== id && x.bells);
  const bells = `<details${LE.bOpen ? ' open' : ''} ontoggle="LE.bOpen=this.open?1:0" style="margin:8px 0;background:var(--chip);border-radius:12px;padding:8px 10px"><summary><b>🔔 Dzwonki szkoły</b> <span class="mut">– wpisz raz: ${T[0][0]}–${T[0][1]}, ${T[1][0]}–${T[1][1]}…</span></summary>
    <div class="row" style="gap:8px;align-items:center;margin:8px 0">1. lekcja o ${tSel(LE.bells.start, `LE.bells.start=p.dataset.v;lessonsDlg('${id}')`)}</div>
    <table style="width:100%;border-collapse:collapse"><tr class="mut" style="font-size:12px"><td>Nr</td><td>Godziny</td><td>Lekcja (min)</td><td>Przerwa (min)</td></tr>
    ${LE.bells.rows.map((r, i) => `<tr style="border-top:1px solid var(--ln)"><td ${td}><b>${i + 1}.</b></td><td ${td} style="white-space:nowrap;padding:5px 4px">${T[i][0].replace(/^0/, '')}–${T[i][1].replace(/^0/, '')}</td><td ${td}>${nSel(r.len, [30, 35, 40, 45, 50, 55, 60, 90], `LE.bells.rows[${i}].len=+this.value;lessonsDlg('${id}')`)}</td><td ${td}>${i < 9 ? nSel(r.br, [0, 5, 10, 15, 20, 25, 30, 40, 45, 60], `LE.bells.rows[${i}].br=+this.value;lessonsDlg('${id}')`) : ''}</td></tr>`).join('')}</table>
    ${others.length ? `<div class="btns" style="margin-top:6px">${others.map(o => `<button class="b sm" onclick="LE.bells=JSON.parse(JSON.stringify(lessonsOf('${o.who}').bells));lessonsDlg('${id}');toast('Skopiowano dzwonki')">📋 jak u ${esc(kidName(o.who))}</button>`).join('')}</div>` : ''}</details>`;
  const keep = LE.open && $('#ov.on') ? $('#sheet').scrollTop : 0; LE.open = 1;
  sheet(`<h2>📚 Plan lekcji – ${esc(kidName(id))}</h2>${bells}${typeof commuteBox === 'function' ? commuteBox(id) : ''}
  <div class="chips">${[1, 2, 3, 4, 5].map(d => `<button class="chip${d === LE.d ? ' on' : ''}" onclick="lessonsDlg('${id}',${d})">${['Pon', 'Wt', 'Śr', 'Czw', 'Pt'][d - 1]}${LE.days[d].rows.length ? ' · ' + LE.days[d].rows.length : ''}</button>`).join('')}</div>
  <table style="width:100%;border-collapse:collapse;margin-top:8px">
  <tr style="background:var(--chip)"><td ${td} colspan="2"><b>🚪 Zaczyna od</b></td><td ${td}><select onchange="LE.days[LE.d].first=+this.value;lessonsDlg('${id}')" style="width:100%">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${n === F ? ' selected' : ''}>${n}. lekcja · ${T[n - 1][0].replace(/^0/, '')}–${T[n - 1][1].replace(/^0/, '')}</option>`).join('')}</select></td><td></td></tr>
  ${D.rows.map((r, i) => { const t = T[F - 1 + i] || ['?', '?']; return `<tr style="border-top:1px solid var(--ln)"><td ${td}><b>${F + i}.</b></td><td ${td} style="white-space:nowrap;padding:5px 4px;font-size:13px">${t[0]}<br><span class="mut">${t[1]}</span></td><td ${td} style="width:100%;padding:5px 4px">${sel(i, r.sub)}</td><td ${td}><button class="b sm" onclick="leDel(${i})">✕</button></td></tr>`; }).join('')}
  ${F - 1 + D.rows.length < 10 ? `<tr style="border-top:1px solid var(--ln)"><td ${td}><b class="mut">${F + D.rows.length}.</b></td><td ${td} class="mut" style="font-size:13px;padding:5px 4px">${(T[F - 1 + D.rows.length] || [''])[0]}</td><td ${td} colspan="2" style="padding:5px 4px">${sel(D.rows.length, '')}</td></tr>` : ''}
  <tr style="background:var(--chip)"><td ${td} colspan="2"><b>🏠 Wyjście</b></td><td ${td} colspan="2">${tSel(D.out || last, `LE.days[LE.d].out=p.dataset.v===('${last}')?'':p.dataset.v`)} ${D.out ? `<button class="b sm" onclick="LE.days[LE.d].out='';lessonsDlg('${id}')">↺ ${last}</button>` : '<span class="mut">koniec lekcji</span>'}</td></tr></table>
  <h3 style="margin-top:16px">🎯 Po lekcjach</h3>
  <table style="width:100%;border-collapse:collapse">${acts.map(a => `<tr style="border-top:1px solid var(--ln)"><td ${td}><b>${esc(a.time || '')}</b></td><td ${td} style="width:100%;padding:5px 4px">${esc(a.name)}${a.place ? ` <span class="mut">· ${esc(a.place)}</span>` : ''}</td><td ${td}><button class="b sm" onclick="leActDel('${a.id}')">✕</button></td></tr>`).join('')}
</table>
  <div style="background:var(--chip);border-radius:12px;padding:10px;margin-top:6px"><div class="mut" style="font-size:12px;margin-bottom:4px">Dodaj zajęcia w ${['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek'][LE.d - 1]}:</div>
    <input id="leAn" placeholder="co? np. Hokej, Śpiew, Basen" list="leAL" style="width:100%;box-sizing:border-box"><datalist id="leAL">${['Basen', 'Piłka nożna', 'Hokej', 'Śpiew', 'Taniec', 'Angielski', 'Pianino', 'Gitara', 'Karate', 'Szachy', 'Robotyka', 'Plastyka', 'Logopeda', 'Korepetycje', 'Harcerstwo', 'Katecheza'].map(x => `<option>${x}</option>`).join('')}</datalist>
    <div style="display:flex;align-items:center;flex-wrap:wrap;margin-top:6px">o ${tSel(tAdd(D.out || last || '13:00', 60), '', 'leAt')}<input id="leAp" placeholder="gdzie? (nieobowiązkowe)" style="flex:1;min-width:120px;margin-left:8px"></div>
    <button class="b pri" style="width:100%;margin-top:8px" onclick="leActAdd()">＋ Dodaj zajęcia</button></div>
  <div class="row2" style="margin-top:12px"><button class="b" onclick="leCopy()">📋 Kopiuj na inny dzień</button><button class="b pri" onclick="leSave()">Zapisz</button></div>`);
  if (keep) $('#sheet').scrollTop = keep;
}
window.leSub = (i, v, el) => { const D = LE.days[LE.d]; if (v === '__') { const inp = document.createElement('input'); inp.placeholder = 'wpisz przedmiot'; inp.style.width = '100%'; inp.onchange = () => leSub(i, inp.value.trim()); el.replaceWith(inp); inp.focus(); return; } if (!v) return;
  if (D.rows[i]) D.rows[i].sub = v; else D.rows.push({ sub: v }); lessonsDlg(LE.id); };
window.leDel = i => { LE.days[LE.d].rows.splice(i, 1); lessonsDlg(LE.id); };
window.leCopy = () => { const id = LE.id, src = LE.d; sheet(`<h2>Kopiuj ${['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek'][src - 1]} na:</h2><div class="chips">${[1, 2, 3, 4, 5].filter(d => d !== src).map(d => `<button class="chip" onclick="LE.days[${d}]=JSON.parse(JSON.stringify(LE.days[${src}]));LE.d=${d};lessonsDlg('${id}');toast('Skopiowano – zmień przedmioty')">${['Pon', 'Wt', 'Śr', 'Czw', 'Pt'][d - 1]}</button>`).join('')}</div><div class="row2"><button class="b" onclick="lessonsDlg('${id}')">Wróć</button></div>`); };
window.leActAdd = () => { const n = $('#leAn').value.trim(); if (!n) return toast('Wpisz, jakie zajęcia'); put('acts', { name: n, child: LE.id, days: [LE.d - 1], time: $('#leAt').dataset.v, place: $('#leAp').value.trim(), pack: '', who: '' }); packSync(LE.id); lessonsDlg(LE.id); };
window.leActDel = aid => { const a = byId('acts', aid); if (!a) return; a.days = (a.days || []).filter(x => x !== LE.d - 1); if (a.days.length) put('acts', a); else del('acts', aid); packSync(LE.id); lessonsDlg(LE.id); };
function leAuto() { if (!LE) return; const js = JSON.stringify([LE.bells, LE.days]); if (js === LE.last) return; LE.last = js;
  const l = lessonsOf(LE.id) || { who: LE.id }; l.bells = JSON.parse(JSON.stringify(LE.bells)); l.days = JSON.parse(JSON.stringify(LE.days)); delete l.cfg; [1, 2, 3, 4, 5].forEach(d => l['d' + d] = lesText(l, d)); put('lessons', l); packSync(LE.id); }
window.leSave = () => { const pn = $('#leAn'); if (pn && pn.value.trim()) leActAdd(); leAuto(); LE.open = 0; LE = null; closeSheet(); refreshAll(); toast('Zapisano ✓'); };
// ---- przypomnienia „spakuj” dzień wcześniej o 22:00 (WF, basen…) – cotygodniowe w Kalendarzu Google ----
const packT = {};
function packSync(id) { if (!id) return; clearTimeout(packT[id]); packT[id] = setTimeout(() => packDo(id), 2000); }
async function packDo(id) {
  if (!S.url || !S.key) return; const k = byId('children', id); if (!k) return;
  const l = lessonsOf(id) || null, M = l ? lesMig(l) : { days: {} }, want = {};
  for (let dw = 0; dw < 7; dw++) { const it = [];
    if (dw < 5) ((M.days[dw + 1] || {}).rows || []).forEach(r => { if (PACK_RE.test(r.sub)) it.push(r.sub); });
    live('acts').filter(a => a.child === id && (a.days || []).includes(dw) && PACK_RE.test(a.name)).forEach(a => it.push(a.name));
    if (it.length) want[(dw + 6) % 7] = `🎒 ${k.name}: spakuj na jutro (${PACK_DN[dw]}) – ${[...new Set(it)].join(' + ')}`; }
  // w dni wolne od szkoły nie przypominamy o rzeczach na lekcje (sprawdzamy najbliższy termin każdej serii)
  if (typeof freeDay === 'function') for (let pd = 0; pd < 7; pd++) {
    if (!want[pd]) continue;
    const s0 = new Date(); s0.setHours(22, 0, 0, 0); while (s0.getDay() !== (pd + 1) % 7 || s0 < new Date()) s0.setDate(s0.getDate() + 1);
    s0.setDate(s0.getDate() + 1); if (freeDay(dstr(s0), id)) delete want[pd];
  }
  const rec = l || { who: id }, have = Object.assign({}, rec.pack || {}); let ch = 0;
  for (let pd = 0; pd < 7; pd++) { const h = have[pd], w = want[pd]; if ((h && h.t) === w) continue;
    const r = await post(S.url, { key: S.key, action: 'packser', del: h ? h.id : '', t: w || '', dow: pd, time: '22:00', cal: k.fcal || '', desc: 'AS Rodzina – przypomnienie o pakowaniu' });
    if (!r || !r.ok) { if (r && /Nieznana|akcj/i.test(r.err || '')) toast('Przypomnienia o pakowaniu: wgraj nowy skrypt arkusza'); return; }
    if (w) have[pd] = { id: r.id, t: w }; else delete have[pd]; ch = 1; }
  if (ch) { const cur = lessonsOf(id) || rec; cur.pack = have; put('lessons', cur); toast('📅 Przypomnienia o pakowaniu zaktualizowane w kalendarzu'); }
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
  if (big) h += `<div class="pzd"><button onclick="editSym(null,'${id}')">🤒 Coś mnie boli</button><button onclick="tempDlg('${id}')">🌡️ Temperatura</button><button onclick="doseDlg({child:'${id}'})">💊 Podany lek</button></div>`;
  h += box('✅ Moje zadania na dziś', ch.map(c => { const ok = doneOf(c.id, td).some(x => x.who === id || c.who === id);
    return `<button class="chore${ok ? ' ok' : ''}" onclick="tickChore('${c.id}','${td}')"><i>${c.ico || '⭐'}</i><span>${esc(c.name)}</span><b>${ok ? '✓' : '+' + (c.pts || 0)}</b></button>`; }).join('') || '<p class="mut">Brak zadań na dziś 🎉</p>', `<button class="b sm" onclick="choreDlg()">＋</button>`)
    + (acts.length ? `<div style="margin-top:8px">${acts.map(a => `<div class="mut">🕒 ${esc(a.time || '')} ${esc(a.name)}${a.place ? ' · ' + esc(a.place) : ''}</div>`).join('')}</div>` : '');
  let lt = '';
  if (L) { lt = '<div class="lgrid">' + [1, 2, 3, 4, 5].map(d => { const r = lesDay(L, d), A = (typeof actsOn === 'function' ? live('acts') : []).filter(a => a.child === id && (a.days || []).includes(d - 1)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      const body = r ? r.rows.map(x => `<div><span class="mut">${x.s.replace(/^0/, '')}</span> ${esc(x.sub)}</div>`).join('') + (r.out ? `<div class="mut">🏠 ${r.out.replace(/^0/, '')}</div>` : '') : (L['d' + d] || '').split('\n').filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('');
      const bp = r && typeof busPlan === 'function' ? busPlan(L, d, r) : {};
      return `<div class="${d === dw ? 'td' : ''}"><b>${RDOW[d - 1]}</b>${bp.to ? `<div style="color:#60a5fa">🚌 ${esc(bp.to.b.line || '')} ${bp.to.t}</div>` : ''}${body || '<div class="mut">—</div>'}${bp.back ? `<div style="color:#60a5fa">🚌 ${esc(bp.back.b.line || '')} ${bp.back.t}</div>` : ''}${A.map(a => `<div style="color:#ffd77a">🎯 ${esc(a.time || '')} ${esc(a.name)}</div>`).join('')}</div>`; }).join('') + '</div>';
    const r = dw <= 5 && lesDay(L, dw), A = dw <= 5 ? live('acts').filter(a => a.child === id && (a.days || []).includes(dw - 1)).sort((a, b) => (a.time || '').localeCompare(b.time || '')) : [];
    if (r && r.rows.length) lt = `<div style="margin-bottom:8px;font-size:${big ? 20 : 15}px">Dziś: <b>${r.rows[0].s.replace(/^0/, '')}–${r.out.replace(/^0/, '')}</b>${A.length ? ', potem <b>' + A.map(a => esc(a.name) + (a.time ? ' o ' + esc(a.time) : '')).join(', ') + '</b>' : ''}${typeof busPlan === 'function' ? busLine(busPlan(L, dw, r), big) : ''}</div>` + lt; }
  h += box('📚 Plan lekcji', lt || '<p class="mut">Dodaj plan lekcji ✎</p>', `<button class="b sm" onclick="LE=null;lessonsDlg('${id}')">✎</button>`);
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
.lgrid{display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch;font-size:13px;padding-bottom:4px;max-width:100%}.lgrid>div{flex:0 0 140px;margin-right:6px;word-break:break-word}html.ramka .lgrid>div{flex-basis:200px}.pbox{min-width:0;overflow:hidden}#sheet{overflow-x:hidden}body{overflow-x:hidden}.lgrid>div{background:var(--chip);border-radius:10px;padding:6px}.lgrid .td{outline:2px solid var(--pri)}.lgrid b{display:block;margin-bottom:3px}
.wish{display:flex;align-items:center;padding:6px 0;border-bottom:1px solid var(--ln)}.wish button{border:0;background:none;font-size:24px;margin-right:8px;color:var(--warn)}.wish span{flex:1}.wish small{display:block;color:var(--mut)}.wish.ok span{opacity:.6}
</style>`);

// ---------- PIN (blokada ramki i PIN-y osób) ----------
function pinHash(p) { let h = 5381; const s = 'asr:' + p; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); }
document.head.insertAdjacentHTML('beforeend', '<style>.pzd{display:flex;margin:10px 0}.pzd button{flex:1;margin:0 6px;border:0;border-radius:20px;background:#33343b;color:#f2f2f4;font:inherit;font-size:24px;font-weight:700;padding:22px 8px}</style>');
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

// ---------- wspólne: odliczania, śmieci, bohater tygodnia ----------
function easter(Y) { const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(Y, mo - 1, da); }
function cntList() {   // własne odliczania + urodziny + Wigilia
  const td = toDate(today()), out = [], add = (e, n, d) => { const dd = Math.round((d - td) / 864e5); if (dd >= 0 && dd <= 400) out.push({ e, n, d: dd }); };
  live('cnt').forEach(c => { if (c.date) add(c.e || '⏳', c.name, toDate(c.date)); });
  kids().forEach(k => { if (!k.birth) return; const b = toDate(k.birth); let d = new Date(td.getFullYear(), b.getMonth(), b.getDate()); if (d < td) d.setFullYear(d.getFullYear() + 1); add('🎂', k.name, d); });
  if (window.nextNday) kids().forEach(k => { const b = nextNday(k.nday); if (b && b.days <= 30) add('💐', 'Imieniny: ' + k.name, b.date); });
  // Wigilia – od 1. niedzieli Adwentu; Pascha – od Środy Popielcowej
  const y = td.getFullYear(), w = new Date(y, 11, 24), adw = new Date(y, 11, 24 - w.getDay() - 21);
  if (td >= adw && td <= w) add('🎄', 'Wigilia', w);
  [y, y + 1].forEach(yy => { const e = easter(yy), pop = new Date(e); pop.setDate(pop.getDate() - 46); if (td >= pop && td <= e) add('✝️', 'Pascha', e); });
  return out.sort((a, b) => a.d - b.d);
}
function trashDates(t) {
  const out = String(t.dates || '').split(/[\s,;]+/).map(x => { let m = x.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return x; m = x.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?$/);
    if (!m) return null; let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000; return y + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'); }).filter(Boolean);
  if (t.every && t.from) { const d = toDate(t.from), end = new Date(); end.setDate(end.getDate() + 60); for (; d <= end; d.setDate(d.getDate() + 7 * +t.every)) out.push(dstr(d)); }
  return out;
}
function trashOn(day) { return live('trash').filter(t => trashDates(t).includes(day)); }
function weekStart(d) { const x = toDate(d || today()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dstr(x); }
function heroOfWeek(ws) { const we = toDate(ws); we.setDate(we.getDate() + 6); const e = dstr(we); let best = null;
  kids().filter(k => !isAdult(k)).forEach(k => { const p = live('done').filter(x => x.who === k.id && x.date >= ws && x.date <= e).reduce((a, x) => a + (+x.pts || 0), 0); if (p > 0 && (!best || p > best.p)) best = { k, p }; });
  return best; }

// ---------- hasła do gry „Balonowe hasło” (dodawane w telefonie) ----------
PAGES.words = { title: () => '🎈 Hasła do gry', r: () => {
  const L = live('words');
  return `<div class="card"><p class="mut">Dodaj słowa, które dzieci będą zgadywać na ramce. Gdy lista jest pusta, ramka używa wbudowanych haseł dla dzieci.</p>
    <label>Hasło<input id="wW" placeholder="np. WIEWIÓRKA" autocapitalize="characters"></label><label>Podpowiedź / kategoria<input id="wC" placeholder="np. zwierzę"></label><label>Obrazek-podpowiedź (emoji, opcjonalnie)<input id="wE" placeholder="🐿️"></label>
    <div class="btns"><button class="b pri" onclick="const w=$('#wW').value.trim().toUpperCase();if(!w)return toast('Wpisz hasło');put('words',{w,cat:$('#wC').value.trim(),e:$('#wE').value.trim()});render()">＋ Dodaj</button></div></div>
    <div class="card">${L.map(x => `<div class="prow"><b>${x.e || ''} ${esc(x.w)}</b><span class="mut">${esc(x.cat || '')}</span><button class="b sm" onclick="del('words','${x.id}');render()">✕</button></div>`).join('') || '<p class="mut">Brak własnych haseł.</p>'}</div>`; } };

// ---------- AS Rodzina (telefon): sterowanie ramką ----------
function frPing() { const p = byId('frame', 'ping'); return p ? { seen: p.seen, ver: p.ver } : {}; }
function frRec() { return byId('frame', 'frame') || { id: 'frame', rDrive: 'https://drive.google.com/drive/folders/1C1fXvBjt7fvFrzc3Wj2LGArtEsvJEZti', rIdle: 5, rSlide: 12, rOff: { on: true, from: '22:30', to: '06:30' }, rCals: [], rCity: { n: 'Giżycko', lat: 54.0383, lon: 21.7666 }, theme: 'auto', rClock: 1 }; }
function frSet(k, v) { const r = frRec(); r[k] = v; put('frame', r); }
function frOff(k, v) { const r = frRec(); r.rOff = Object.assign({ on: true, from: '22:30', to: '06:30' }, r.rOff, { [k]: v }); put('frame', r); }
function noteSend() { const t = $('#ntT').value.trim(); if (!t) return toast('Wpisz treść'); const c = ($('.nc.on') || {}).dataset ? $('.nc.on').dataset.c : '#fde68a';
  put('notes', { t, c, by: S.me || '', at: Date.now(), x: Math.random(), y: Math.random(), r: Math.random() * 10 - 5 }); toast('📝 Przyklejone – pojawi się na ramce'); render(); }
async function tuyaSave() { const id = $('#tyI').value.trim(), secret = $('#tyS').value.trim(); if (!id || !secret) return toast('Wpisz oba klucze');
  toast('Sprawdzam…'); const x = await post(S.url, { key: S.key, action: 'tuyaset', id, secret, region: $('#tyR').value });
  toast(x && x.ok ? '✓ Smart Life połączony – ramka pokaże urządzenia w kafelku DOM' : 'Błąd: ' + ((x && x.err) || 'brak odpowiedzi'), 6000); }
function frLock(k, v) { const r = frRec(); r.rLock = Object.assign({ items: { opts: 1, rodzina: 1 } }, r.rLock, { [k]: v }); put('frame', r); render(); }
// gry na ramce: [id, ikona, nazwa, kolor, uruchomienie]
var GAMES = [['dots', '🎲', 'Kropki', '#ef4444', 'gxDots()'], ['sud', '🔢', 'Sudoku', '#2563eb', 'gxSud()'], ['ws', '🔤', 'Wykreślanka', '#0d9488', 'gxWs()'], ['mm', '🕵️', 'Mastermind', '#7c3aed', 'gxMm()'], ['pat', '🧩', 'Wzory', '#d97706', 'gxPat()'],
  ['nk', '📚', 'Nauka', '#16a34a', 'nkMenu()'], ['paint', '🎨', 'Malowanie', '#ec4899', 'nkPaint()'], ['mem', '🧠', 'Memory', '#8b5cf6', 'memStart()'], ['wheel', '🎡', 'Koło', '#db2777', 'whStart()'],
  ['ttt', '⭕', 'Kółko i krzyżyk', '#0ea5e9', "pick2('ttt')"], ['chk', '⚫', 'Warcaby', '#65a30d', "pick2('chk')"], ['dot', '⬚', 'Kropki i kreski', '#f59e0b', "pick2('dot')"], ['word', '🎈', 'Balonowe hasło', '#ef4444', 'wordNew()']];
// brak własnego ustawienia gry = dziedziczy po „Gry”
function gameSet(I, id) { return !!(I['g_' + id] != null ? I['g_' + id] : I.games); }
let lkOpen = false;
function lockGame(id, v) {   // id = null → wszystkie gry naraz
  const r = frRec(); r.rLock = Object.assign({ items: { opts: 1, rodzina: 1 } }, r.rLock); const I = Object.assign({}, r.rLock.items);
  GAMES.forEach(g => I['g_' + g[0]] = (id === null || id === g[0] ? v : gameSet(I, g[0])) ? 1 : 0);
  I.games = GAMES.every(g => I['g_' + g[0]]) ? 1 : 0; r.rLock.items = I; put('frame', r); render();
}
function lockTree(L) {
  const I = L.items || { opts: 1, rodzina: 1 }, n = GAMES.filter(g => gameSet(I, g[0])).length;
  setTimeout(() => { const e = $('#lkAll'); if (e) e.indeterminate = n > 0 && n < GAMES.length; }, 0);
  return `<div style="display:flex;align-items:center"><label style="flex:1;margin:6px 0"><input type="checkbox" id="lkAll" ${n === GAMES.length ? 'checked' : ''} onchange="lockGame(null,this.checked)"> 🎮 Gry${n && n < GAMES.length ? ` <span class="mut">(zablokowane ${n} z ${GAMES.length})</span>` : ''}</label>
    <button class="b sm" style="flex:0 0 auto;width:auto" onclick="lkOpen=!lkOpen;render()">${lkOpen ? '▾ Zwiń' : '▸ Wybierz gry'}</button></div>`
    + (lkOpen ? `<div style="margin:0 0 8px 12px;border-left:2px solid var(--ln);padding-left:10px">${GAMES.map(([id, e, t]) => `<label style="display:block;margin:8px 0"><input type="checkbox" ${gameSet(I, id) ? 'checked' : ''} onchange="lockGame('${id}',this.checked)"> ${e} ${t}</label>`).join('')}</div>` : '');
}
function frLockItem(k, v) { const r = frRec(); r.rLock = Object.assign({ items: { opts: 1, rodzina: 1 } }, r.rLock); r.rLock.items = Object.assign({}, r.rLock.items, { [k]: v ? 1 : 0 }); put('frame', r); }
function frCmd(t, label) { const r = frRec(); r.cmd = { t, ts: Date.now() }; put('frame', r); sync(false); toast('Wysłano do ramki: ' + label + ' (do ~20 s)'); }
async function frCalsPhone() {
  if (!S.url) return toast('Najpierw połącz z arkuszem');
  toast('Pobieram kalendarze…'); const x = await post(S.url, { key: S.key, action: 'cals' });
  if (!x || !x.ok) return toast('Kalendarze: ' + ((x && (x.err || x.error)) || 'brak odpowiedzi') + (x && /permission|uprawnie|authoriz/i.test(x.err || x.error || '') ? ' – uruchom funkcję w edytorze skryptu i zatwierdź zgody' : ''), 6000);
  const r = frRec(); r.rCals = x.cals.map(c => ({ id: c.id, name: c.name, color: c.color, on: ((r.rCals || []).find(y => y.id === c.id) || { on: c.own }).on })); put('frame', r); render();
}
function frCalTog(i, on) { const r = frRec(); r.rCals[i].on = on; put('frame', r); }
function wifiPick() {
  if (!N || !N.wifiList) return '';
  if (!N.wifiPermOk()) return `<div class="btns"><button class="b" onclick="N.wifiPerm()">📡 Pokaż sieci w pobliżu</button></div><div class="mut" style="font-size:12px">Android wymaga zgody na lokalizację, żeby pokazać nazwy sieci.</div>`;
  let L = []; try { L = JSON.parse(N.wifiList() || '[]'); } catch (e) { }
  if (!L.length) return `<div class="mut" style="font-size:13px">Nie widzę sieci – włącz Wi-Fi i lokalizację w telefonie. <button class="b sm" onclick="render()">↻</button></div>`;
  return `<div class="mut" style="font-size:13px;margin-bottom:4px">Wybierz sieć (hasło wpisz ręcznie – Android go nie udostępnia):</div><div class="btns">${L.slice(0, 8).map(w => `<button class="b sm${w.cur ? ' pri' : ''}" onclick="$('#wfS').value=this.dataset.s;frSet('rWifi',Object.assign({},frRec().rWifi,{s:this.dataset.s}));toast('Wybrano: '+this.dataset.s)" data-s="${esc(w.s)}">${w.cur ? '✓ ' : '📶 '}${esc(w.s)}</button>`).join('')}<button class="b sm" onclick="render()">↻</button></div>`;
}
// odliczanie do godziny: wspólne dla telefonu i ramki (wpisy w kolekcji frame z polem cd)
function pickLab(k) { const x = window.pickDay && pickDay(today()).find(x => x.k.id === k.id && !x.p.ok); return x ? '🚗 ' + esc((x.p.time || '').replace(/^0/, '') + ' ' + x.p.who) : ''; }   // na ramce odbiór zamiast gwiazdek, dopóki dziecko nieodebrane
function cdAll() { return live('frame').filter(x => x.cd).sort((a, b) => a.at - b.at); }
function cdPut(at, label) { put('frame', { id: 'cd_' + uid(), cd: 1, at, label: label || '' }); }
function cdRm(id) { const c = byId('frame', id); if (c) { c.del = 1; put('frame', c); } }
window.cdPhone = () => form('Odliczanie na ramce', [{ k: 't', l: 'Do której godziny', t: 'time', req: 1 }, { k: 'd', l: 'Dzień (puste = najbliższa taka godzina)', t: 'date' }, { k: 'l', l: 'Opis', ph: 'np. Wyjazd, Kolacja' }], {}, v => {
  let at = new Date((v.d || today()) + 'T' + v.t + ':00').getTime(); if (!v.d && at <= Date.now()) { const x = new Date(at); at = x.setDate(x.getDate() + 1); }
  if (!(at > Date.now())) { toast('Ten termin już minął'); return; }
  cdPut(at, v.l); toast('Wysłane na ramkę – pojawi się do pół minuty');
});
window.cdMin = m => { const e = $('#cdPl'); cdPut(Date.now() + m * 6e4, e ? e.value.trim() : ''); render(); toast('Odliczanie ' + m + ' min wysłane na ramkę'); };
window.cdPhoneRm = id => { cdRm(id); render(); };
const cdCard = () => { const L = cdAll().filter(c => c.at > Date.now()); return `<div class="card"><h2>⏱️ Odliczanie do godziny</h2><p class="mut">Pokaże się na ramce obok zegara, a na koniec ramka zadzwoni.</p>
  <button class="b pri" style="width:100%" onclick="cdPhone()">＋ Ustaw godzinę</button><label>Albo od teraz (opis nieobowiązkowy)<input id="cdPl" placeholder="np. Pizza"></label><div class="btns">${[5, 10, 15, 30, 60].map(m => `<button class="b" onclick="cdMin(${m})">${m} min</button>`).join('')}</div>
  <div class="list">${L.map(c => `<div class="it"><div class="grow"><b>${esc(c.label || 'Odliczanie')}</b><div class="mut">do ${new Date(c.at).toLocaleString('pl-PL', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</div></div><button class="b" aria-label="Usuń" onclick="cdPhoneRm('${c.id}')">✕</button></div>`).join('')}</div></div>`; };
PAGES.ramka = {
  title: () => 'Ramka w domu',
  r: () => {
    const r = Object.assign({}, frRec(), frPing()), o = r.rOff || {}, on = r.seen && Date.now() - r.seen < 20 * 6e4;
    let h = `<div class="card"><h2>🖼️ Ramka ${on ? '<span style="color:var(--ok)">● online</span>' : '<span class="mut">● brak kontaktu' + (r.seen ? ' od ' + new Date(r.seen).toLocaleString('pl-PL') : '') + '</span>'}</h2>${r.ver ? `<div class="mut">Wersja na ramce: ${esc(r.ver)}</div>` : ''}
      <div class="btns"><button class="b pri" onclick="frCmd('ss','pokaz zdjęć')">🖼️ Pokaz zdjęć teraz</button><button class="b" onclick="frCmd('off','wygaszenie')">🌙 Wygaś ekran</button><button class="b" onclick="frCmd('home','ekran główny')">⌂ Ekran główny</button><button class="b" onclick="frCmd('reload','odśwież')">↻ Odśwież ramkę</button></div></div>`;
    h += cdCard();
    h += `<div class="card"><h2>👨‍👩‍👧‍👦 Osoby</h2><p class="mut">Dotknij osoby: zdjęcie, plan lekcji, lista marzeń, punkty.</p><div class="list">${kids().map(k => `<div class="it" onclick="openP({t:'kidp',id:'${k.id}'})">${avatar(k, 40)}<b class="grow">${esc(k.name)}</b><span class="mut">${k.photo ? '📷' : 'brak zdjęcia'} ›</span></div>`).join('')}</div>
      <div class="btns"><button class="b" onclick="editChild()">＋ Dodaj osobę</button><button class="b" onclick="openP({t:'chores'})">⭐ Obowiązki i nagrody</button><button class="b" onclick="openP({t:'words'})">🎈 Hasła do gry</button>${typeof actsOn === 'function' ? `<button class="b" onclick="openP({t:'acts'})">🗓️ Plan tygodnia</button>` : ''}</div></div>`;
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
      <p class="mut">Co wymaga PIN-u (PIN rodzica otwiera wszystko, także strony osób):</p>${LI.map(([k, l]) => k === 'games' ? lockTree(L) : `<label style="display:block"><input type="checkbox" ${(L.items || { opts: 1, rodzina: 1 })[k] ? 'checked' : ''} onchange="frLockItem('${k}',this.checked)"> ${l}</label>`).join('')}
      <p class="mut">PIN dla każdej osoby ustawisz na jej stronie (dotknij osoby wyżej).</p></div>`;
    if (window.santaCard) h += santaCard();
    h += `<div class="card"><h2>📝 Karteczka na ramkę</h2><textarea id="ntT" rows="2" placeholder="np. Obiad o 14! 🍝  /  Brawo Noemi! ⭐"></textarea>
      <div class="btns">${['#fde68a', '#fbcfe8', '#bfdbfe', '#bbf7d0', '#fed7aa'].map((c, i) => `<button class="b nc${i ? '' : ' on'}" data-c="${c}" style="background:${c};width:44px" onclick="$$('.nc').forEach(x=>x.classList.remove('on'));this.classList.add('on')">&nbsp;</button>`).join('')}<button class="b pri" onclick="noteSend()">Przyklej na ramce</button></div>
      ${live('notes').map(n => `<div class="prow"><span style="background:${n.c};color:#222;padding:2px 8px;border-radius:6px">${esc(n.t)}</span><button class="b sm" onclick="del('notes','${n.id}');render()">✕</button></div>`).join('')}</div>`;
    h += `<div class="card"><h2>📆 Ile dni do…</h2><div class="grid2"><label>Na co<input id="cnN" placeholder="np. Wakacje"></label><label>Dzień<input id="cnD" type="date"></label></div><label>Emoji<input id="cnE" placeholder="🏖️"></label>
      <div class="btns"><button class="b pri" onclick="const n=$('#cnN').value.trim(),d=$('#cnD').value;if(!n||!d)return toast('Nazwa i dzień');put('cnt',{name:n,date:d,e:$('#cnE').value.trim()});render()">＋ Dodaj</button></div>
      ${live('cnt').map(c => `<div class="prow"><b>${esc(c.e || '⏳')} ${esc(c.name)}</b><span class="mut">${esc(fmtD(c.date))}</span><button class="b sm" onclick="del('cnt','${c.id}');render()">✕</button></div>`).join('')}<p class="mut">Urodziny i Wigilia liczą się same.</p></div>`;
    h += `<div class="card"><h2>🗑️ Wywóz śmieci</h2><p class="mut">Przepisz daty z harmonogramu gminy (np. 5.01, 19.01, 2.02) albo podaj „co ile tygodni” od pierwszej daty. Ramka przypomni wieczorem dzień wcześniej.</p>
      <label>Rodzaj<select id="trT">${Object.keys(TRASH_E).map(k => `<option>${k}</option>`).join('')}</select></label><label>Daty<textarea id="trD" rows="2" placeholder="5.01, 19.01, 2.02, 16.02"></textarea></label>
      <div class="grid2"><label>albo co ile tygodni<input id="trE" type="number" min="1" max="8" placeholder="2"></label><label>od dnia<input id="trF" type="date"></label></div>
      <div class="btns"><button class="b pri" onclick="const t=$('#trT').value;put('trash',{type:t,dates:$('#trD').value.trim(),every:+$('#trE').value||0,from:$('#trF').value});render()">＋ Dodaj</button></div>
      ${live('trash').map(t => `<div class="prow"><b>${TRASH_E[t.type] || '🗑️'} ${esc(t.type)}</b><span class="mut">${esc(t.every ? 'co ' + t.every + ' tyg.' : (t.dates || '').slice(0, 40))}</span><button class="b sm" onclick="del('trash','${t.id}');render()">✕</button></div>`).join('')}</div>`;
    const wf = r.rWifi || {};
    h += `<div class="card"><h2>📶 Wi-Fi dla gości</h2><p class="mut">Ramka pokaże kod QR – gość skanuje aparatem i od razu się łączy.</p>${wifiPick()}<label>Nazwa sieci<input id="wfS" value="${esc(wf.s || '')}" onchange="frSet('rWifi',Object.assign({},frRec().rWifi,{s:this.value.trim()}))"></label><label>Hasło<input value="${esc(wf.p || '')}" onchange="frSet('rWifi',Object.assign({},frRec().rWifi,{p:this.value}))"></label></div>`;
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
  // kafelek „Ramka w domu” w siatce pulpitu (kolejność i widoczność jak inne kafelki)
  if (!TILES.some(t => t.k === 'ramka')) TILES.push({ k: 'ramka', ic: '🖼️', c: '#7c3aed', t: 'Ramka w domu', on: "openP({t:'ramka'})" });
  { const s0 = window.dashSub; window.dashSub = () => { const r = Object.assign({}, byId('frame', 'frame'), frPing()), on = r && r.seen && Date.now() - r.seen < 20 * 6e4;
    return Object.assign(s0 ? s0() : {}, { ramka: [r && r.seen ? (on ? '🟢 online' : '⚪ brak kontaktu') : 'połącz ramkę', r && r.seen && !on] }); }; }
  // alarm SOS z ramki
  window.sosOk = id => { const a = byId('alerts', id); if (a) { a.ok = S.me || 1; put('alerts', a); sync(false); } };
  { const r0 = render; render = function () { r0(); const a = live('alerts').filter(x => x.at > Date.now() - 36e5 && x.at > (S.alSeen || 0)).sort((p, q) => q.at - p.at)[0];
      if (a) { if (S.alN !== a.id) { S.alN = a.id; saveAll(); if (N && N.notifyNow) N.notifyNow('🆘 ' + a.t, 'Ktoś nacisnął SOS na ramce – ' + new Date(a.at).toLocaleTimeString('pl-PL')); if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 800]); }
        $('#main').insertAdjacentHTML('afterbegin', `<div class="card" style="background:#dc2626;color:#fff"><h2 style="margin:0">🆘 ${esc(a.t)}</h2><div>${new Date(a.at).toLocaleTimeString('pl-PL')}</div><button class="b" style="margin-top:8px" onclick="S.alSeen=Date.now();saveAll();sosOk('${a.id}');render()">Przyjąłem</button></div>`); } }; }
}
if (window.FRAME && N && N.orient) setTimeout(() => N.orient(S.rOri || 'l'), 300);
