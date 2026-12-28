// ---------- wspólne szukanie: bez ogonków, myślników i spacji; gdy nic nie pasuje, dopuszcza literówkę i odmianę („nospa”, „no spy”, „noszpa” → No-Spa) ----------
const srFold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/sz/g, 's').replace(/cz/g, 'c').replace(/rz/g, 'z').replace(/ch/g, 'h').replace(/y/g, 'i').replace(/v/g, 'w').replace(/([a-z])\1/g, '$1');
const srWords = x => srFold(x).split(/[^a-z0-9]+/).filter(Boolean);
function srLev(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
// 0 = nazwa zaczyna się od szukanego, 1 = jest w nazwie, 2 = w opisie, 3 = podobne; -1 = nie pasuje
function srRank(q, name, more) {
  const W = srWords(q); if (!W.length) return 0; const cq = W.join(''), N = srWords(name), cn = N.join(''), all = cn + ' ' + srWords(more).join(' ');
  if (cn.startsWith(cq)) return 0; if ((cq.length > 2 && cn.includes(cq)) || W.every(w => N.some(n => n.startsWith(w)))) return 1; if (W.every(w => all.includes(w))) return 2;
  if (cq.length < 4) return -1; const max = cq.length > 7 ? 2 : 1, T = N.concat(N.slice(1).map((n, i) => N[i] + n));
  return T.some(t => t.length >= 4 && t[0] === cq[0] && [0, 1].some(d => srLev(t.slice(0, cq.length + d), cq) <= max)) ? 3 : -1;
}
// najlepsze trafienia; podobne pokazuje tylko wtedy, gdy nie ma żadnego dokładnego
function srFind(L, q, name, more) { const R = L.map(x => [srRank(q, name(x), more ? more(x) : ''), x]).filter(r => r[0] >= 0), ex = R.some(r => r[0] < 3); return { near: !ex && R.length > 0, L: R.filter(r => !ex || r[0] < 3).sort((a, b) => a[0] - b[0] || String(name(a[1])).localeCompare(name(b[1]), 'pl')).map(r => r[1]) }; }

'use strict';
/* AS Rodzina – apteczka domowa (leki, opatrunki, sprzęt, stany) i skaner etykiet leków (OCR offline) */

const KIT_CATS = [['Leki', '💊'], ['Opatrunki', '🩹'], ['Sprzęt', '🧰'], ['Płyny i środki', '🧴'], ['Inne', '📦']];
const KIT = {
  'Opatrunki': ['Plastry (różne rozmiary)', 'Plastry na pęcherze', 'Bandaż elastyczny', 'Bandaż dziany', 'Gaza jałowa / kompresy', 'Przylepiec na rolce', 'Opatrunek hydrożelowy na oparzenia', 'Chusta trójkątna', 'Siatka opatrunkowa', 'Opaska uciskowa (staza)', 'Kompres chłodzący jednorazowy'],
  'Sprzęt': ['Otoskop Wi-Fi', 'Latarka / czołówka', 'Termometr', 'Nożyczki', 'Pęseta', 'Rękawiczki jednorazowe', 'Folia NRC', 'Maseczka do RKO', 'Karta / kleszczołapki do kleszczy', 'Aspirator do nosa', 'Kompres żelowy (ciepło / zimno)', 'Agrafki', 'Ciśnieniomierz', 'Glukometr i paski', 'Inhalator / nebulizator'],
  'Płyny i środki': ['Środek do dezynfekcji ran', 'Sól fizjologiczna (ampułki)', 'Żel na oparzenia', 'Żel na ukąszenia', 'Krem z filtrem', 'Środek na komary i kleszcze', 'Elektrolity', 'Krople nawilżające / płyn do przemywania oczu'],
  'Leki': ['Lek przeciwgorączkowy dla dzieci', 'Lek przeciwbólowy dla dorosłych', 'Lek przeciwhistaminowy (alergia)', 'Lek na biegunkę', 'Krople do nosa', 'Lek na chorobę lokomocyjną', 'Lek na zgagę', 'Krople do uszu'],
  'Inne': ['Worki na wymioty', 'Podkłady higieniczne (łóżko chorego)', 'Kartka: numery alarmowe i leki stałe']
};
const kitCat = s => s.cat || (medBy(s.name) ? 'Leki' : (Object.keys(KIT).find(c => KIT[c].includes(s.name)) || 'Inne'));
const kitLow = s => (s.n !== '' && s.n != null && s.min !== '' && s.min != null && +s.n <= +s.min) || s.qty === 'mało' || s.qty === 'brak' || +s.n === 0 && s.n !== '' && s.n != null;

// miejsca: domyślne + wszystkie już wpisane (synchronizują się razem z apteczką)
const KIT_PLACES = ['Szuflada 1', 'Szuflada 2', 'Szuflada 3', 'Apteczka turystyczna'];
const kitPlaces = () => { const o = KIT_PLACES.slice(); live('stock').forEach(s => { const w = (s.where || '').trim(); if (w && !o.some(x => x.toLowerCase() === w.toLowerCase())) o.push(w); }); return o; };
// które pola ilości widać przy danym rodzaju (sprzęt: żadne, płyny: tylko „ile zostało”)
const KIT_FIELDS = { 'Sprzęt': [], 'Płyny i środki': ['qty'] };
const kitShows = (cat, k) => (KIT_FIELDS[cat] || ['n', 'unit', 'min', 'qty']).includes(k);
let kitWhereF = '';
const KIT_UNITS = ['szt.', 'tabl.', 'kaps.', 'saszetki', 'czopki', 'ml', 'g', 'op.', 'tubki', 'ampułki', 'rolki', 'pary', 'listki'];
const KIT_MED_F = ['grp', 'rx', 'use', 'adult', 'child', 'kg', 'avoid'];
const KIT_GRP = ['Gorączka i ból', 'Kaszel i gardło', 'Nos i zatoki', 'Alergia', 'Antybiotyki i przeciwwirusowe', 'Brzuch i trawienie', 'Układ moczowy', 'Skóra, rany i oparzenia', 'Mięśnie, stawy i stłuczenia', 'Oczy i uszy', 'Inhalacje', 'Sterydy i leki stałe', 'Witaminy i suplementy', 'Inne'];
// przeterminowane: wykrzyknik, chyba że data jest celowo ignorowana
const stockStat0 = stockStat;
stockStat = function (s) {
  const r = stockStat0(s);
  if (s.expOk && r[1] < 30) return ['<span class="tag">⏸ data pominięta</span>', 9e15];
  if (r[1] < 0) return ['<span class="tag red">❗ po terminie</span>', r[1]];
  return r;
};
// odliczanie z apteczki po podaniu leku (tabletki, saszetki, czopki, ml)
const KIT_UFAM = { 'tabl.': 'p', 'kapsułka': 'p', 'czopek': 'p', 'saszetka': 'p', 'ml': 'ml' };
const kUnitFam = u => ({ 'tabl.': 'p', 'kaps.': 'p', 'szt.': 'p', 'czopki': 'p', 'saszetki': 'p', 'ml': 'ml' })[u] || '';
function kitUseDose(d) {
  const fam = KIT_UFAM[d.unit] || 'x', amt = +d.amt;
  const m = kNorm(d.med), w = m.split(' ')[0];
  const c = live('stock').filter(s => s.n !== '' && s.n != null && +s.n > 0 && kUnitFam(s.unit) === fam && (() => { const k = kNorm(s.name); return k === m || k.startsWith(m) || m.startsWith(k) || (w.length >= 4 && k.split(' ')[0] === w); })())
    .sort((a, b) => (stockStat(a)[1] < 0) - (stockStat(b)[1] < 0) || stockStat(a)[1] - stockStat(b)[1]);
  if (!c.length && fam === 'ml' && amt > 0) {
    const fr = live('stock').filter(s => (s.n === '' || s.n == null) && kitFrac(s.qty) != null && (() => { const k = kNorm(s.name); return k === m || k.startsWith(m) || m.startsWith(k) || (w.length >= 4 && k.split(' ')[0] === w); })());
    if (fr.length) { setTimeout(() => kitVolAsk(fr[0], amt), 700); return; }
  }
  // lek jest w apteczce, ale bez policzalnej ilości – zapytaj raz, ile zostało, potem odejmuje sam
  if (!c.length && fam === 'p' && amt > 0) {
    const pu = { 'tabl.': 'tabl.', 'kapsułka': 'kaps.', 'czopek': 'czopki', 'saszetka': 'saszetki' }[d.unit] || 'szt.';
    const st = live('stock').find(s => { const k = kNorm(s.name); return k === m || k.startsWith(m) || m.startsWith(k) || (w.length >= 4 && k.split(' ')[0] === w); });
    if (st) { setTimeout(() => { const v = prompt('Apteczka: ile ' + pu + ' „' + st.name + '” zostało po tym podaniu?\n(wpisz raz – potem odejmę sam)', ''); const n = v == null ? NaN : +String(v).replace(',', '.'); if (n >= 0) { st.n = n; st.unit = pu; put('stock', st); toast('Apteczka: ' + st.name + ' – ' + fmtN(n) + ' ' + pu); } }, 700); return; }
  }
  if (!c.length) {
    // leku nie ma w apteczce – zapytaj, czy dodać
    const any = live('stock').some(s => { const k = kNorm(s.name); return k === m || k.startsWith(m) || m.startsWith(k) || (w.length >= 4 && k.split(' ')[0] === w); });
    if (!any && !d.course) setTimeout(() => { if (confirm('„' + d.med + '” nie ma w apteczce. Dodać?')) stockEdit(null, { name: d.med, cat: 'Leki', unit: { 'tabl.': 'tabl.', 'kapsułka': 'kaps.', 'czopek': 'czopki', 'saszetka': 'saszetki', 'ml': 'ml' }[d.unit] || 'op.', grp: '' }); }, 700);
    return;
  }
  if (fam === 'x' || !(amt > 0)) return;
  const s = c[0]; s.n = Math.max(0, Math.round((+s.n - amt) * 100) / 100); put('stock', s);
  setTimeout(() => toast('Apteczka: ' + s.name + ' – zostało ' + fmtN(s.n) + ' ' + s.unit + (kitLow(s) ? ' (kończy się)' : '')), 900);
}
window.kitUseDose = kitUseDose;
// „Skończyło się” – stan 0, potem: do zakupów / usuń z apteczki / zostaw
function kitOut(id) {
  const s = byId('stock', id); if (!s) return;
  if (s.n !== '' && s.n != null || kitShows(s.cat, 'n')) s.n = 0; if (kitShows(s.cat, 'qty')) s.qty = 'brak'; put('stock', s); render();
  const nm = s.name.split(/\s*\(/)[0];
  sheet(`<h2>🚫 ${esc(nm)} – skończyło się</h2><p class="mut">W apteczce stan ustawiony na 0. Co dalej?</p>
    <div style="display:grid;gap:8px"><button class="b pri" id="ko_shop">🛒 Dodaj do listy zakupów (apteka)</button><button class="b" id="ko_del">🗑 Usuń z apteczki</button><button class="b" onclick="closeSheet()">Zostaw ze stanem 0</button></div>`);
  $('#ko_shop').onclick = () => { if (!live('shop').some(x => !x.done && x.name.toLowerCase() === nm.toLowerCase())) put('shop', { name: nm, qty: '', shop: 'Apteka', cat: 'Apteka', done: 0 }); closeSheet(); render(); toast('Dopisano do zakupów: ' + nm); };
  $('#ko_del').onclick = () => { closeSheet(); del('stock', id); render(); };
}
window.kitOut = kitOut;
function kitInfo(id) {
  const s = byId('stock', id); if (!s) return;
  const st = stockStat(s), row = (l, v) => v ? `<div style="margin:10px 0"><div class="mut" style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em">${l}</div><div style="white-space:pre-wrap">${esc(v)}</div></div>` : '';
  sheet(`<h2 style="margin-bottom:4px">${esc(s.name)}</h2><div class="row" style="flex-wrap:wrap;gap:6px">${s.rx ? `<span class="tag ${s.rx === 'Rx' ? 'red' : ''}">${s.rx === 'Rx' ? '℞ na receptę' : s.rx === 'OTC' ? 'bez recepty' : esc(s.rx)}</span>` : ''}${s.grp ? `<span class="tag">${esc(s.grp)}</span>` : ''}${st[0]}${s.where ? `<span class="tag">📍 ${esc(s.where)}</span>` : ''}</div>
  ${row('Na co', s.use)}
  <div class="grid2">${row('Ilość', [s.n !== '' && s.n != null ? fmtN(s.n) + ' ' + (s.unit || '') : '', s.qty].filter(Boolean).join(' · '))}${row('Ważne do', s.exp ? fmtD(s.exp) : '')}</div>
  ${row('Dorośli', s.adult)}${row('Dzieci', s.child)}${row('Na kg masy ciała', s.kg)}${row('⚠️ Nie łączyć z', s.avoid)}${row('Uwagi', s.note)}
  ${s.exp && stockStat0(s)[1] < 0 ? `<label class="row" style="margin:10px 0;color:var(--tx)"><input type="checkbox" id="ki_ok"${s.expOk ? ' checked' : ''}> Ignoruj datę ważności</label>` : ''}
  <p class="mut" style="font-size:12px">Dawkowanie orientacyjne wg ulotek – przy dzieciach zawsze sprawdź ulotkę lub zapytaj lekarza/farmaceutę.</p>
  <button class="b" id="ki_out" style="width:100%;margin:6px 0 8px;border:1px solid rgba(229,72,77,.5);color:#e5484d">🚫 Skończyło się</button>
  <div class="btns"><button class="b" id="ki_ed">✏️ Edytuj</button><button class="b" id="ki_g" title="Zobacz w Google">🔍</button><span style="flex:1"></span>${s.n !== '' && s.n != null ? `<button class="b" id="ki_m">− 1 ${esc(s.unit || '')}</button>` : ''}<button class="b pri" onclick="closeSheet()">OK</button></div>`);
  if ($('#ki_ok')) $('#ki_ok').onchange = e => { s.expOk = e.target.checked ? 1 : 0; put('stock', s); render(); kitInfo(id); };
  $('#ki_ed').onclick = () => { closeSheet(); stockEdit(id); };
  $('#ki_out').onclick = () => kitOut(id);
  $('#ki_g').onclick = () => gSearch(s.name);
  if ($('#ki_m')) $('#ki_m').onclick = () => { closeSheet(); kitAdj(id, -1); };
}

stockEdit = function (id, preset) {
  const s = id ? byId('stock', id) : Object.assign({ qty: '', n: '', unit: 'szt.', min: '', where: kitWhereF }, preset || {});
  if (!s.cat) s.cat = kitCat(s);
  form(id ? s.name : 'Do apteczki', [
    { k: 'name', l: 'Co', req: 1, list: [...new Set(live('stock').map(x => x.name).concat(medsAll().map(m => m.n), ...Object.values(KIT)))] },
    { k: 'cat', l: 'Rodzaj', t: 'sel', o: KIT_CATS.map(c => [c[0], c[1] + ' ' + c[0]]) },
    { k: 'where', l: 'Gdzie leży', t: 'chips', single: 1, o: kitPlaces(), extra: '＋ inne miejsce (wpisz)' },
    { k: 'n', l: 'Ile sztuk / opakowań (puste = nie liczę)', t: 'number' }, { k: 'unit', l: 'Jednostka', t: 'sel', o: KIT_UNITS },
    { k: 'min', l: 'Przypomnij o zakupie, gdy zostanie', t: 'number' },
    { k: 'qty', l: 'Ile zostało (płyny, syropy)', t: 'sel', o: [['', '—']].concat(STQ) },
    { k: 'exp', l: 'Data ważności', t: 'date' }, { k: 'expOk', l: 'Ignoruj datę ważności (np. „to się nie psuje”)', t: 'chk' },
    { k: 'grp', l: 'Grupa leku', list: KIT_GRP }, { k: 'rx', l: 'Dostępność', t: 'sel', o: [['', '—'], ['Rx', 'Rx – na receptę'], ['OTC', 'OTC – bez recepty'], ['supl.', 'Suplement / wyrób medyczny']] },
    { k: 'use', l: 'Na co', ph: 'jedno zdanie' }, { k: 'adult', l: 'Dorośli – dawkowanie', t: 'area', r: 2 }, { k: 'child', l: 'Dzieci – dawkowanie', t: 'area', r: 2 },
    { k: 'kg', l: 'Na kg masy ciała', t: 'area', r: 2 }, { k: 'avoid', l: 'Nie łączyć z', t: 'area', r: 2 },
    { k: 'note', l: 'Uwagi', ph: 'np. po otwarciu ważny 6 mies.' }
  ], s, v => {
    ['expOk'].forEach(k => { v[k] = v[k] ? 1 : 0; });
    const x = $('#f_where_x').value.trim(); if (x) v.where = x;
    ['n', 'min', 'qty'].forEach(k => { if (!kitShows(v.cat, k)) v[k] = ''; });
    // nowy wpis, a taki lek już jest → dołóż do ilości zamiast dublować
    const dup = !id && kitSame(v.name);
    if (dup && confirm('„' + dup.name + '” już jest w apteczce' + (dup.where ? ' (' + dup.where + ')' : '') + '. Dołożyć do istniejącego zamiast dodawać drugi raz?')) {
      const num = x => x !== '' && x != null && !isNaN(+x);
      if (num(v.n) && (dup.unit || 'szt.') === (v.unit || 'szt.') && num(dup.n)) dup.n = +dup.n + +v.n; else if (num(v.n) && !num(dup.n)) { dup.n = +v.n; dup.unit = v.unit; dup.qty = ''; }
      if (v.qty && !num(dup.n)) dup.qty = v.qty;
      if (v.exp && (!dup.exp || v.exp < dup.exp)) dup.exp = v.exp;
      KIT_MED_F.concat(['note']).forEach(k => { if (!dup[k] && v[k]) dup[k] = v[k]; });
      put('stock', dup); toast('Dołożono do: ' + dup.name); return;
    }
    const r = put('stock', Object.assign(s, v)); if (kitLow(r) && confirm('„' + r.name + '” się kończy. Dodać do listy zakupów (Apteka)?')) toShop(r.id);
  }, id ? { del: () => del('stock', id), delMsg: 'Usunąć z apteczki?' } : {});
  $('#f_name').closest('label').insertAdjacentHTML('afterend', '<button class="b sm" type="button" id="f_gs" style="margin:-2px 0 10px">🔍 Zobacz w Google</button>');
  $('#f_gs').onclick = () => gSearch($('#f_name').value);
  const box = k => $('#f_' + k).closest('label');
  const upd = () => {
    const c = $('#f_cat').value;
    ['n', 'unit', 'min', 'qty'].forEach(k => { box(k).style.display = kitShows(c, k) ? '' : 'none'; });
    KIT_MED_F.forEach(k => { const b = $('#f_' + k); if (b) b.closest('label').style.display = c === 'Leki' ? '' : 'none'; });
    box('min').firstChild.textContent = 'Przypomnij o zakupie, gdy zostanie (' + ($('#f_unit').value || 'szt.') + ')';
  };
  $('#f_cat').onchange = upd; $('#f_unit').onchange = upd;
  $('#f_name').addEventListener('change', () => {
    if (id) return; const o = kitSame($('#f_name').value);
    if (o) { // znany lek – zaciągnij dawkowanie i opis
      ['cat', 'unit', 'grp', 'rx', 'use', 'adult', 'child', 'kg', 'avoid'].forEach(k => { const e = $('#f_' + k); if (e && !e.value && o[k]) e.value = o[k]; });
      if (o.cat) $('#f_cat').value = o.cat; upd(); toast('Znany lek – uzupełniono opis i dawkowanie'); return;
    }
  });
  $('#f_name').addEventListener('change', () => { if (id || kitSame($('#f_name').value)) return; const n = $('#f_name').value; const c = medBy(n) ? 'Leki' : Object.keys(KIT).find(k => KIT[k].includes(n)); if (c) { $('#f_cat').value = c; upd(); } });
  $('#f_where').addEventListener('click', e => { if (e.target.closest('.chip')) $('#f_where_x').value = ''; });
  $('#f_where_x').oninput = () => { if ($('#f_where_x').value) $$('#f_where .chip').forEach(c => c.classList.remove('on')); };
  upd();
};
const kitSame = n => { const k = kNorm(n); return k ? live('stock').find(x => kNorm(x.name) === k) : null; };
// syrop zapisany jako „połowa”, „3/4”… → przelicz na ml przy pierwszym podaniu
function kitFrac(q) {
  q = String(q || '').toLowerCase().trim(); let m;
  if ((m = q.match(/^(\d+)\s*\/\s*(\d+)/))) return +m[1] / +m[2];
  const T = { 'pełne': 1, 'pełny': 1, 'całe': 1, 'cała': 1, 'prawie pełne': .9, 'większość': .8, 'połowa': .5, 'pół': .5, 'mało': .15, 'prawie puste': .1, 'resztka': .1, 'końcówka': .1, 'brak': 0, 'puste': 0 };
  return T[q] != null ? T[q] : null;
}
function kitVolAsk(s, amt) {
  const f = kitFrac(s.qty), g = (s.name.match(/(?:^|[^\/\d])(\d{2,3})\s*ml\b/) || [])[1] || '';
  sheet(`<h2>🧴 ${esc(s.name)}</h2><p class="mut">Stan zapisany jako „${esc(s.qty)}”. Ile ml ma <b>pełne</b> opakowanie? Raz to przeliczę i potem dawki będą się odliczać w ml.</p>
  <input id="vv" type="number" inputmode="decimal" placeholder="np. 100" value="${esc(g)}"><div class="btns" style="margin-top:12px"><button class="b" onclick="closeSheet()">Pomiń</button><span style="flex:1"></span><button class="b pri" id="vvOk">Przelicz</button></div>`);
  $('#vvOk').onclick = () => {
    const v = +$('#vv').value.replace(',', '.'); if (!(v > 0)) return;
    s.vol = v; s.n = Math.max(0, Math.round(v * f - amt)); s.unit = 'ml'; s.qty = ''; put('stock', s); closeSheet(); render();
    toast(s.name + ': zostało ok. ' + s.n + ' ml');
  };
}
function kitAdj(id, d) {
  const s = byId('stock', id), n = Math.max(0, (+s.n || 0) + d); s.n = n; put('stock', s);
  if (d < 0 && kitLow(s)) toast('Kończy się: ' + s.name + ' – 🛒 doda do zakupów');
  render();
}
let KITBAR = null;
const kitBar = () => { KITBAR = !(KITBAR == null ? ST.get('kitBar', false) : KITBAR); ST.set('kitBar', KITBAR); render(); };
pStock = function () {
  const bar = KITBAR == null ? ST.get('kitBar', false) : KITBAR;
  const st = live('stock'), low = st.filter(kitLow), exp = st.filter(s => stockStat(s)[1] < 30);
  let h = `<div class="card hero-s"><div class="row" onclick="kitBar()" style="cursor:pointer"><div class="grow"><div class="mut">${st.length} ${plural(st.length, 'pozycja', 'pozycje', 'pozycji')} · <span style="color:${low.length ? 'var(--bad)' : 'inherit'}">do uzupełnienia: ${low.length}</span> · ważność: ${exp.length ? `<span style="color:var(--warn)">${exp.length} do sprawdzenia</span>` : 'OK'}</div></div><span class="b sm" style="white-space:nowrap;flex:0 0 auto;width:auto;min-width:max-content;padding:8px 14px">${bar ? '▲ Zwiń' : '▼ Opcje'}</span></div>
  <div class="btns" style="${bar ? '' : 'display:none'}"><button class="b pri" onclick="openP({t:'inv'})">📸 Szybki spis</button><button class="b" onclick="scanMed()">📷 Skanuj lek</button><button class="b" onclick="stockEdit()">＋ Dodaj ręcznie</button><button class="b" onclick="openP({t:'kitref'})">📋 Czego brakuje</button><button class="b" onclick="kitExport()">📤 Eksport</button><button class="b" onclick="kitReset()">🧹 Nowa lista</button>${low.length ? `<button class="b" onclick="live('stock').filter(kitLow).forEach(s=>toShop(s.id))">🛒 Braki na zakupy (${low.length})</button>` : ''}</div></div>`;
  const pl = kitPlaces(), wf = kitWhereF.toLowerCase();
  h += `<div class="chips" style="margin-bottom:10px">${[['', 'Wszędzie']].concat(pl.map(p => [p, '🗄 ' + p + ' (' + st.filter(s => (s.where || '').toLowerCase() === p.toLowerCase()).length + ')'])).map(([v, l]) => `<button class="chip${v.toLowerCase() === wf ? ' on' : ''}" onclick="kitWhereF=${esc(JSON.stringify(v))};render()">${esc(l)}</button>`).join('')}</div>`;
  const grps = KIT_GRP.filter(g => st.some(s => kitCat(s) === 'Leki' && (s.grp || 'Inne') === g));
  const F = [['', 'Wszystko'], ['exp', '❗ Po terminie'], ['rx', '℞ Na receptę'], ['low', '🛒 Uzupełnij']];
  h += `<input id="kq" type="search" placeholder="🔍 Szukaj w apteczce (nazwa, na co…)" value="${esc(kitQ)}" oninput="kitQ=this.value;kitSearch()" onfocus="kitHints()" enterkeyhint="search" autocomplete="off" style="margin-bottom:8px"><div id="ks"></div>
  <div class="row" id="kf" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><div class="chips" style="margin:0">${F.map(([v, l]) => `<button class="chip${kitF === v ? ' on' : ''}" onclick="kitF='${v}';render()">${l}</button>`).join('')}</div>
  ${grps.length ? `<select data-ns="1" style="flex:1;min-width:160px" onchange="kitF=this.value;render()"><option value="">💊 Grupa leków…</option>${grps.map(g => `<option value="g:${esc(g)}"${kitF === 'g:' + g ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}</div><div id="kr"></div>`;
  const fOk = s => !kitF || (kitF === 'exp' ? stockStat(s)[1] < 0 : kitF === 'rx' ? s.rx === 'Rx' : kitF === 'low' ? kitLow(s) : kitCat(s) === 'Leki' && 'g:' + (s.grp || 'Inne') === kitF);
  if (!st.filter(s => !wf || (s.where || '').toLowerCase() === wf).length) h += `<div class="card empty">${wf ? 'Pusto w: ' + esc(kitWhereF) + '.' : 'Apteczka jest pusta.'}<br>Zrób zdjęcie opakowania leku – „📷 Skanuj lek” odczyta nazwę i datę ważności.</div>`;
  KIT_CATS.forEach(([c, ic]) => {
    const l = st.filter(s => kitCat(s) === c && fOk(s) && (!wf || (s.where || '').toLowerCase() === wf)).sort((a, b) => (kitLow(b) - kitLow(a)) || (stockStat(a)[1] - stockStat(b)[1]) || a.name.localeCompare(b.name, 'pl'));
    if (!l.length) return;
    if (c === 'Leki') l.sort((a, b) => ((KIT_GRP.indexOf(a.grp || 'Inne') + 99) % 99) - ((KIT_GRP.indexOf(b.grp || 'Inne') + 99) % 99) || a.name.localeCompare(b.name, 'pl'));
    let lastG = null;
    h += `<div class="card"><h2>${ic} ${c} <span class="mut" style="font-weight:500">(${l.length})</span></h2><div class="list">${l.map(s => {
      const gh = c === 'Leki' && l.some(x => x.grp) && (s.grp || 'Inne') !== lastG ? `<div class="grp kg" style="margin-top:8px">${esc(lastG = s.grp || 'Inne')}</div>` : '';
      return gh + kitRow(s, c, wf);
    }).join('')}</div></div>`;
  });
  if (kitQ) setTimeout(kitSearch, 0);
  return h;
};
function kitRow(s, c, wf) {
  const cnt = s.n !== '' && s.n != null;
  const info = s.use || s.adult || s.child || s.avoid;
  return `<div class="it" data-s="${esc([s.name, s.grp, s.use, s.note, s.where].join(' ').toLowerCase())}"><div class="grow" onclick="${info ? 'kitInfo' : 'stockEdit'}('${s.id}')"><b>${esc(s.name)}</b> ${s.rx === 'Rx' ? '<span class="tag" title="na receptę">℞</span>' : ''} ${s.expOk ? stockStat(s)[0] : ''} ${kitLow(s) ? '<span class="tag red">uzupełnij</span>' : ''}<div class="mut">${[kExpTx(s), esc([(!cnt || !kitShows(c, 'n')) && s.qty, !wf && s.where && '📍 ' + s.where].filter(Boolean).join(' · '))].filter(Boolean).join(' · ')}</div></div>
  ${cnt ? `<button class="b sm" onclick="kitAdj('${s.id}',-1)">−</button><b style="min-width:44px;text-align:center">${esc(fmtN(s.n))} <span class="mut" style="font-size:11px">${esc(s.unit || '')}</span></b><button class="b sm" onclick="kitAdj('${s.id}',1)">＋</button>` : ''}<button class="b sm" title="Na zakupy" onclick="toShop('${s.id}')">🛒</button></div>`;
}
PAGES.stock.r = pStock;
let kitQ = '', kitF = '';
// wyszukiwanie bez przerysowania strony (klawiatura zostaje otwarta)
// podpowiedzi pod polem: nazwy leków i dolegliwości pasujące do wpisanych liter, a przy pustym polu ostatnio szukane
const kitShort = n => String(n).replace(/\s*\(.*$/, '').replace(/\s+\d[\d.,]*\s*(mg|g|ml|mcg|µg|%|j\.?m\.?).*$/i, '').trim();
function kitHints() {
  const e = $('#ks'); if (!e) return; const q = kitQ.trim(); let L = [];
  if (!q) L = document.activeElement === $('#kq') ? ST.get('kitLast', []) : [];
  else { const st = live('stock'), n = {}; st.forEach(s => String(s.use || '').split(/[,;.\/()]+/).map(w => w.trim().toLowerCase()).filter(w => w.length > 2 && w.length < 26 && w.split(' ').length < 4).forEach(w => { n[w] = (n[w] || 0) + 1; }));
    const names = [...new Set(srFind(st, q, s => s.name).L.map(s => kitShort(s.name)))].slice(0, 6), uses = Object.keys(n).filter(w => srRank(q, w, '') === 0).sort((a, b) => n[b] - n[a]).slice(0, 4);
    L = names.concat(uses).filter(x => x.toLowerCase() !== q.toLowerCase()); }
  e.innerHTML = L.length ? `<div class="chips" style="margin:0 0 10px">${L.map(x => `<button class="chip" data-w="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
  e.onclick = ev => { const b = ev.target.closest('[data-w]'); if (b) kitPick(b.dataset.w); };
}
function kitPick(w) { kitQ = w; const i = $('#kq'); i.value = w; i.blur(); if (w) kitSave(w); kitSearch(); }
const kitSave = w => { w = w.trim(); if (w.length > 2) ST.set('kitLast', [w].concat(ST.get('kitLast', []).filter(x => x.toLowerCase() !== w.toLowerCase())).slice(0, 8)); };
// lupka/Enter na klawiaturze chowa ją w każdym polu szukania
document.addEventListener('keydown', e => { const i = e.target; if (e.key === 'Enter' && i.tagName === 'INPUT' && i.type === 'search') { e.preventDefault(); if (i.id === 'kq') kitSave(i.value); i.blur(); } });
document.addEventListener('search', e => { if (e.target.id === 'kq' && e.target.value) kitSave(e.target.value); if (e.target.value) e.target.blur(); }, true);

// szuka zawsze w całej apteczce, niezależnie od wybranej szuflady i grupy
function kitSearch() {
  const kr = $('#kr'); if (!kr) return; const q = kitQ.trim(); let e = kr.nextElementSibling;
  while (e) { e.style.display = q ? 'none' : ''; e = e.nextElementSibling; }
  $('#kf').style.display = q ? 'none' : ''; kitHints();
  // podczas szukania pole wędruje na samą górę, żeby klawiatura nie zasłaniała podpowiedzi i wyników
  const up = !!q && !kr.dataset.up; let p = $('#kq').previousElementSibling; while (p) { p.style.display = q ? 'none' : ''; p = p.previousElementSibling; } kr.dataset.up = q ? '1' : ''; if (up) window.scrollTo(0, 0);
  if (!q) { kr.innerHTML = ''; return; }
  const F = srFind(live('stock'), q, s => s.name, s => [s.grp, s.use, s.note, s.where, s.sub].join(' '));
  kr.innerHTML = `<div class="card"><h2>${F.near ? 'Podobne nazwy' : 'Znalezione'} <span class="mut" style="font-weight:500">(${F.L.length})</span></h2>${F.L.length ? `<div class="list">${F.L.slice(0, 60).map(s => kitRow(s, kitCat(s), '')).join('')}</div>` : `<p class="mut">Nie ma „${esc(q)}” w apteczce.</p>`}<button class="b" style="width:100%;margin-top:10px" onclick="kitPick('')">Wyczyść szukanie</button></div>`;
}

// ---------- skaner etykiet (Tesseract, działa bez internetu) ----------
let OCRW = null;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Nie mogę wczytać ' + src)); document.head.appendChild(s); });
async function ocrText(img, prog) {
  if (!window.Tesseract) await loadScript('ocr/tesseract.min.js');
  if (!OCRW) {
    const base = new URL('ocr/', location.href).href;
    OCRW = await Tesseract.createWorker('pol', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base.replace(/\/$/, ''), gzip: true, cacheMethod: 'none', logger: m => prog && prog(m) });
  }
  const r = await OCRW.recognize(img);
  return r.data.text || '';
}
function ocrParse(t) {
  const flat = t.replace(/\s+/g, ' '), low = flat.toLowerCase(), o = {};
  const meds = medsAll().sort((a, b) => b.n.length - a.n.length);
  const fz0 = x => x.toLowerCase().replace(/[l1|!]/g, 'i').replace(/0/g, 'o'), lz = fz0(flat);
  const m = meds.find(x => lz.includes(fz0(x.n))) || meds.find(x => x.n.split(' ')[0].length > 3 && lz.includes(fz0(x.n.split(' ')[0])));
  if (m) o.med = m.n;
  const fz = x => x.toLowerCase().replace(/[l1|!]/g, 'i').replace(/0/g, 'o'), lowz = fz(flat);
  const subs = Array.from(new Set(MEDS0.map(x => x.s).filter(s => s && s.length > 4)));
  const sub = subs.find(s => lowz.includes(fz(s.split(' ')[0]))); if (sub) o.s = sub;
  let c = flat.match(/(\d+(?:[.,]\d+)?)\s*mg\s*\/\s*(\d+(?:[.,]\d+)?)\s*m[lI1i|]/i); if (c) o.conc = c[1] + ' mg / ' + c[2] + ' ml';
  c = flat.match(/co\s*(\d{1,2})(?:\s*(?:-|–|do)\s*(\d{1,2}))?\s*(?:godz|h\b)/i); if (c) { o.gap = +c[1]; o.gapTxt = c[0]; }
  c = flat.match(/(?:nie\s+wi[eę]cej\s+ni[zż]|maksymalnie|maks\.?)\s*(\d{1,2})\s*(?:razy|dawek|dawki|dawk)/i) || flat.match(/(\d{1,2})\s*razy\s*(?:na\s*dob|dziennie|na\s*dzie)/i); if (c) { o.max = +c[1]; o.maxTxt = c[0]; }
  const ex = flat.match(/(?:exp|ex[pр]\.?|ważn\w*(?:\s+do)?|wazn\w*(?:\s+do)?|termin\s+wa[żz]no[śs]ci|data\s+wa[żz]no[śs]ci|u[żz]y[ćc]\s+przed)[\s:.]*?(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/i)
    || flat.match(/(?:exp|ex[pр]\.?|ważn\w*(?:\s+do)?|wazn\w*(?:\s+do)?|termin\s+wa[żz]no[śs]ci|data\s+wa[żz]no[śs]ci|u[żz]y[ćc]\s+przed)[\s:.]*?(\d{1,2})[.\/-](\d{2,4})\b/i)
    || flat.match(/(?:exp|ex[pр]\.?|ważn\w*(?:\s+do)?|wazn\w*(?:\s+do)?|termin\s+wa[żz]no[śs]ci)[\s:.]*?(20\d{2})[.\/-](\d{1,2})/i);
  if (ex) {
    let y, m, d = 0;
    if (ex.length === 4 && ex[3]) { d = +ex[1]; m = +ex[2]; y = +ex[3]; } else if (+ex[1] > 1900) { y = +ex[1]; m = +ex[2]; } else { m = +ex[1]; y = +ex[2]; }
    if (y < 100) y += 2000;
    if (m >= 1 && m <= 12 && y >= 2000 && y < 2100) { const last = new Date(y, m, 0).getDate(); o.exp = y + '-' + pad(m) + '-' + pad(d && d <= last ? d : last); o.expTxt = ex[0]; }
  }
  o.lines = t.split('\n').map(x => x.trim()).filter(x => x.length > 3 && /(\d\s*(ml|mg|kg|lat|mies|godz|razy|tabl|kaps|kropl))/i.test(x)).slice(0, 14);
  return o;
}
async function scanLabel() {
  const fs = await pickFiles('image/*', false); if (!fs.length) return;
  let img; try { img = (await imgPrep(fs[0])).full; } catch (e) { toast('Nie udało się wczytać zdjęcia'); return; }
  sheet(`<h2>📷 Czytam etykietę…</h2><img src="${img}" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px" alt=""><div class="bar" style="margin:12px 0"><i id="ocrBar" style="width:3%"></i></div><div class="mut" id="ocrMsg">Pierwsze uruchomienie trwa dłużej (ładuję słownik języka polskiego).</div>`);
  let txt;
  try { txt = await ocrText(img, m => { if (m.progress != null && $('#ocrBar')) { $('#ocrBar').style.width = Math.max(3, Math.round(m.progress * 100)) + '%'; $('#ocrMsg').textContent = ({ 'loading tesseract core': 'Ładuję silnik…', 'loading language traineddata': 'Ładuję słownik…', 'initializing api': 'Przygotowuję…', 'recognizing text': 'Rozpoznaję tekst…' })[m.status] || m.status; } }); }
  catch (e) { sheet(`<h2>Skaner</h2><div class="warn bad">Nie udało się uruchomić skanera: ${esc(e.message || e)}</div><div class="btns"><button class="b" onclick="closeSheet()">Zamknij</button></div>`); return; }
  const o = ocrParse(txt), ms = medsAll();
  sheet(`<h2>📷 Z etykiety</h2><div class="warn">Sprawdź z ulotką lub zaleceniem lekarza – skaner może pomylić cyfry. Nic nie zapisze się bez Twojego „Zapisz”.</div>
  <label>Lek<select id="o_med"><option value="">＋ nowy lek…</option>${opt(ms.map(m => m.n), o.med || '')}</select></label><input id="o_new" placeholder="Nazwa nowego leku" style="display:${o.med ? 'none' : 'block'}">
  <label>Substancja<input id="o_s" value="${esc(o.s || '')}"></label>
  <label>Stężenie<input id="o_conc" value="${esc(o.conc || '')}" placeholder="np. 100 mg / 5 ml"></label>
  <div class="grid2"><label>Odstęp (h)${o.gapTxt ? ` <span class="mut">„${esc(o.gapTxt)}”</span>` : ''}<input id="o_gap" inputmode="decimal" value="${esc(o.gap || '')}"></label><label>Maks. na dobę${o.maxTxt ? ` <span class="mut">„${esc(o.maxTxt)}”</span>` : ''}<input id="o_max" inputmode="decimal" value="${esc(o.max || '')}"></label></div>
  ${o.lines.length ? `<div class="lab">Fragmenty o dawkowaniu</div><div class="card" style="font-size:13px;white-space:pre-wrap;margin:4px 0">${esc(o.lines.join('\n'))}</div><label class="row" style="margin:8px 0"><input type="checkbox" id="o_keep" checked> Zapisz te fragmenty w uwagach leku</label>` : ''}
  <details><summary class="mut">Cały rozpoznany tekst</summary><textarea rows="8" readonly>${esc(txt)}</textarea></details>
  <div class="btns" style="margin-top:12px"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="o_ok">Zapisz do leku</button></div>`);
  $('#o_med').onchange = () => { $('#o_new').style.display = $('#o_med').value ? 'none' : 'block'; };
  $('#o_ok').onclick = () => {
    const name = $('#o_med').value || $('#o_new').value.trim(); if (!name) { toast('Wybierz lub wpisz lek'); return; }
    const base = medBy(name) || { n: name, g: 'Inne', mu: 'ml' }, ex = live('meds').find(x => x.n.toLowerCase() === name.toLowerCase());
    const v = { n: base.n, s: $('#o_s').value.trim() || base.s || '', f: base.f || '', g: base.g || 'Inne', mu: base.mu || 'ml', conc: $('#o_conc').value.trim() || base.conc || '', gap: num($('#o_gap').value), max: num($('#o_max').value), hide: 0 };
    if ($('#o_keep') && $('#o_keep').checked) v.note = ((ex && ex.note) || base.note || '') + ((ex && ex.note) || base.note ? '\n' : '') + 'Z etykiety (' + fmtD(today()) + '):\n' + o.lines.join('\n');
    put('meds', Object.assign(ex || {}, v)); closeSheet(); render(); toast('Zapisano: ' + base.n);
  };
}
// skanowanie opakowania → apteczka (szuflada, data ważności) + opcjonalnie baza leków
async function scanMed() {
  const fs = await pickFiles('image/*', false); if (!fs.length) return;
  let img; try { img = (await imgPrep(fs[0])).full; } catch (e) { toast('Nie udało się wczytać zdjęcia'); return; }
  sheet(`<h2>📷 Czytam opakowanie…</h2><img src="${img}" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px" alt=""><div class="bar" style="margin:12px 0"><i id="ocrBar" style="width:3%"></i></div><div class="mut" id="ocrMsg">Pierwsze uruchomienie trwa dłużej.</div>`);
  let txt;
  try { txt = await ocrText(img, m => { if (m.progress != null && $('#ocrBar')) $('#ocrBar').style.width = Math.max(3, Math.round(m.progress * 100)) + '%'; }); }
  catch (e) { sheet(`<h2>Skaner</h2><div class="warn bad">Nie udało się uruchomić skanera: ${esc(e.message || e)}</div><div class="btns"><button class="b" onclick="closeSheet()">Zamknij</button></div>`); return; }
  const o = ocrParse(txt), ms = medsAll(), where = kitWhereF || S.lastDrawer || KIT_PLACES[0];
  sheet(`<h2>💊 Do apteczki</h2><div class="warn">Sprawdź odczyt – skaner może pomylić litery i cyfry.</div>
  <label>Lek<select id="m_med"><option value="">＋ inny / nowy…</option>${opt(ms.map(m => m.n), o.med || '')}</select></label><input id="m_new" placeholder="Nazwa leku" style="display:${o.med ? 'none' : 'block'}">
  <div class="lab">Gdzie leży</div><div class="chips" id="m_where" data-multi="0">${kitPlaces().map(p => `<button type="button" class="chip${p === where ? ' on' : ''}" data-v="${esc(p)}">🗄 ${esc(p)}</button>`).join('')}</div>
  <div class="grid2"><label>Ważne do${o.expTxt ? ` <span class="mut">„${esc(o.expTxt)}”</span>` : ''}<input id="m_exp" type="date" value="${esc(o.exp || '')}"></label><label>Opakowań<input id="m_n" inputmode="numeric" value="1"></label></div>
  <label class="row" style="margin:10px 0;color:var(--tx)"><input type="checkbox" id="m_base"${o.conc || o.gap || o.max ? ' checked' : ''}> Zapisz też w bazie leków: ${esc([o.conc, o.gap && 'co ' + o.gap + ' h', o.max && 'max ' + o.max + '/dobę'].filter(Boolean).join(', ') || 'nazwa i fragmenty ulotki')}</label>
  <details><summary class="mut">Rozpoznany tekst</summary><textarea rows="7" readonly>${esc(txt)}</textarea></details>
  <div class="btns" style="margin-top:12px"><button class="b" onclick="closeSheet();scanMed()">↺ Zdjęcie jeszcze raz</button><span style="flex:1"></span><button class="b pri" id="m_ok">Dodaj do apteczki</button></div>`);
  $('#m_med').onchange = () => { $('#m_new').style.display = $('#m_med').value ? 'none' : 'block'; };
  $('#m_ok').onclick = () => {
    const name = $('#m_med').value || $('#m_new').value.trim(); if (!name) { toast('Wybierz lub wpisz lek'); return; }
    const w = ($('#m_where .chip.on') || {}).dataset; S.lastDrawer = w ? w.v : ''; saveAll();
    put('stock', { name, cat: 'Leki', where: S.lastDrawer, exp: $('#m_exp').value, n: Math.max(1, Math.round(+$('#m_n').value || 1)), unit: 'op.', min: 0, qty: '' });
    if ($('#m_base').checked) {
      const base = medBy(name) || { n: name, g: 'Inne', mu: 'ml' }, ex = live('meds').find(x => x.n.toLowerCase() === name.toLowerCase());
      const v = { n: base.n, s: base.s || o.s || '', f: base.f || '', g: base.g || 'Inne', mu: base.mu || 'ml', conc: base.conc || o.conc || '', gap: base.gap || o.gap || '', max: base.max || o.max || '', hide: 0 };
      if (o.lines.length && !(ex && /Z etykiety/.test(ex.note || ''))) v.note = ((ex && ex.note) || '') + ((ex && ex.note) ? '\n' : '') + 'Z etykiety (' + fmtD(today()) + '):\n' + o.lines.join('\n');
      put('meds', Object.assign(ex || {}, v));
    }
    closeSheet(); kitWhereF = S.lastDrawer; render(); toast('Dodano: ' + name + ' → ' + S.lastDrawer);
  };
}
// ---------- lista wzorcowa: co powinno być w apteczce i czego brakuje ----------
const kitRefDefault = () => Object.keys(KIT).flatMap(c => KIT[c].map(n => ({ c, n })));
const kitRef = () => { const f = fam(); return Array.isArray(f.kitRef) && f.kitRef.length ? f.kitRef : kitRefDefault(); };
const kNorm = x => String(x || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-ząćęłńóśźż0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function kitHave(n) { const r = kNorm(n), w = r.split(' ')[0]; return live('stock').filter(s => { const k = kNorm(s.name); return k === r || k.includes(r) || r.includes(k) || (w.length > 4 && k.split(' ')[0] === w); }); }
function kitRefPage() {
  const ref = kitRef(), miss = ref.filter(x => !kitHave(x.n).length);
  let h = `<div class="card"><div class="row"><div class="grow"><b style="font-size:18px">Czego brakuje</b><div class="mut">Brakuje ${miss.length} z ${ref.length} pozycji listy wzorcowej</div></div><b style="font-size:24px;color:${miss.length ? 'var(--bad)' : 'var(--pri)'}">${ref.length ? Math.round((ref.length - miss.length) / ref.length * 100) : 100}%</b></div>
  <div class="pbar"><i style="width:${ref.length ? (ref.length - miss.length) / ref.length * 100 : 100}%"></i></div>
  <div class="btns">${miss.length ? `<button class="b pri" onclick="kitMissShop()">🛒 Braki na zakupy (${miss.length})</button>` : ''}<button class="b" onclick="kitRefEdit()">✏️ Wczytaj / edytuj listę</button></div></div>`;
  const cats = []; ref.forEach(x => { if (!cats.includes(x.c)) cats.push(x.c); });
  cats.forEach(c => {
    h += `<div class="card"><h2>${esc(c)}</h2><div class="list">${ref.filter(x => x.c === c).map(x => { const hv = kitHave(x.n); return `<div class="it ${hv.length ? '' : ''}"><span style="font-size:18px">${hv.length ? '✅' : '❌'}</span><div class="grow"><b>${esc(x.n)}</b>${hv.length ? `<div class="mut">${esc([...new Set(hv.map(s => (kNorm(s.name).includes(kNorm(x.n)) ? '' : s.name + ' – ') + (s.where || 'bez miejsca') + (s.exp ? ', do ' + fmtD(s.exp) : '')))].join(' · '))}</div>` : ''}</div>${hv.length ? '' : `<button class="b sm" onclick="stockEdit(null,{name:${esc(JSON.stringify(x.n))},cat:${esc(JSON.stringify(KIT_CATS.some(k => k[0] === x.c) ? x.c : 'Inne'))}})">＋</button><button class="b sm" onclick="kitRefShop(${esc(JSON.stringify(x.n))})">🛒</button>`}</div>`; }).join('')}</div></div>`;
  });
  return h;
}
function kitRefShop(n) { if (live('shop').some(x => !x.done && x.name.toLowerCase() === n.toLowerCase())) { toast('Już jest na liście zakupów'); return; } put('shop', { name: n, qty: '', shop: 'Apteka', cat: 'Apteka', done: 0 }); toast('Na zakupy: ' + n); }
function kitMissShop() { const m = kitRef().filter(x => !kitHave(x.n).length); m.forEach(x => { if (!live('shop').some(y => !y.done && y.name.toLowerCase() === x.n.toLowerCase())) put('shop', { name: x.n, qty: '', shop: 'Apteka', cat: 'Apteka', done: 0 }); }); toast('Na zakupy: ' + m.length); }
function kitRefEdit() {
  const ref = kitRef(); let c = '', t = '';
  ref.forEach(x => { if (x.c !== c) { c = x.c; t += (t ? '\n' : '') + c + ':\n'; } t += x.n + '\n'; });
  sheet(`<h2>📋 Lista wzorcowa apteczki</h2><p class="mut">Jedna rzecz w linii. Linia zakończona dwukropkiem to kategoria (np. „Opatrunki:”). Możesz wkleić własną listę albo listę, którą przygotuję.</p><textarea id="kr" rows="16">${esc(t)}</textarea>
  <div class="btns" style="margin-top:12px"><button class="b" id="krDef">Przywróć domyślną</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="krOk">Zapisz</button></div>`);
  $('#krDef').onclick = () => { const f = fam(); f.kitRef = []; put('family', f); closeSheet(); render(); };
  $('#krOk').onclick = () => {
    let cat = 'Inne'; const L = [];
    $('#kr').value.split('\n').map(x => x.replace(/^[-•*\s]+/, '').trim()).filter(Boolean).forEach(l => { if (/:$/.test(l)) cat = l.slice(0, -1).trim(); else L.push({ c: cat, n: l }); });
    if (!L.length) { toast('Lista jest pusta'); return; }
    const f = fam(); f.kitRef = L; put('family', f); closeSheet(); render(); toast('Zapisano listę: ' + L.length + ' pozycji');
  };
}
PAGES.kitref = { r: kitRefPage, title: () => 'Czego brakuje' };

// ---------- eksport apteczki z podziałem na szuflady ----------
function kitExportText(dates) {
  const st = live('stock'), places = kitPlaces().concat(st.some(s => !s.where) ? [''] : []);
  const L = ['Apteczka domowa – ' + fmtD(today())];
  places.forEach(p => {
    const l = st.filter(s => (s.where || '') === p).sort((a, b) => kitCat(a).localeCompare(kitCat(b)) || a.name.localeCompare(b.name, 'pl'));
    if (!l.length) return;
    L.push('', '🗄 ' + (p || 'Bez miejsca') + ' (' + l.length + ')');
    l.forEach(s => L.push('- ' + s.name + (s.n !== '' && s.n != null ? ' – ' + fmtN(s.n) + ' ' + (s.unit || '') : s.qty ? ' – ' + s.qty : '') + (dates && s.exp ? ' – ważne do ' + fmtD(s.exp) + (stockStat(s)[1] < 0 ? ' (PRZETERMINOWANE)' : stockStat(s)[1] < 30 ? ' (kończy się)' : '') : '') + ' [' + kitCat(s) + ']'));
  });
  const miss = kitRef().filter(x => !kitHave(x.n).length);
  if (miss.length) L.push('', '❌ Brakuje (wg listy wzorcowej):', ...miss.map(x => '- ' + x.n));
  return L.join('\n');
}
function kitExport() {
  sheet(`<h2>📤 Eksport apteczki</h2><label class="row" style="margin:6px 0 10px;color:var(--tx)"><input type="checkbox" id="ke" checked> Z datami ważności</label><textarea id="kt" rows="14" readonly></textarea>
  <div class="btns" style="margin-top:12px"><button class="b" id="kc">📋 Kopiuj</button><button class="b" id="kp">🖨 Drukuj</button><span style="flex:1"></span><button class="b pri" id="ks">📤 Udostępnij</button></div>`);
  const upd = () => { $('#kt').value = kitExportText($('#ke').checked); };
  $('#ke').onchange = upd; upd();
  $('#kc').onclick = () => { $('#kt').select(); try { document.execCommand('copy'); if (navigator.clipboard) navigator.clipboard.writeText($('#kt').value).catch(() => { }); } catch (e) { } toast('Skopiowano'); };
  $('#ks').onclick = () => shareText('Apteczka', $('#kt').value);
  $('#kp').onclick = () => printHtml(`<!doctype html><meta charset="utf-8"><style>${PRINT_CSS}</style><pre style="font:14px/1.5 system-ui;white-space:pre-wrap">${esc($('#kt').value)}</pre>`, 'Apteczka');
}

// przycisk skanera w bazie leków
const pMedBase2 = pMedBase;
pMedBase = function () { return pMedBase2().replace('<button class="b pri" onclick="medEdit()">＋ Własny lek</button>', '<button class="b pri" onclick="medEdit()">＋ Własny lek</button><button class="b" onclick="scanLabel()">📷 Skanuj etykietę</button>'); };
PAGES.medbase.r = pMedBase;

// ---------- szybki spis: zdjęcie + dyktowany opis → PDF / import gotowej listy ----------
let INV = null;
const invLoad = () => { if (INV) return INV; try { INV = JSON.parse((N ? N.load('inv') : localStorage.getItem('rd_inv')) || '[]') || []; } catch (e) { INV = []; } return INV; };
const invSave = () => { try { const v = JSON.stringify(INV); if (N) N.save('inv', v); else localStorage.setItem('rd_inv', v); } catch (e) { toast('Brak miejsca w pamięci telefonu'); } };
let speechCb = null;
window.speechRes = t => { const cb = speechCb; speechCb = null; if (cb) cb(t); };
function dictate(el) {
  const add = t => { if (t) { el.value = (el.value ? el.value.trim() + ' ' : '') + t; el.dispatchEvent(new Event('input')); } };
  if (N && N.speech) { speechCb = t => { if (t === null) toast('Brak rozpoznawania mowy – użyj 🎤 na klawiaturze'); else add(t); }; N.speech('Nazwa, ilość, data ważności'); return; }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { el.focus(); toast('Naciśnij 🎤 na klawiaturze'); return; }
  const r = new R(); r.lang = 'pl-PL'; r.interimResults = false; r.onresult = e => add(e.results[0][0].transcript); r.onerror = () => { el.focus(); toast('Naciśnij 🎤 na klawiaturze'); }; r.start(); toast('Mów…');
}
let invDrawer = '';
const invPlaces = () => { const o = kitPlaces(); invLoad().forEach(x => { if (x.where && !o.includes(x.where)) o.push(x.where); }); if (invDrawer && !o.includes(invDrawer)) o.push(invDrawer); return o; };
function invNewPlace() {
  sheet(`<h2>＋ Nowe miejsce</h2><input id="np" placeholder="np. Szafka – suplementy"><div class="btns" style="margin-top:12px"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="npOk">Dodaj</button></div>`);
  setTimeout(() => { const e = $('#np'); if (e) e.focus(); }, 100);
  $('#npOk').onclick = () => { const n = $('#np').value.trim(); if (!n) return; invDrawer = n; closeSheet(); render(); };
}
function invClearPlace(p) {
  const l = invLoad().filter(x => x.where === p); if (!l.length) return;
  if (!confirm('Usunąć ' + l.length + ' zdjęć z miejsca „' + p + '”? (Apteczka zostaje bez zmian)')) return;
  l.forEach(x => blobDel('inv' + x.id)); INV = invLoad().filter(x => x.where !== p); invSave(); render();
}
function invPage() {
  const L = invLoad(), pl = invPlaces(); if (!invDrawer) invDrawer = S.lastDrawer || pl[0];
  const cur = L.filter(x => x.where === invDrawer).length;
  let h = `<div class="card hero-s"><b style="font-size:18px">📸 Szybki spis apteczki</b><div class="mut">Wybierz szufladę → zdjęcie → podyktuj „nazwa, ilość, data”. Na koniec zrób PDF i wyślij go do Claude – dostaniesz gotową listę do wczytania.</div>
  <div class="chips" style="margin:10px 0">${pl.map(p => `<span class="chip ${p === invDrawer ? 'on' : ''}" onclick="invDrawer=${esc(JSON.stringify(p))};render()">${esc(p)} (${L.filter(x => x.where === p).length})</span>`).join('')}<span class="chip" onclick="invNewPlace()">＋ Nowe miejsce</span></div>
  <div class="btns"><button class="b pri" style="font-size:17px;padding:14px 20px" onclick="invShot()">📷 Zdjęcie → ${esc(invDrawer)}</button></div>
  <div class="btns">${cur ? `<button class="b" onclick="invPdf(invDrawer)">📄 PDF: ${esc(invDrawer)} (${cur})</button>` : ''}${L.length > cur ? `<button class="b" onclick="invPdf()">📄 PDF: wszystko (${L.length})</button>` : ''}${cur ? `<button class="b" onclick="invClearPlace(invDrawer)">🗑 Wyczyść: ${esc(invDrawer)}</button>` : ''}<button class="b" onclick="invImport()">📥 Wczytaj gotową listę</button>${L.length ? `<button class="b" onclick="invClear()">🗑 Wyczyść spis</button>` : ''}</div></div>`;
  pl.concat(L.some(x => !pl.includes(x.where)) ? [''] : []).forEach(p => {
    const l = L.filter(x => p ? x.where === p : !pl.includes(x.where)); if (!l.length) return;
    h += `<div class="card"><h2>🗄 ${esc(p || 'Inne')} (${l.length})</h2><div class="list">${l.map(x => `<div class="it" onclick="invEdit('${x.id}')"><img src="${x.th}" style="width:56px;height:56px;object-fit:cover;border-radius:10px" alt=""><div class="grow">${x.txt ? esc(x.txt) : '<span class="mut">bez opisu</span>'}</div></div>`).join('')}</div></div>`;
  });
  return h;
}
PAGES.inv = { r: invPage, title: () => 'Szybki spis' };
async function invShot() {
  const fs = await pickFiles('image/*', false, true); if (!fs.length) return;
  let im; try { im = await imgPrep(fs[0]); } catch (e) { toast('Nie udało się wczytać zdjęcia'); return; }
  const c = document.createElement('canvas'), i = new Image(); await new Promise(r => { i.onload = r; i.src = im.full; });
  const k = Math.min(1, 900 / Math.max(i.width, i.height)); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  const x = { id: uid(), where: invDrawer, txt: '', th: im.th, t: Date.now() };
  blobSet('inv' + x.id, c.toDataURL('image/jpeg', 0.7)); invLoad().push(x); invSave(); S.lastDrawer = invDrawer; saveAll();
  invEdit(x.id, true);
}
function invEdit(id, fresh) {
  const x = invLoad().find(y => y.id === id); if (!x) return;
  sheet(`<h2>${esc(x.where)}</h2><img src="${blobGet('inv' + x.id) || x.th}" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px" alt="">
  <div class="row" style="margin-top:10px;gap:8px"><textarea id="iv" rows="3" class="grow" placeholder="np. Apap dla dzieci, 2 opakowania, ważny do 05.2027">${esc(x.txt)}</textarea><button class="b pri" id="ivMic" style="font-size:24px;padding:12px 16px">🎤</button></div>
  <div class="btns" style="margin-top:12px"><button class="b" id="ivDel">🗑</button><span style="flex:1"></span><button class="b" id="ivOk">Zapisz</button><button class="b pri" id="ivNext">Zapisz i następne 📷</button></div>`);
  const sv = () => { x.txt = $('#iv').value.trim(); invSave(); };
  $('#ivMic').onclick = () => dictate($('#iv'));
  $('#ivOk').onclick = () => { sv(); closeSheet(); render(); };
  $('#ivNext').onclick = () => { sv(); closeSheet(); render(); invShot(); };
  $('#ivDel').onclick = () => { INV = invLoad().filter(y => y.id !== id); blobDel('inv' + id); invSave(); closeSheet(); render(); };
  if (fresh) setTimeout(() => dictate($('#iv')), 300);
}
function invPdf(only) {
  const L = invLoad().filter(x => !only || x.where === only), pl = invPlaces(); let h = '', n = 0;
  pl.concat(['']).forEach(p => {
    const l = L.filter(x => p ? x.where === p : !pl.includes(x.where)); if (!l.length) return;
    h += `<h3>🗄 ${esc(p || 'Inne')} (${l.length})</h3><div class="g">` + l.map(x => `<div class="c"><img src="${blobGet('inv' + x.id) || x.th}"><div><b>#${++n} · ${esc(x.where || '')}</b><br>${esc(x.txt || '(bez opisu)')}</div></div>`).join('') + '</div>';
  });
  printHtml(`<!doctype html><meta charset="utf-8"><style>${PRINT_CSS}.g{display:flex;flex-wrap:wrap;gap:8px}.c{width:calc(50% - 6px);border:1px solid #ccc;border-radius:6px;padding:6px;box-sizing:border-box;break-inside:avoid;page-break-inside:avoid}.c img{width:100%;max-height:300px;object-fit:contain}h3{break-before:auto}</style><h2>Spis apteczki – ${esc(fmtD(today()))}</h2>${h}`, 'Spis apteczki');
}
function invClear() {
  if (!confirm('Usunąć wszystkie zdjęcia ze spisu? (Apteczka zostaje bez zmian)')) return;
  invLoad().forEach(x => blobDel('inv' + x.id)); INV = []; invSave(); render();
}
// format: "Szuflada 1:" potem linie "Nazwa; ilość; data; kategoria" (ilość/data/kategoria opcjonalne)
function invParseDate(d) {
  d = (d || '').trim(); let m;
  if ((m = d.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/))) return m[3] ? d : m[1] + '-' + m[2] + '-' + String(new Date(+m[1], +m[2], 0).getDate()).padStart(2, '0');
  if ((m = d.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  if ((m = d.match(/^(\d{4})$/))) return m[1] + '-12-31';
  if ((m = d.match(/^(\d{1,2})[./](\d{4})$/))) return m[2] + '-' + m[1].padStart(2, '0') + '-' + String(new Date(+m[2], +m[1], 0).getDate()).padStart(2, '0');
  return '';
}
// tabela z Arkusza Google (wklejona albo plik CSV/TSV) – nagłówki po polsku, puste komórki pomijane
const KIT_COLS = [['name', /^nazwa/], ['cat', /^rodzaj|^kategoria/], ['grp', /^grupa/], ['where', /^szuflada|^miejsce|^gdzie/], ['n', /^ilo/], ['unit', /^jedn/], ['qty', /^stan|zosta/], ['exp', /^wa[żz]n|^data/], ['expOk', /^ignoruj/], ['rx', /^recept|^dost[ęe]p/], ['use', /^na co/], ['adult', /^doro/], ['child', /^dzieci/], ['kg', /kg/], ['avoid', /łącz|lacz|interak/], ['note', /^uwag/]];
function kitRows(t) {
  const d = (t.split('\n')[0].match(/\t/) ? '\t' : t.split('\n')[0].split(';').length > t.split('\n')[0].split(',').length ? ';' : ','), R = []; let row = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"' && c === '') q = true; else if (ch === d) { row.push(c); c = ''; } else if (ch === '\n') { row.push(c); R.push(row); row = []; c = ''; } else if (ch !== '\r') c += ch;
  }
  row.push(c); R.push(row); return R.filter(r => r.some(x => x.trim()));
}
function kitTable(t) {
  const rows = kitRows(t), hd = rows.shift().map(h => h.trim().toLowerCase()), map = hd.map(h => (KIT_COLS.find(([, re]) => re.test(h)) || [])[0]);
  return rows.map(r => {
    const o = { min: 0, qty: '', n: '' };
    r.forEach((v, i) => { v = v.trim(); const k = map[i]; if (!k || !v) return; o[k] = v; });
    if (!o.name) return null;
    if (o.n !== '') { const x = +String(o.n).replace(',', '.'); if (isNaN(x)) { o.qty = o.qty || o.n; o.n = ''; } else o.n = x; }
    if (o.exp) o.exp = invParseDate(o.exp);
    o.expOk = /^(1|tak|x|true|✓)$/i.test(o.expOk || '') ? 1 : 0;
    if (o.cat && !KIT_CATS.some(k => k[0] === o.cat)) o.cat = 'Inne';
    return o;
  }).filter(Boolean);
}
// jednym stukiem: kasuje apteczkę i zdjęcia spisu, potem otwiera wczytywanie nowej listy
function kitReset() {
  const n = live('stock').length, p = invLoad().length;
  if (!confirm('Wyczyścić apteczkę (' + n + ' poz.)' + (p ? ' i zdjęcia spisu (' + p + ')' : '') + ', a potem wczytać nową listę?\nZmiana trafi też do telefonu żony.')) return;
  invLoad().forEach(x => blobDel('inv' + x.id)); INV = []; invSave();
  live('stock').forEach(s => del('stock', s.id)); render(); invImport();
}
function invImport() {
  sheet(`<h2>📥 Wczytaj gotową listę</h2><p class="mut">Wklej tabelę skopiowaną z Arkusza Google (razem z nagłówkami) albo wybierz plik CSV (Arkusz → Plik → Pobierz → CSV). Działa też prosty format: „Szuflada 1:”, potem „Nazwa; ilość; jednostka; data; kategoria”.</p><textarea id="ii" rows="14" placeholder="Szuflada 1:&#10;Apap dla dzieci; 2; op.; 2027-05; Leki&#10;Sól fizjologiczna (ampułki); 30; szt.; ; Płyny i środki"></textarea>
  <div style="margin:10px 0"><label class="row" style="color:var(--tx)"><input type="radio" name="iiM" value="place" checked> Zastąp tylko miejsca, które są na liście (reszta apteczki zostaje)</label>
  <label class="row" style="color:var(--tx)"><input type="radio" name="iiM" value="all"> Zastąp całą apteczkę</label>
  <label class="row" style="color:var(--tx)"><input type="radio" name="iiM" value="add"> Tylko dodaj (nic nie usuwaj)</label></div>
  <div class="btns"><button class="b" id="iiF">📂 Z pliku</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="iiOk">Wczytaj</button></div>`);
  $('#iiF').onclick = async () => { const fs = await pickFiles('.csv,.tsv,.txt,.json,text/csv,text/plain,application/json', false); if (fs.length) $('#ii').value = await fs[0].text(); };
  $('#iiOk').onclick = () => {
    let where = '', cnt = 0; let R = [];
    const raw = $('#ii').value.trim();
    const H = raw.split('\n')[0];
    if (/nazwa/i.test(H) && /[\t;,]/.test(H)) {
      R = kitTable(raw); if (!R.length) { toast('Nie znalazłem pozycji w tabeli'); return; }
    } else if (/^[\[{]/.test(raw)) {
      let J; try { J = JSON.parse(raw); } catch (e) { toast('Błąd w pliku JSON'); return; }
      const F = ['name', 'cat', 'grp', 'where', 'n', 'unit', 'qty', 'min', 'exp', 'expOk', 'use', 'adult', 'child', 'kg', 'avoid', 'rx', 'note'];
      R = (Array.isArray(J) ? J : J.items || []).filter(x => x && x.name).map(x => { const o = { min: 0, qty: '' }; F.forEach(k => { if (x[k] != null && x[k] !== '') o[k] = x[k]; }); if (o.exp) o.exp = invParseDate(String(o.exp)) || ''; if (o.n == null) o.n = ''; return o; });
    } else $('#ii').value.split('\n').map(l => l.replace(/^[-•*\s]+/, '').trim()).filter(Boolean).forEach(l => {
      if (/:$/.test(l) && !l.includes(';')) { where = l.slice(0, -1).trim(); return; }
      const [name, n, unit, exp, cat] = l.split(';').map(x => (x || '').trim()); if (!name) return;
      R.push({ name, where, n: n === '' || n == null || isNaN(+n.replace(',', '.')) ? 1 : +n.replace(',', '.'), unit: unit || 'szt.', exp: invParseDate(exp), cat: KIT_CATS.some(k => k[0] === cat) ? cat : '', min: 0, qty: '' });
    });
    if (!R.length) { toast('Nie znalazłem żadnych pozycji'); return; }
    const mode = ($('#sheet input[name=iiM]:checked') || {}).value || 'place', places = [...new Set(R.map(r => (r.where || '').toLowerCase()))];
    const gone = mode === 'all' ? live('stock') : mode === 'place' ? live('stock').filter(s => places.includes((s.where || '').toLowerCase())) : [];
    if (!confirm('Wczytać ' + R.length + ' pozycji' + (gone.length ? ' i usunąć ' + gone.length + ' starych' + (mode === 'place' ? ' z: ' + places.map(p => p || 'bez miejsca').join(', ') : '') : '') + '?')) return;
    gone.forEach(s => del('stock', s.id));
    R.forEach(r => { if (!r.cat) delete r.cat; put('stock', r); cnt++; });
    closeSheet(); render(); toast('Wczytano: ' + cnt + ' – wróć do apteczki');
  };
}

// data ważności raz: czerwona po terminie, pomarańczowa gdy zostało < 30 dni
function kExpTx(s) {
  if (!s.exp) return '';
  const d = stockStat(s)[1], t = 'ważne do ' + fmtD(s.exp);
  if (s.expOk) return esc(t);
  if (d < 0) return `<span style="color:var(--bad);font-weight:700">❗ ${esc(t)}</span>`;
  if (d < 30) return `<span style="color:var(--warn);font-weight:700">${esc(t)} (${Math.max(0, Math.round(d))} dni)</span>`;
  return esc(t);
}

// lista wzorcowa: ogólne pozycje („lek przeciwbólowy dla dorosłych”) zaliczają konkretne leki (Ibuprom, Apap…) po grupie i substancji
const kitHave0 = kitHave;
const KIT_KIDRX = /dziec|junior|kids|baby|niemowl|zawiesin|syrop|czopk|mg\/ ?5 ?ml|mg\/ml/;
const KIT_GEN = [
  [/lokomocyj/, '', /aviomarin|dimenhydrynat|lokomocyj|travel|cinnarizin|nausea|torbiel/],
  [/do uszu/, '', /uszu|otinum|otipax|cerumen|ear/],
  [/nawilzaj|przemywania oczu/, '', /hylo|sztuczne lzy|nawilz|sol fizjolog|nacl|oczu.*nawil|lumi/],
  [/przeciwgoraczk|przeciwbol|bol|goraczk/, 'Gorączka i ból', /paracetamol|apap|ibuprom|ibuprofen|ibufen|nurofen|ibutrixen|panadol|calpol|pedicetamol|efferalgan|ketonal|ketoprofen|nimesil|nimesulid|diclac|diklofenak|pyralgin|metamizol|aspiryn|polopiryn|etopiryn|naproksen|aleve|solpadeine|gripex/],
  [/przeciwhistamin|alergi|uczulen/, 'Alergia', /aerius|desloratadyn|zyrtec|cetyryzyn|loratadyn|claritine|fenistil|dimetynden|allertec|amertil|xyzal|lewocetyryzyn|hitaxa|bilastyn|clatra|rupafin|flonidan/],
  [/biegunk/, 'Brzuch i trawienie', /stoperan|loperamid|smecta|diosmektyt|enterol|dicoflor|lakcid|trilac|carbo|wegiel|nifuroksazyd|endiex|orsalit|elektrolit/],
  [/zaparc|przeczysz/, 'Brzuch i trawienie', /laktuloz|duphalac|xenna|forlax|makrogol|glicerol|czopki glicerynowe|bisakodyl/],
  [/zgag|nadkwas|wzdec|niestraw/, 'Brzuch i trawienie', /rennie|manti|gaviscon|ranigast|controloc|polprazol|espumisan|simetykon|infacol|debridat|no-?spa|drotaweryn/],
  [/nos|katar|zatok/, 'Nos i zatoki', /otrivin|xylometazol|nasivin|oksymetazol|sudafed|afrin|tribiotic|marimer|sterimar|sol fizjolog|nacl|aqua maris/],
  [/kaszel|gardl/, 'Kaszel i gardło', /herbapect|herbion|flavamed|ambroksol|mucosolvan|levopront|contril|butamirat|sinecod|strepsils|tantum|chlorchinaldin|neo-?angin|orofar|argentin|isla|thymi|prospan|maxipulmon/],
  [/oparzen/, 'Skóra, rany i oparzenia', /panthenol|bepanthen|dexpanthenol|alantan|oparzen|burnshield|hydrozel|aloes/],
  [/odkaz|dezynf|antysept/, 'Skóra, rany i oparzenia', /octenisept|rivanol|woda utleniona|spirytus|alkohol|jodyna|betadine|povidon|kodan|skinsept|chlorhex/],
  [/stluczen|siniak|obrzek|stawy|miesn/, 'Mięśnie, stawy i stłuczenia', /altacet|voltaren|fastum|dip rilief|diclac zel|arnika|heparyn|lioton|ibuprofen zel|ketonal zel|chlodz/],
  [/oczy|oko|krople do oczu/, 'Oczy i uszy', /krople do oczu|starazolin|visine|hylo|sztuczne lzy|oczu/],
];
const kA = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
kitHave = function (n) {
  const r = kA(n), d = kitHave0(n); if (d.length) return d;
  const kid = /dziec|niemowl|maluch/.test(r), adult = /dorosl/.test(r);
  for (const [re, grp, sub] of KIT_GEN) {
    if (!re.test(r)) continue;
    const L = live('stock').filter(s => { const k = kA(s.name); if (!((s.grp || '') === grp || sub.test(k))) return false; if (s.qty === 'brak' || s.n === 0) return false; if (kid && !KIT_KIDRX.test(k)) return false; if (adult && KIT_KIDRX.test(k)) return false; return true; });
    if (L.length) return L;
  }
  return [];
};

// wyszukiwanie wyglądu produktu w Google (grafika) – zewnętrzna przeglądarka
function gSearch(q) { q = String(q || '').trim(); if (!q) { toast('Najpierw wpisz nazwę'); return; } const u = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q); if (N) location.href = u; else window.open(u, '_blank'); }

// ---------- Szybki spis jak w AS INWENT: ✓📷 u góry, rozpoznanie „nazwa, ilość, data” i od razu do apteczki ----------
function invParse(t) {
  t = String(t || '').trim(); let exp = '', m;
  const dm = t.match(/(?:wa[żz]n\w*\s*(?:do)?\s*)?(\d{1,2}[./]\d{1,2}[./]\d{4}|\d{1,2}[./]\d{4}|\d{4}-\d{2}(?:-\d{2})?|\b20\d{2}\b)/i);
  if (dm) { exp = invParseDate(dm[1]); t = t.replace(dm[0], ' '); }
  t = t.replace(/\bwa[żz]n\w*\s*(do)?/i, ' ').replace(/\s*,\s*/g, ', ').replace(/(,\s*)+$/, '').trim();
  let n = '', unit = '';
  const U = '(opakowa\\w*|op\\.?|tabletk\\w*|tabl\\.?|kapsu\\w*|kaps\\.?|saszet\\w*|ampu\\w*|sztuk\\w*|szt\\.?|ml|g|listk\\w*|plastr\\w*|czopk\\w*)';
  if ((m = t.match(new RegExp('(?:^|[,\\s])(\\d+(?:[.,]\\d+)?|' + Object.keys(NUMW_PL).join('|') + ')\\s*' + U + '?\\s*(?:,|$)', 'i')))) {
    const v = m[1].toLowerCase(); n = NUMW_PL[v] !== undefined ? NUMW_PL[v] : +v.replace(',', '.'); const u = (m[2] || '').toLowerCase();
    unit = /^op/.test(u) ? 'op.' : /^tab/.test(u) ? 'tabl.' : /^kap/.test(u) ? 'kaps.' : /^sasz/.test(u) ? 'saszetki' : /^amp/.test(u) ? 'amp.' : /^czop/.test(u) ? 'czopki' : /^plast/.test(u) ? 'szt.' : /^list/.test(u) ? 'listki' : u === 'ml' || u === 'g' ? u : u ? 'szt.' : 'op.';
    t = t.replace(m[0], m[0].trim().startsWith(',') ? ',' : ' ');
  }
  const name = t.split(',').map(x => x.trim()).filter(Boolean)[0] || t.trim();
  return { name: name.charAt(0).toUpperCase() + name.slice(1), n, unit, exp };
}
{ const ie0 = invEdit; invEdit = function (id, fresh) {
  ie0(id, fresh);
  const x = invLoad().find(y => y.id === id); if (!x) return;
  // ✓📷 obok mikrofonu (jak w AS INWENT) – dół okna chowa się pod klawiaturą
  $('#ivMic').insertAdjacentHTML('afterend', '<button class="b pri" id="ivNext2" title="Zapisz i następne" style="font-size:20px;padding:12px 12px">✓📷</button>');
  $('#ivNext2').onclick = () => $('#ivNext').click();
  $('#ivDel').closest('.btns').insertAdjacentHTML('beforebegin', `<div id="ivP" class="mut" style="font-size:13px;margin-top:8px"></div><label class="row" style="margin:8px 0;gap:8px"><input type="checkbox" id="ivDir"${S.invDirect ? ' checked' : ''}> 💊 Od razu dodaj do apteczki (${esc(x.where)})</label>`);
  const pv = () => { const p = invParse($('#iv').value); $('#ivP').innerHTML = p.name ? `Rozpoznano: <b>${esc(p.name)}</b>${p.n !== '' ? ' · ' + fmtN(p.n) + ' ' + esc(p.unit) : ''}${p.exp ? ' · ważne do ' + esc(fmtD(p.exp)) : ''}${x.sid ? ' · <span style="color:var(--pri)">✓ w apteczce</span>' : ''}` : ''; };
  $('#iv').addEventListener('input', pv); pv(); let lastV = $('#iv').value; const iv = setInterval(() => { const e = document.getElementById('iv'); if (!e) return clearInterval(iv); if (e.value !== lastV) { lastV = e.value; pv(); } }, 500);
  $('#ivDir').onchange = () => { S.invDirect = $('#ivDir').checked ? 1 : 0; saveAll(); };
  const toKit = () => { if (!$('#ivDir').checked) return; const p = invParse($('#iv').value); if (!p.name || p.name.length < 2) return;
    const o = x.sid ? byId('stock', x.sid) : null, rec = Object.assign(o || { cat: 'Leki', min: 0, qty: '' }, { name: p.name, where: x.where, exp: p.exp || (o && o.exp) || '', n: p.n !== '' ? p.n : (o ? o.n : 1), unit: p.unit || (o && o.unit) || 'op.' });
    const r = put('stock', rec); x.sid = r.id; invSave(); toast('💊 W apteczce: ' + p.name); };
  ['ivOk', 'ivNext'].forEach(b => { const el = $('#' + b), h0 = el.onclick; el.onclick = () => { toKit(); h0(); }; });
}; }
