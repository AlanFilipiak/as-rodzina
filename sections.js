'use strict';
/* AS Rodzina – pulpit z sekcjami, epizod choroby z listy, szafa i rozmiary, kontakty i opiekunka,
   wydatki na dzieci, dokumenty i terminy, szkoła i przedszkole */

document.head.insertAdjacentHTML('beforeend', `<style>
.secs{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px}
.sec-t{background:var(--card);border:1px solid var(--ln);box-shadow:var(--shadow);border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:6px;min-height:104px;text-align:left;font:inherit;color:var(--tx)}
.sec-t .si{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:21px;background:color-mix(in srgb,var(--c) 15%,transparent)}
.sec-t b{font-size:15.5px}.sec-t span{font-size:12.5px;color:var(--mut)}.sec-t span.al{color:var(--bad);font-weight:700}
.sick{display:flex;gap:12px;align-items:center;background:rgba(255,255,255,.14);border-radius:18px;padding:10px 12px;margin-top:10px}
.sick .t{font-size:24px;font-weight:800;margin-left:auto}
.addm{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;margin:2px 0 12px;border:0;border-radius:18px;background:var(--pri);color:#fff;font:inherit;font-size:17px;font-weight:800;box-shadow:var(--shadow)}.addm i{font-style:normal;font-size:24px;margin-right:10px;line-height:1}
.hub{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.hub button{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:12px 4px;font:inherit;font-size:12.5px;font-weight:700;color:var(--tx);box-shadow:var(--shadow)}
.hub button i{display:block;font-style:normal;font-size:22px;margin-bottom:3px}
.mbar{height:8px;border-radius:9px;background:var(--chip);overflow:hidden;margin-top:4px}.mbar i{display:block;height:100%;border-radius:9px}
</style>`);

// ---------- epizod choroby: nazwa z listy + objawy ----------
const EP_NAMES = ['Infekcja', 'Przeziębienie', 'Grypa', 'COVID-19', 'Angina', 'Zapalenie ucha', 'Zapalenie zatok', 'Zapalenie oskrzeli', 'Zapalenie płuc', 'Jelitówka', 'Ospa wietrzna', 'Bostonka', 'Szkarlatyna', 'Zapalenie spojówek', 'Infekcja układu moczowego', 'Alergia', 'Uraz'];
epEdit = function (id, child) {
  const e = id ? byId('episodes', id) : { child, name: 'Infekcja', start: nowLocal(), end: '' };
  const known = EP_NAMES.includes(e.name);
  sheet(`<h2>${id ? 'Epizod choroby' : 'Nowy epizod choroby'} – ${esc(kidName(e.child))}</h2>
  <label>Choroba<select id="ep_n">${opt(EP_NAMES.concat(['Inne…']), known ? e.name : 'Inne…')}</select></label>
  <input id="ep_x" placeholder="Własna nazwa" value="${known ? '' : esc(e.name)}" style="display:${known ? 'none' : 'block'}">
  ${id ? '' : `<div class="lab">Objawy na start (można kilka)</div><div class="chips" id="ep_s" data-multi="1">${SYMPTOMS.map(x => `<button type="button" class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div><input id="ep_sx" placeholder="inne objawy (po przecinku)"><label>🌡 Temperatura (°C, opcjonalnie)<input id="ep_t" inputmode="decimal" placeholder="np. 38,4"></label>`}
  <div class="grid2"><label>Początek<input id="ep_a" type="datetime-local" value="${esc(e.start)}"></label><label>Koniec (puste = trwa)<input id="ep_b" type="datetime-local" value="${esc(e.end || '')}"></label></div>
  <label>Uwagi / rozpoznanie lekarza<textarea id="ep_no" rows="2">${esc(e.note || '')}</textarea></label>
  <div class="btns" style="margin-top:12px">${id ? '<button class="b danger" id="ep_del">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="ep_ok">Zapisz</button></div>`);
  $('#ep_n').onchange = () => { $('#ep_x').style.display = $('#ep_n').value === 'Inne…' ? 'block' : 'none'; };
  if (id) $('#ep_del').onclick = () => { if (confirm('Usunąć epizod? Objawy i leki zostaną.')) { del('episodes', id); closeSheet(); render(); } };
  $('#ep_ok').onclick = () => {
    const name = $('#ep_n').value === 'Inne…' ? $('#ep_x').value.trim() : $('#ep_n').value; if (!name) { toast('Wpisz nazwę'); return; }
    const r = put('episodes', Object.assign(e, { name, start: $('#ep_a').value || nowLocal(), end: $('#ep_b').value, note: $('#ep_no').value.trim() }));
    if (!id) {
      const sy = $$('#ep_s .chip.on').map(x => x.dataset.v).concat($('#ep_sx').value.split(',').map(x => x.trim()).filter(Boolean)), t = num($('#ep_t').value);
      if (sy.length || t !== '') put('symptoms', { kind: 'sym', region: '', rl: 'Ogólne', child: r.child, dt: r.start, sym: sy.length ? sy : ['Pomiar temperatury'], temp: t, note: 'na początku: ' + name });
    }
    closeSheet(); render(); toast('Zapisano: ' + name);
  };
};

// ---------- pulpit ----------
function sickList() {
  const now = Date.now();
  return kids().map(k => ({ k, ep: activeEp(k.id), t: lastTemp(k.id) })).filter(x => x.ep || (x.t && +x.t.temp >= 38 && now - toDate(x.t.dt).getTime() < 12 * 36e5));
}
function nextDoseTxt(id) {
  const d = live('doses').filter(x => x.child === id).sort((a, b) => b.dt.localeCompare(a.dt))[0]; if (!d || Date.now() - toDate(d.dt).getTime() > 864e5) return '';
  const gap = Math.max(0, ...medsAll().filter(x => String(x.s || x.n).toLowerCase() === subOf(d)).map(x => +x.gap || 0)), nx = gap ? toDate(d.dt).getTime() + gap * 36e5 : 0;
  const za = nx - Date.now(), zt = za > 0 ? Math.floor(za / 36e5) + ':' + pad(Math.floor(za % 36e5 / 6e4)) : '';
  return d.med + ' ' + d.dt.slice(11, 16) + (nx ? (za > 0 ? ' · następna ' + msToLocal(nx).slice(11, 16) + ' (za ' + zt + ')' : ' · ✅ można podać') : '');
}
const termsSoon = () => live('terms').filter(t => t.exp && (toDate(t.exp) - Date.now()) / 864e5 <= (+t.remind || 30));
const schoolNext = () => live('school').filter(s => !s.done && s.dt && s.dt.slice(0, 10) >= today()).sort((a, b) => a.dt.localeCompare(b.dt));
function monthSum(ym) { return live('expenses').filter(e => (e.date || '').slice(0, 7) === ym).reduce((a, e) => a + (+e.amount || 0), 0); }
const zl = v => (Math.round(v * 100) / 100).toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' zł';

TABS.dash.r = function () {
  const sick = sickList(), h0 = new Date().getHours(), hi = (h0 >= 18 || h0 < 4 ? 'Dobry wieczór' : 'Dzień dobry') + (S.me ? ', ' + esc(S.me) : '') + ' 👋';
  const ps = kids(), ct = careToday(ps), now = Date.now(), due = ct.filter(x => !x.done && x.t < now + 36e5 && x.t > now - 3 * 36e5);
  let h = `<div class="hero ${sick.length ? 'alert' : due.length ? 'due' : ''}"><small>${hi}</small>`;
  if (sick.length) {
    const tTime = t => { const d = toDate(t.dt), td = new Date(); return (d.toDateString() === td.toDateString() ? 'dziś' : d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' })) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    h += `<h3 onclick="S.sickMin=!S.sickMin;saveAll();render()" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center">Chorują: ${sick.length}<span style="font-size:13px;opacity:.7">${S.sickMin ? '▾' : '▴'}</span></h3>`;
    if (S.sickMin) h += `<div class="sickmini">${sick.map(x => `<div class="sm" onclick="S.person='${x.k.id}';saveAll();openP({t:'flow',id:'${x.k.id}'})">${avatar(x.k, 46)}${x.t ? `<i>${fmtN(x.t.temp)}°</i>` : ''}</div>`).join('')}</div>`;
    else h += sick.map(x => `<div class="sick" onclick="S.person='${x.k.id}';saveAll();openP({t:'flow',id:'${x.k.id}'})">${avatar(x.k, 40)}<div><b>${esc(x.k.name)}</b><div style="font-size:13px;opacity:.92">${x.ep ? esc(x.ep.name) + ' · dzień ' + epDays(x.ep) : 'gorączka'}${nextDoseTxt(x.k.id) ? '<br>💊 ' + esc(nextDoseTxt(x.k.id)) : ''}</div></div>${x.t ? `<div class="t">${fmtN(x.t.temp)}°<small style="display:block;font-size:11px;font-weight:500;opacity:.7;text-align:right">${tTime(x.t)}</small></div>` : ''}${x.ep && window.epDone ? `<button class="epx" onclick="event.stopPropagation();epDone('${x.k.id}')">Zakończ</button>` : ''}</div>`).join('') + `<div class="btns" style="margin-top:8px"><button class="b sm" onclick="event.stopPropagation();sickSummary()">📋 Podsumowanie dnia</button><button class="b sm" onclick="event.stopPropagation();pickPerson('Raport dla lekarza – kto?',id=>reportDlg(id))">📄 Raport dla lekarza</button></div>`;
  } else h += `<h3>${due.length ? 'Czas na dawkę: ' + esc(due[0].c.med) + ' – ' + esc(kidName(due[0].c.child)) : 'Wszyscy zdrowi 🎉'}</h3><p>${ct.filter(x => !x.done).length ? 'Zaplanowane dawki na dziś: ' + ct.filter(x => !x.done).length : 'Brak zaplanowanych dawek na dziś.'}</p>`;
  h += '</div>';
  h += `<div class="qt"><button onclick="dashTemp()"><i style="color:var(--bad)">🌡</i>Temperatura</button><button onclick="pickPerson('Podaj lek – komu?',id=>doseDlg({child:id}))"><i>💊</i>Podaj lek</button><button onclick="go('shop');setTimeout(()=>$('#aName')&&$('#aName').focus(),150)"><i>🛒</i>Zakup</button><button onclick="sayCmd()"><i>🎤</i>Powiedz</button></div>`;
  const nx = nextReminder(ps), sn = schoolNext()[0], tsn = termsSoon();
  if (nx) h += `<div class="card next" onclick="${nx.on}"><div class="ico">🕑</div><div class="grow"><div class="eyebrow">Następne przypomnienie</div><b style="font-size:16px">${nx.ico} ${esc(nx.title)}</b><div class="mut">${esc(whenTxt(nx.t))} • ${esc(nx.who)}</div></div><span class="mut" style="font-size:22px">›</span></div>`;
  if (ct.length) h += `<div class="card"><h2>Opieka dziś</h2><div class="list">${ct.map(x => `<div class="it ${x.done ? 'done' : ''}"><button class="ck rnd ${x.done ? 'on' : ''}" onclick="slotTog('${x.c.id}','${x.k}')">${x.done ? '✓' : ''}</button><div class="grow nm"><b>${esc(x.k.slice(11))}</b> ${esc(x.c.med)} ${esc(fmtN(x.c.amt) + ' ' + x.c.unit)}${x.c.how ? ` <span class="tag yel">${esc(x.c.how)}</span>` : ''}<div class="mut">${esc(kidName(x.c.child))}</div></div>${!x.done && x.t < now - 36e5 ? '<span class="tag red">spóźniona</span>' : ''}</div>`).join('')}</div></div>`;
  // sekcje
  const shop = live('shop').filter(x => !x.done).length, low = live('stock').filter(kitLow).length, ward = live('wardrobe').filter(w => w.status === 'brakuje').length;
  const trip = live('trips').filter(t => t.start && toDate(t.start) - now > -(+t.days || 1) * 864e5).sort((a, b) => a.start.localeCompare(b.start))[0];
  const sub = {
    health: [sick.length ? 'chorują: ' + sick.length : ps.length + ' ' + plural(ps.length, 'osoba', 'osoby', 'osób'), sick.length],
    shop: [shop ? shop + ' do kupienia' : 'lista pusta'],
    pack: [trip ? esc(trip.name) : 'brak planów'],
    stock: [low ? 'do uzupełnienia: ' + low : 'w porządku', low],
    school: [sn ? esc(sn.title || sn.kind) + ' · ' + esc(fmtD(sn.dt.slice(0, 10))) : 'nic w planie'],
    wardrobe: [ward ? 'brakuje: ' + ward : 'rozmiary dzieci'],
    terms: [tsn.filter(t => t.grp !== 'dom').length ? 'kończy się: ' + tsn.filter(t => t.grp !== 'dom').length : 'wszystko ważne', tsn.filter(t => t.grp !== 'dom').length],
    exp: [zl(monthSum(today().slice(0, 7))) + ' w tym mies.'],
    contacts: [live('contacts').length + ' ' + plural(live('contacts').length, 'kontakt', 'kontakty', 'kontaktów')],
    vacc: ['kalendarz szczepień'],
    spiz: [live('pantry').length ? live('pantry').length + ' w domu' : 'co jest w domu', live('pantry').filter(x => x.exp && dN(x.exp) - dN(today()) <= 3).length ? 1 : 0]
  };
  if (window.dashSub) Object.assign(sub, dashSub());
  h += `<div class="secs" id="secs">${tilesOn().map(t => `<button class="sec-t" data-k="${t.k}" style="--c:${t.c}" onclick="${t.on}"><span class="si">${t.ic}</span><b>${t.t}</b><span class="${(sub[t.k] || [])[1] ? 'al' : ''}">${(sub[t.k] || [''])[0]}</span></button>`).join('')}</div>
  <div style="text-align:center;margin:-6px 0 14px"><button class="b sm" onclick="tilesDlg()">⚙ Kafelki – kolejność i widoczność</button><div class="mut" style="font-size:12px;margin-top:4px">Przytrzymaj kafelek i przeciągnij, żeby zmienić miejsce</div></div>`;
  const bd = bdayRows(); if (bd) h += `<div class="card"><h2>Urodziny</h2><div class="list">${bd}</div></div>`;
  if (!ps.length) h += `<div class="card empty">Zacznij od dodania rodziny: <button class="b pri" onclick="editChild()">＋ Osoba</button></div>`;
  return h;
};
// ---------- kafelki pulpitu: kolejność (przeciąganie) i widoczność; zapis w ustawieniach tego urządzenia ----------
const TILES = [
  { k: 'health', ic: '🩺', c: '#e5484d', t: 'Choroby i objawy', on: "go('kids')" },
  { k: 'shop', ic: '🛒', c: '#2f9e78', t: 'Zakupy', on: "go('shop')" },
  { k: 'pack', ic: '🧳', c: '#2563eb', t: 'Wyjazdy', on: "go('pack')" },
  { k: 'stock', ic: '🧰', c: '#d97706', t: 'Apteczka', on: "openP({t:'stock'})" },
  { k: 'school', ic: '🎒', c: '#7c3aed', t: 'Szkoła i przedszkole', on: "openP({t:'school'})" },
  { k: 'wardrobe', ic: '👕', c: '#db2777', t: 'Szafa i rozmiary', on: "openP({t:'wardrobe'})" },
  { k: 'terms', ic: '📄', c: '#0891b2', t: 'Dokumenty i terminy', on: "openP({t:'terms'})" },
  { k: 'exp', ic: '💰', c: '#16a34a', t: 'Wydatki na dzieci', on: "openP({t:'exp'})" },
  { k: 'contacts', ic: '📞', c: '#64748b', t: 'Kontakty i opiekunka', on: "openP({t:'contacts'})" },
  { k: 'vacc', ic: '💉', c: '#0e7490', t: 'Szczepienia', on: "openP({t:'vacc'})" }
];
function tilesAll() { const o = (S.tiles && S.tiles.order) || []; return TILES.slice().sort((a, b) => { const i = o.indexOf(a.k), j = o.indexOf(b.k); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); }
const TILES_HIDE0 = ['health', 'shop'];   // domyślnie ukryte – są w dolnym pasku
function tilesOn() { const hd = S.tiles ? (S.tiles.hide || []) : TILES_HIDE0; return tilesAll().filter(t => !hd.includes(t.k)); }
function tilesSave(order, hide) { S.tiles = { order, hide: hide || (S.tiles && S.tiles.hide) || [] }; saveAll(); }
function tilesDlg() {
  const hd = S.tiles ? (S.tiles.hide || []) : TILES_HIDE0;
  sheet(`<h2>⚙ Kafelki na pulpicie</h2><p class="mut">Zaznacz, co ma być widać. Strzałkami (albo przeciągając kafelek na pulpicie) zmienisz kolejność.</p><div class="list" id="tlL">${tilesAll().map(t => `<div class="it" data-k="${t.k}"><label class="row grow" style="margin:0;color:var(--tx);font-size:15px"><input type="checkbox"${hd.includes(t.k) ? '' : ' checked'}> ${t.ic} ${esc(t.t)}</label><button class="b sm" data-m="-1">↑</button><button class="b sm" data-m="1">↓</button></div>`).join('')}</div>
  <div class="btns" style="margin-top:14px"><button class="b" id="tlR">Przywróć domyślne</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="tlOk">Zapisz</button></div>`);
  $('#tlL').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const r = b.closest('.it'), m = +b.dataset.m; if (m < 0 && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling); if (m > 0 && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r); };
  $('#tlR').onclick = () => { S.tiles = null; saveAll(); closeSheet(); render(); };
  $('#tlOk').onclick = () => { const rs = $$('#tlL .it'), on = rs.filter(r => $('input', r).checked); if (!on.length) { toast('Zostaw choć jeden kafelek'); return; } tilesSave(rs.map(r => r.dataset.k), rs.filter(r => !$('input', r).checked).map(r => r.dataset.k)); closeSheet(); render(); };
}
document.head.insertAdjacentHTML('beforeend', `<style>.sec-t{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}.sec-t.drag{position:relative;z-index:5;pointer-events:none;box-shadow:0 14px 34px rgba(0,0,0,.35);transform-origin:center;transition:none}.secs.dragging .sec-t:not(.drag){transition:transform .15s}.secs.dragging .sec-t.drag{opacity:.95}</style>`);
(function () {
  let st = null, tm = 0, eat = false;
  const pos = e => [e.pageX, e.pageY];
  const place = (x, y) => { const el = st.el; el.style.transform = 'none'; const r = el.getBoundingClientRect(); el.style.transform = `translate(${x - st.x0 + st.rx - (r.left + scrollX)}px,${y - st.y0 + st.ry - (r.top + scrollY)}px) scale(1.04)`; };
  const end = () => {
    clearTimeout(tm); if (!st) return;
    const s = st; st = null; if (!s.on) return;
    const box = s.el.parentNode; s.el.classList.remove('drag'); s.el.style.transform = ''; box.classList.remove('dragging');
    const vis = $$('.sec-t', box).map(x => x.dataset.k), hid = tilesAll().map(t => t.k).filter(k => !vis.includes(k));
    tilesSave(vis.concat(hid)); eat = true; setTimeout(() => { eat = false; }, 400); render();
  };
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('#secs .sec-t'); if (!el || (e.button && e.button !== 0)) return;
    const [x, y] = pos(e), r = el.getBoundingClientRect();
    st = { el, x0: x, y0: y, rx: r.left + scrollX, ry: r.top + scrollY, on: false };
    tm = setTimeout(() => { if (!st) return; st.on = true; el.classList.add('drag'); el.parentNode.classList.add('dragging'); place(st.x0, st.y0); if (navigator.vibrate) navigator.vibrate(25); }, 380);
  });
  document.addEventListener('pointermove', e => {
    if (!st) return; const [x, y] = pos(e);
    if (!st.on) { if (Math.abs(x - st.x0) + Math.abs(y - st.y0) > 10) { clearTimeout(tm); st = null; } return; }
    if (e.clientY < 70) scrollBy(0, -12); else if (e.clientY > innerHeight - 90) scrollBy(0, 12);
    const over = document.elementFromPoint(e.clientX, e.clientY), t = over && over.closest('#secs .sec-t');
    if (t && t !== st.el) { const ts = $$('#secs .sec-t'); st.el.parentNode.insertBefore(st.el, ts.indexOf(t) > ts.indexOf(st.el) ? t.nextSibling : t); }
    place(x, y);
  });
  document.addEventListener('touchmove', e => { if (st && st.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('contextmenu', e => { if (e.target.closest('#secs .sec-t')) e.preventDefault(); });
  document.addEventListener('click', e => { if (eat && e.target.closest('#secs')) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

dashTemp = function () { pickPerson('Temperatura – kto?', id => tempDlg(id)); };
const pickPerson0 = pickPerson;
pickPerson = function (title, cb) { const ks = kids(); if (ks.length === 1) { cb(ks[0].id); return; } pickPerson0(title, cb); };

// ---------- Zdrowie: kafelki pod osobą ----------
const vKids4 = vKids;
vKids = function () {
  const cur = curP(); if (!cur) return `<div class="card empty">Dodaj pierwszą osobę.<br><br><button class="b pri" onclick="editChild()">＋ Osoba</button></div>`;
  const hub = `<div class="hub"><button onclick="go('meds')"><i>💊</i>Leki i kursy</button><button onclick="openP({t:'flow',id:'${cur.id}'})"><i>📈</i>Przebieg</button><button onclick="openP({t:'stock'})"><i>🧰</i>Apteczka</button><button onclick="openP({t:'vacc'})"><i>💉</i>Szczepienia</button><button onclick="openP({t:'medbase'})"><i>📚</i>Baza leków</button><button onclick="openP({t:'sos',id:'${cur.id}'})"><i>🆘</i>Karta ICE</button><button onclick="openP({t:'icefam'})"><i>👨‍👩‍👧</i>ICE rodzina</button><button onclick="posterDlg()"><i>🖨</i>Plakaty</button></div>`;
  return vKids4().replace('Dodaj pomiar</button>', 'Dodaj pomiar</button>' + hub);
};

// ---------- Szafa i rozmiary ----------
const WSEAS = ['całoroczne', 'zima', 'wiosna / jesień', 'lato'], WST = [['ma', 'jest'], ['brakuje', 'brakuje'], ['za małe', 'za małe'], ['dla młodszego', 'dla młodszego']];
function wardEdit(id, child) {
  const ks = kids(), w = id ? byId('wardrobe', id) : { child: child || ks[0].id, status: 'brakuje', season: 'całoroczne' };
  form(id ? w.name : 'Ubranie / buty', [{ k: 'child', l: 'Dla kogo', t: 'sel', o: ks.map(k => [k.id, k.name]) }, { k: 'name', l: 'Co', req: 1, list: ['Kurtka zimowa', 'Kurtka przejściowa', 'Buty zimowe', 'Kalosze', 'Sandały', 'Kapcie', 'Spodnie', 'Bluza', 'Czapka', 'Rękawiczki', 'Kombinezon', 'Piżama', 'Strój kąpielowy', 'Strój na WF'] },
    { k: 'size', l: 'Rozmiar' }, { k: 'season', l: 'Sezon', t: 'sel', o: WSEAS }, { k: 'status', l: 'Stan', t: 'sel', o: WST }, { k: 'note', l: 'Uwagi' }],
    w, v => { const r = put('wardrobe', Object.assign(w, v)); if (v.status === 'brakuje' && !id && confirm('Dodać „' + v.name + (v.size ? ' ' + v.size : '') + '” do listy zakupów?')) put('shop', { name: v.name + ' – ' + kidName(v.child), qty: v.size || '', shop: '', cat: 'Inne', done: 0 }); },
    id ? { del: () => del('wardrobe', id) } : {});
}
function wardPass(id) {
  const w = byId('wardrobe', id), k0 = byId('children', w.child), younger = kids().filter(k => k.id !== w.child && (!k0 || (k.birth || '') > (k0.birth || '')));
  if (!younger.length) { toast('Brak młodszego dziecka'); return; }
  pickPerson0('Przekaż „' + w.name + '” – komu?', id2 => { w.child = id2; w.status = 'ma'; put('wardrobe', w); render(); toast('Przekazano: ' + kidName(id2)); });
}
function pWard() {
  let h = `<div class="btns"><button class="b pri" onclick="wardEdit()">＋ Ubranie / buty</button></div>`;
  kids().filter(k => (ageOf(k.birth) || { y: 0 }).y < 18).forEach(k => {
    const l = live('wardrobe').filter(w => w.child === k.id).sort((a, b) => WST.findIndex(x => x[0] === a.status) - WST.findIndex(x => x[0] === b.status) || a.name.localeCompare(b.name, 'pl'));
    h += `<div class="card"><div class="row">${avatar(k, 40)}<div class="grow"><b style="font-size:17px">${esc(k.name)}</b> <span class="mut">${esc(ageTxt(k.birth))}</span><div class="mut">Ubrania: <b style="color:var(--tx)">${esc(k.clothes || '–')}</b> · But: <b style="color:var(--tx)">${esc(k.shoe || '–')}</b></div></div><button class="b sm" onclick="sizeEdit('${k.id}')">Rozmiary</button></div>
    <div class="list">${l.map(w => `<div class="it"><div class="grow" onclick="wardEdit('${w.id}')"><b>${esc(w.name)}</b>${w.size ? ' <span class="mut">· ' + esc(w.size) + '</span>' : ''}<div class="mut">${esc(w.season)}${w.note ? ' · ' + esc(w.note) : ''}</div></div><span class="tag ${w.status === 'brakuje' ? 'red' : w.status === 'ma' ? 'grn' : 'yel'}">${esc(w.status === 'ma' ? 'jest' : w.status)}</span>${w.status === 'za małe' || w.status === 'dla młodszego' ? `<button class="b sm" title="Przekaż młodszemu" onclick="wardPass('${w.id}')">↪</button>` : ''}</div>`).join('') || '<div class="mut">Nic nie wpisano. Dodaj np. „Kurtka zimowa – brakuje”.</div>'}</div>
    <button class="b sm" style="margin-top:8px" onclick="wardEdit(null,'${k.id}')">＋ dla ${esc(k.name)}</button></div>`;
  });
  return h;
}
function sizeEdit(id) { const k = byId('children', id); form('Rozmiary – ' + k.name, [{ k: 'clothes', l: 'Rozmiar ubrań', ph: 'np. 116' }, { k: 'shoe', l: 'Rozmiar buta', ph: 'np. 29' }, { k: 'sizeNote', l: 'Inne (np. czapka 52, rękawiczki 4)' }], k, v => { put('children', Object.assign(k, v)); }); }

// ---------- Kontakty i karta dla opiekunki ----------
const CROLES = ['Pediatra / lekarz', 'Przychodnia', 'Szpital / SOR', 'Dentysta', 'Przedszkole', 'Szkoła', 'Opiekunka', 'Dziadkowie', 'Rodzina', 'Sąsiedzi', 'Zajęcia dodatkowe', 'Inne'];
function contEdit(id) {
  const c = id ? byId('contacts', id) : { role: 'Pediatra / lekarz' };
  form(id ? c.name : 'Nowy kontakt', [{ k: 'name', l: 'Imię / nazwa', req: 1 }, { k: 'role', l: 'Kto to', t: 'sel', o: CROLES }, { k: 'phone', l: 'Telefon', t: 'tel' }, { k: 'email', l: 'E-mail', t: 'email' }, { k: 'addr', l: 'Adres / godziny' }, { k: 'note', l: 'Uwagi' }, { k: 'sitter', l: 'Pokaż na karcie dla opiekunki', t: 'chk' }],
    c, v => { put('contacts', Object.assign(c, v)); }, id ? { del: () => del('contacts', id) } : {});
}
const telA = p => { const d = String(p || '').replace(/[^\d+]/g, ''); return d ? `<a href="tel:${d}" class="b sm" onclick="event.stopPropagation()">📞</a><a href="sms:${d}" class="b sm" onclick="event.stopPropagation()">💬</a>` : ''; };
function pCont() {
  const cs = live('contacts');
  let h = `<div class="btns"><button class="b pri" onclick="contEdit()">＋ Kontakt</button><button class="b" onclick="openP({t:'sitter'})">🧸 Karta dla opiekunki</button></div>`;
  CROLES.forEach(r => { const l = cs.filter(c => c.role === r).sort((a, b) => a.name.localeCompare(b.name, 'pl')); if (l.length) h += `<div class="card"><h2>${esc(r)}</h2><div class="list">${l.map(c => `<div class="it" onclick="contEdit('${c.id}')"><div class="grow"><b>${esc(c.name)}</b><div class="mut">${esc([c.phone, c.addr, c.note].filter(Boolean).join(' · '))}</div></div>${telA(c.phone)}</div>`).join('')}</div></div>`; });
  return h + (cs.length ? '' : '<div class="card empty">Dodaj pediatrę, przedszkole, dziadków, opiekunkę – z jednego miejsca zadzwonisz albo napiszesz SMS.</div>');
}
function sitterHtml(print) {
  const f = fam(), cs = live('contacts').filter(c => c.sitter);
  let h = `<h1 style="font-size:22px;margin:0 0 6px">Dla opiekunki – rodzina${S.me ? ' (' + esc(S.me) + ')' : ''}</h1>`;
  h += `<h3>Telefony</h3>${(f.contacts || '').split('\n').filter(Boolean).map(l => `<div>📞 ${esc(l)}</div>`).join('')}${cs.map(c => `<div>📞 ${esc(c.name)} (${esc(c.role)}): ${esc(c.phone || '')}</div>`).join('')}<div>🚑 Numer alarmowy: 112</div>${f.addr ? `<div>🏠 ${esc(f.addr)}</div>` : ''}`;
  if (f.sitter) h += `<h3>Zasady i plan dnia</h3><p style="white-space:pre-wrap">${esc(f.sitter)}</p>`;
  kids().filter(k => (ageOf(k.birth) || { y: 0 }).y < 18).forEach(k => {
    h += `<h3>${esc(k.name)} · ${esc(ageTxt(k.birth))}</h3><table>${[['ALERGIE', k.allergy || 'brak znanych'], ['Choroby', k.chronic], ['Leki stałe', k.meds], ['Uwagi', k.notes]].filter(x => x[1]).map(x => `<tr><th style="width:30%">${x[0]}</th><td>${esc(x[1])}</td></tr>`).join('')}</table>`;
  });
  return h;
}
function sitterEdit() { const f = fam(); form('Karta dla opiekunki', [{ k: 'sitter', l: 'Zasady, plan dnia, pory snu i posiłków', t: 'area', r: 6, ph: 'np. Noemi śpi 13–15, bez słodyczy przed obiadem…' }, { k: 'contacts', l: 'Telefony rodziców (Imię: numer, każdy w nowej linii)', t: 'area', r: 3 }, { k: 'addr', l: 'Adres domowy' }], f, v => { put('family', Object.assign(f, v)); }); }
function pSitter() { return `<div class="btns"><button class="b" onclick="sitterEdit()">✏️ Uzupełnij</button><button class="b pri" onclick="printHtml('<!doctype html><meta charset=utf-8><style>'+PRINT_CSS+'</style>'+sitterHtml(true),'Dla opiekunki')">🖨 Drukuj</button><button class="b" onclick="shareText('Dla opiekunki',$('#sitT').innerText)">📤 Wyślij</button></div><div class="card" id="sitT">${sitterHtml()}</div><p class="mut">Kontakty z zaznaczonym „Pokaż na karcie dla opiekunki” trafiają tu same.</p>`; }

// ---------- Wydatki na dzieci ----------
const ECATS = [['Ubrania i buty', '#db2777'], ['Szkoła / przedszkole', '#7c3aed'], ['Zdrowie i leki', '#e5484d'], ['Zajęcia dodatkowe', '#2563eb'], ['Jedzenie', '#16a34a'], ['Zabawki i prezenty', '#f59e0b'], ['Kieszonkowe', '#0891b2'], ['Inne', '#64748b']];
let expM = today().slice(0, 7);
function expEdit(id) {
  const e = id ? byId('expenses', id) : { date: today(), cat: 'Ubrania i buty', child: '' };
  form(id ? 'Wydatek' : 'Nowy wydatek', [{ k: 'amount', l: 'Kwota (zł)', t: 'number', req: 1 }, { k: 'cat', l: 'Na co', t: 'sel', o: ECATS.map(c => c[0]) }, { k: 'child', l: 'Dla kogo', t: 'sel', o: [['', 'Wszystkie dzieci / rodzina']].concat(kids().map(k => [k.id, k.name])) }, { k: 'date', l: 'Data', t: 'date' }, { k: 'note', l: 'Opis', ph: 'np. buty zimowe Decathlon' }],
    e, v => { put('expenses', Object.assign(e, v)); }, id ? { del: () => del('expenses', id) } : {});
}
function pExp() {
  const l = live('expenses').filter(e => (e.date || '').slice(0, 7) === expM).sort((a, b) => b.date.localeCompare(a.date)), sum = l.reduce((a, e) => a + (+e.amount || 0), 0);
  const [y, m] = expM.split('-').map(Number), mv = d => { const x = new Date(y, m - 1 + d, 1); expM = x.getFullYear() + '-' + pad(x.getMonth() + 1); render(); };
  window.__mv = mv;
  const prev = monthSum(new Date(y, m - 2, 1).getFullYear() + '-' + pad(new Date(y, m - 2, 1).getMonth() + 1));
  let h = `<div class="card"><div class="row"><button class="b sm" onclick="__mv(-1)">‹</button><div class="grow" style="text-align:center"><b style="font-size:17px">${new Date(y, m - 1, 1).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}</b><div class="bigt" style="font-size:30px;margin-top:4px">${zl(sum)}</div><div class="mut">poprzedni miesiąc: ${zl(prev)}</div></div><button class="b sm" onclick="__mv(1)">›</button></div></div><div class="btns"><button class="b pri" onclick="expEdit()">＋ Wydatek</button></div>`;
  if (l.length) {
    const byC = ECATS.map(([c, col]) => [c, col, l.filter(e => e.cat === c).reduce((a, e) => a + (+e.amount || 0), 0)]).filter(x => x[2]);
    const byK = [['', 'Rodzina']].concat(kids().map(k => [k.id, k.name])).map(([id, n]) => [n, l.filter(e => (e.child || '') === id).reduce((a, e) => a + (+e.amount || 0), 0)]).filter(x => x[1]);
    h += `<div class="card"><h2>Na co</h2>${byC.map(([c, col, v]) => `<div style="margin:8px 0"><div class="row"><span class="grow">${esc(c)}</span><b>${zl(v)}</b></div><div class="mbar"><i style="width:${v / sum * 100}%;background:${col}"></i></div></div>`).join('')}</div>`;
    h += `<div class="card"><h2>Na kogo</h2>${byK.map(([n, v]) => `<div class="row" style="margin:6px 0"><span class="grow">${esc(n)}</span><b>${zl(v)}</b></div>`).join('')}</div>`;
    h += `<div class="card list">${l.map(e => `<div class="it" onclick="expEdit('${e.id}')"><div class="grow"><b>${zl(+e.amount || 0)}</b> · ${esc(e.cat)}<div class="mut">${esc(fmtD(e.date))}${e.child ? ' · ' + esc(kidName(e.child)) : ''}${e.note ? ' · ' + esc(e.note) : ''}${e.by ? ' · ✍ ' + esc(e.by) : ''}</div></div></div>`).join('')}</div>`;
  } else h += '<div class="card empty">Brak wydatków w tym miesiącu.</div>';
  return h;
}

// ---------- Dokumenty i terminy ----------
const TTYPES = ['Dowód osobisty', 'Paszport', 'Karta Dużej Rodziny', 'Legitymacja szkolna', 'Ubezpieczenie', 'Przegląd auta', 'OC auta', 'Abonament / umowa', 'Bilans / badanie', 'Inne'];
function termEdit(id) {
  const t = id ? byId('terms', id) : { type: 'Dowód osobisty', remind: 30, person: '' };
  form(id ? t.title || t.type : 'Nowy dokument / termin', [{ k: 'type', l: 'Rodzaj', t: 'sel', o: TTYPES }, { k: 'title', l: 'Opis', ph: 'np. Paszport Noemi, Ubezpieczenie domu' }, { k: 'person', l: 'Kogo dotyczy', t: 'sel', o: [['', 'Rodzina / dom']].concat(kids().map(k => [k.id, k.name])) }, { k: 'exp', l: 'Ważne do / termin', t: 'date', req: 1 }, { k: 'remind', l: 'Przypomnij ile dni wcześniej', t: 'number' }, { k: 'note', l: 'Uwagi (np. gdzie leży, numer polisy)' }, { k: 'cal', l: 'Dodaj przypomnienie do kalendarza', t: 'chk' }],
    t, v => { const c = v.cal; delete v.cal; const r = put('terms', Object.assign(t, v)); if (c) { const d = toDate(r.exp); d.setDate(d.getDate() - (+r.remind || 30)); d.setHours(9, 0, 0, 0); calEvent({ id: 't' + r.id, title: '📄 ' + (r.title || r.type) + ' – ważne do ' + fmtD(r.exp), desc: r.note || '', start: Math.max(d.getTime(), Date.now() + 36e5), min: 30 }); } },
    id ? { del: () => del('terms', id) } : {});
}
function pTerms() {
  const l = live('terms').filter(t => t.grp !== 'dom').sort((a, b) => (a.exp || '9').localeCompare(b.exp || '9'));
  return `<div class="btns"><button class="b pri" onclick="termEdit()">＋ Dokument / termin</button><button class="b" onclick="openP({t:'house'})">🏠 Dom i auto</button></div><div class="card list">${l.map(t => { const d = Math.ceil((toDate(t.exp) - Date.now()) / 864e5); return `<div class="it" onclick="termEdit('${t.id}')"><div style="font-size:22px">📄</div><div class="grow"><b>${esc(t.title || t.type)}</b><div class="mut">${esc(t.type)}${t.person ? ' · ' + esc(kidName(t.person)) : ''} · do ${esc(fmtD(t.exp))}</div></div><span class="tag ${d < 0 ? 'red' : d <= (+t.remind || 30) ? 'yel' : 'grn'}">${d < 0 ? 'nieważne' : d + ' dni'}</span></div>`; }).join('') || '<div class="empty">Dowody, paszporty, Karta Dużej Rodziny, ubezpieczenia, przegląd auta – aplikacja przypomni przed końcem ważności.</div>'}</div>`;
}

// ---------- Szkoła i przedszkole ----------
const SKINDS = ['Zebranie', 'Opłata', 'Wycieczka', 'Wyprawka / kupić', 'Przynieść / strój', 'Dzień wolny', 'Przedstawienie / uroczystość', 'Inne'];
let schF = '';
function schEdit(id, child) {
  const ks = kids(), s = id ? byId('school', id) : { child: child || schF || '', kind: 'Zebranie', dt: today() + 'T17:00' };
  form(id ? s.title || s.kind : 'Szkoła / przedszkole', [{ k: 'kind', l: 'Rodzaj', t: 'sel', o: SKINDS }, { k: 'title', l: 'Co', ph: 'np. Zebranie z rodzicami, Składka na teatrzyk' }, { k: 'child', l: 'Kto', t: 'sel', o: [['', 'Wszystkie dzieci']].concat(ks.map(k => [k.id, k.name])) }, { k: 'dt', l: 'Kiedy', t: 'datetime-local' }, { k: 'amount', l: 'Kwota (zł, jeśli opłata)', t: 'number' }, { k: 'note', l: 'Uwagi' }, { k: 'cal', l: 'Dodaj do kalendarza', t: 'chk' }],
    s, v => { const c = v.cal; delete v.cal; const r = put('school', Object.assign(s, v)); if (c && r.dt) calEvent({ id: 's' + r.id, title: '🎒 ' + (r.title || r.kind) + (r.child ? ' – ' + kidName(r.child) : ''), desc: r.note || '', start: toDate(r.dt).getTime(), min: 60 }); },
    id ? { del: () => del('school', id) } : {});
}
function schDone(id) { const s = byId('school', id); s.done = s.done ? 0 : 1; put('school', s); if (s.done && s.kind === 'Opłata' && +s.amount && confirm('Zapisać ' + zl(+s.amount) + ' w wydatkach na dzieci?')) put('expenses', { amount: +s.amount, cat: 'Szkoła / przedszkole', child: s.child || '', date: today(), note: s.title || s.kind }); render(); }
function pSchool() {
  const ks = kids().filter(k => (ageOf(k.birth) || { y: 0 }).y < 19), all = live('school').filter(s => !schF || s.child === schF || !s.child);
  const up = all.filter(s => !s.done).sort((a, b) => (a.dt || '').localeCompare(b.dt || '')), dn = all.filter(s => s.done).sort((a, b) => (b.dt || '').localeCompare(a.dt || ''));
  const row = s => `<div class="it ${s.done ? 'done' : ''}"><button class="ck rnd ${s.done ? 'on' : ''}" onclick="schDone('${s.id}')">${s.done ? '✓' : ''}</button><div class="grow nm" onclick="schEdit('${s.id}')"><b>${esc(s.title || s.kind)}</b>${+s.amount ? ' · ' + zl(+s.amount) : ''}<div class="mut">${esc(s.kind)} · ${esc(fmtDT(s.dt || ''))}${s.child ? ' · ' + esc(kidName(s.child)) : ''}</div></div>${s.dt && s.dt < nowLocal() && !s.done ? '<span class="tag red">minęło</span>' : ''}</div>`;
  return `<div class="chips"><button class="chip${!schF ? ' on' : ''}" onclick="schF='';render()">Wszystkie</button>${ks.map(k => `<button class="chip${schF === k.id ? ' on' : ''}" onclick="schF='${k.id}';render()">${esc(k.name)}</button>`).join('')}</div>
  <div class="btns"><button class="b pri" onclick="schEdit()">＋ Dodaj</button><button class="b" onclick="openP({t:'contacts'})">📞 Kontakty do placówek</button></div>
  <div class="card"><h2>Do zrobienia</h2><div class="list">${up.map(row).join('') || '<div class="mut">Nic. Wpisz zebrania, opłaty, wycieczki, co przynieść.</div>'}</div></div>${dn.length ? `<div class="card"><details><summary>Zrobione (${dn.length})</summary><div class="list">${dn.slice(0, 40).map(row).join('')}</div></details></div>` : ''}`;
}

Object.assign(PAGES, {
  wardrobe: { r: pWard, title: () => 'Szafa i rozmiary' },
  contacts: { r: pCont, title: () => 'Kontakty' },
  sitter: { r: pSitter, title: () => 'Dla opiekunki' },
  exp: { r: pExp, title: () => 'Wydatki na dzieci' },
  terms: { r: pTerms, title: () => 'Dokumenty i terminy' },
  school: { r: pSchool, title: () => 'Szkoła i przedszkole' }
});
// nextReminder: dokumenty i szkoła
const nextReminder5 = nextReminder;
nextReminder = function (ps) {
  const L = [nextReminder5(ps)].filter(Boolean), now = Date.now();
  schoolNext().forEach(s => { const t = toDate(s.dt).getTime(); if (t > now) L.push({ t, ico: '🎒', title: s.title || s.kind, who: s.child ? kidName(s.child) : 'szkoła / przedszkole', on: `openP({t:'school'})` }); });
  termsSoon().forEach(t => L.push({ t: Math.max(now + 6e4, toDate(t.exp).getTime() - (+t.remind || 30) * 864e5), ico: t.grp === 'dom' ? '🏠' : '📄', title: (t.title || t.type) + ' – ' + (t.grp === 'dom' ? 'termin ' : 'ważne do ') + fmtD(t.exp), who: t.person ? kidName(t.person) : t.grp === 'dom' ? 'dom i auto' : 'rodzina', on: `openP({t:'${t.grp === 'dom' ? 'house' : 'terms'}'})` }));
  return L.sort((a, b) => a.t - b.t)[0];
};
