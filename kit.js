'use strict';
/* AS Rodzina – apteczka domowa (leki, opatrunki, sprzęt, stany) i skaner etykiet leków (OCR offline) */

const KIT_CATS = [['Leki', '💊'], ['Opatrunki', '🩹'], ['Sprzęt', '🧰'], ['Płyny i środki', '🧴'], ['Inne', '📦']];
const KIT = {
  'Opatrunki': ['Plastry (różne rozmiary)', 'Plastry na pęcherze', 'Bandaż elastyczny', 'Bandaż dziany', 'Gaza jałowa / kompresy', 'Przylepiec na rolce', 'Opatrunek hydrożelowy na oparzenia', 'Chusta trójkątna', 'Siatka opatrunkowa'],
  'Sprzęt': ['Termometr', 'Nożyczki', 'Pęseta', 'Rękawiczki jednorazowe', 'Folia NRC', 'Maseczka do RKO', 'Karta / kleszczołapki do kleszczy', 'Aspirator do nosa', 'Kompres żelowy (ciepło / zimno)', 'Agrafki', 'Ciśnieniomierz', 'Glukometr i paski', 'Inhalator / nebulizator'],
  'Płyny i środki': ['Środek do dezynfekcji ran', 'Sól fizjologiczna (ampułki)', 'Żel na oparzenia', 'Żel na ukąszenia', 'Krem z filtrem', 'Środek na komary i kleszcze', 'Elektrolity'],
  'Leki': ['Lek przeciwgorączkowy dla dzieci', 'Lek przeciwbólowy dla dorosłych', 'Lek przeciwhistaminowy (alergia)', 'Lek na biegunkę', 'Krople do nosa']
};
const kitCat = s => s.cat || (medBy(s.name) ? 'Leki' : (Object.keys(KIT).find(c => KIT[c].includes(s.name)) || 'Inne'));
const kitLow = s => (s.n !== '' && s.n != null && s.min !== '' && s.min != null && +s.n <= +s.min) || s.qty === 'mało' || s.qty === 'brak' || +s.n === 0 && s.n !== '' && s.n != null;

// miejsca: domyślne + wszystkie już wpisane (synchronizują się razem z apteczką)
const KIT_PLACES = ['Szuflada 1', 'Szuflada 2', 'Szuflada 3'];
const kitPlaces = () => { const o = KIT_PLACES.slice(); live('stock').forEach(s => { const w = (s.where || '').trim(); if (w && !o.some(x => x.toLowerCase() === w.toLowerCase())) o.push(w); }); return o; };
// które pola ilości widać przy danym rodzaju (sprzęt: żadne, płyny: tylko „ile zostało”)
const KIT_FIELDS = { 'Sprzęt': [], 'Płyny i środki': ['qty'] };
const kitShows = (cat, k) => (KIT_FIELDS[cat] || ['n', 'unit', 'min', 'qty']).includes(k);
let kitWhereF = '';

stockEdit = function (id, preset) {
  const s = id ? byId('stock', id) : Object.assign({ qty: '', n: '', unit: 'szt.', min: '', where: kitWhereF }, preset || {});
  if (!s.cat) s.cat = kitCat(s);
  form(id ? s.name : 'Do apteczki', [
    { k: 'name', l: 'Co', req: 1, list: medsAll().map(m => m.n).concat(...Object.values(KIT)) },
    { k: 'cat', l: 'Rodzaj', t: 'sel', o: KIT_CATS.map(c => [c[0], c[1] + ' ' + c[0]]) },
    { k: 'where', l: 'Gdzie leży', t: 'chips', single: 1, o: kitPlaces(), extra: '＋ inne miejsce (wpisz)' },
    { k: 'n', l: 'Ile sztuk / opakowań (puste = nie liczę)', t: 'number' }, { k: 'unit', l: 'Jednostka', t: 'sel', o: ['szt.', 'op.', 'ml', 'rolki', 'pary', 'saszetki'] },
    { k: 'min', l: 'Przypomnij o zakupie, gdy zostanie', t: 'number' },
    { k: 'qty', l: 'Ile zostało (płyny, syropy)', t: 'sel', o: [['', '—']].concat(STQ) },
    { k: 'exp', l: 'Data ważności', t: 'date' }, { k: 'note', l: 'Uwagi', ph: 'np. po otwarciu ważny 6 mies.' }
  ], s, v => {
    const x = $('#f_where_x').value.trim(); if (x) v.where = x;
    ['n', 'min', 'qty'].forEach(k => { if (!kitShows(v.cat, k)) v[k] = ''; });
    const r = put('stock', Object.assign(s, v)); if (kitLow(r) && confirm('„' + r.name + '” się kończy. Dodać do listy zakupów (Apteka)?')) toShop(r.id);
  }, id ? { del: () => del('stock', id), delMsg: 'Usunąć z apteczki?' } : {});
  const box = k => $('#f_' + k).closest('label');
  const upd = () => {
    const c = $('#f_cat').value;
    ['n', 'unit', 'min', 'qty'].forEach(k => { box(k).style.display = kitShows(c, k) ? '' : 'none'; });
    box('min').firstChild.textContent = 'Przypomnij o zakupie, gdy zostanie (' + ($('#f_unit').value || 'szt.') + ')';
  };
  $('#f_cat').onchange = upd; $('#f_unit').onchange = upd;
  $('#f_name').addEventListener('change', () => { if (id) return; const n = $('#f_name').value; const c = medBy(n) ? 'Leki' : Object.keys(KIT).find(k => KIT[k].includes(n)); if (c) { $('#f_cat').value = c; upd(); } });
  $('#f_where').addEventListener('click', e => { if (e.target.closest('.chip')) $('#f_where_x').value = ''; });
  $('#f_where_x').oninput = () => { if ($('#f_where_x').value) $$('#f_where .chip').forEach(c => c.classList.remove('on')); };
  upd();
};
function kitAdj(id, d) {
  const s = byId('stock', id), n = Math.max(0, (+s.n || 0) + d); s.n = n; put('stock', s);
  if (d < 0 && kitLow(s)) toast('Kończy się: ' + s.name + ' – 🛒 doda do zakupów');
  render();
}
function kitPreset() {
  const have = new Set(live('stock').map(s => s.name.toLowerCase()));
  sheet(`<h2>🧰 Gotowa lista apteczki</h2><p class="mut">Zaznacz, co macie w domu. Dodam to do apteczki – potem możesz wpisać ilości i daty ważności.</p>` +
    Object.keys(KIT).map(c => `<div class="grp">${KIT_CATS.find(x => x[0] === c)[1]} ${c}</div>` + KIT[c].map(n => `<label class="row" style="margin:8px 0;color:var(--tx);font-size:15px"><input type="checkbox" data-c="${esc(c)}" value="${esc(n)}"${have.has(n.toLowerCase()) ? ' disabled checked' : ''}> ${esc(n)}${have.has(n.toLowerCase()) ? ' <span class="tag">już jest</span>' : ''}</label>`).join('')).join('') +
    `<div class="btns" style="margin-top:14px"><button class="b" onclick="$$('#sheet input[type=checkbox]:not(:disabled)').forEach(i=>i.checked=true)">Zaznacz wszystko</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="kitGo">Dodaj zaznaczone</button></div>`);
  $('#kitGo').onclick = () => { let n = 0; $$('#sheet input[type=checkbox]:checked:not(:disabled)').forEach(i => { put('stock', { name: i.value, cat: i.dataset.c, n: 1, unit: 'szt.', min: 0, qty: '' }); n++; }); closeSheet(); render(); toast('Dodano: ' + n); };
}
pStock = function () {
  const st = live('stock'), low = st.filter(kitLow), exp = st.filter(s => stockStat(s)[1] < 30);
  let h = `<div class="card hero-s"><div class="row"><div class="grow"><b style="font-size:18px">Apteczka domowa</b><div class="mut">${st.length} ${plural(st.length, 'pozycja', 'pozycje', 'pozycji')} · <span style="color:${low.length ? 'var(--bad)' : 'inherit'}">do uzupełnienia: ${low.length}</span> · ważność: ${exp.length ? `<span style="color:var(--warn)">${exp.length} do sprawdzenia</span>` : 'OK'}</div></div></div>
  <div class="btns"><button class="b pri" onclick="scanMed()">📷 Skanuj lek</button><button class="b" onclick="stockEdit()">＋ Dodaj ręcznie</button>${low.length ? `<button class="b" onclick="live('stock').filter(kitLow).forEach(s=>toShop(s.id))">🛒 Braki na zakupy (${low.length})</button>` : ''}</div></div>`;
  const pl = kitPlaces(), wf = kitWhereF.toLowerCase();
  h += `<div class="chips" style="margin-bottom:10px">${[['', 'Wszędzie']].concat(pl.map(p => [p, '🗄 ' + p + ' (' + st.filter(s => (s.where || '').toLowerCase() === p.toLowerCase()).length + ')'])).map(([v, l]) => `<button class="chip${v.toLowerCase() === wf ? ' on' : ''}" onclick="kitWhereF=${esc(JSON.stringify(v))};render()">${esc(l)}</button>`).join('')}</div>`;
  if (!st.filter(s => !wf || (s.where || '').toLowerCase() === wf).length) h += `<div class="card empty">${wf ? 'Pusto w: ' + esc(kitWhereF) + '.' : 'Apteczka jest pusta.'}<br>Zrób zdjęcie opakowania leku – „📷 Skanuj lek” odczyta nazwę i datę ważności.</div>`;
  KIT_CATS.forEach(([c, ic]) => {
    const l = st.filter(s => kitCat(s) === c && (!wf || (s.where || '').toLowerCase() === wf)).sort((a, b) => (kitLow(b) - kitLow(a)) || (stockStat(a)[1] - stockStat(b)[1]) || a.name.localeCompare(b.name, 'pl'));
    if (!l.length) return;
    h += `<div class="card"><h2>${ic} ${c} <span class="mut" style="font-weight:500">(${l.length})</span></h2><div class="list">${l.map(s => {
      const cnt = s.n !== '' && s.n != null;
      return `<div class="it"><div class="grow" onclick="stockEdit('${s.id}')"><b>${esc(s.name)}</b> ${stockStat(s)[0]} ${kitLow(s) ? '<span class="tag red">uzupełnij</span>' : ''}<div class="mut">${esc([s.exp && 'ważne do ' + fmtD(s.exp), !cnt && kitShows(c, 'qty') && s.qty, !wf && s.where && '📍 ' + s.where].filter(Boolean).join(' · '))}</div></div>
      ${cnt ? `<button class="b sm" onclick="kitAdj('${s.id}',-1)">−</button><b style="min-width:44px;text-align:center">${esc(fmtN(s.n))} <span class="mut" style="font-size:11px">${esc(s.unit || '')}</span></b><button class="b sm" onclick="kitAdj('${s.id}',1)">＋</button>` : ''}<button class="b sm" title="Na zakupy" onclick="toShop('${s.id}')">🛒</button></div>`;
    }).join('')}</div></div>`;
  });
  return h;
};
PAGES.stock.r = pStock;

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
// przycisk skanera w bazie leków
const pMedBase2 = pMedBase;
pMedBase = function () { return pMedBase2().replace('<button class="b pri" onclick="medEdit()">＋ Własny lek</button>', '<button class="b pri" onclick="medEdit()">＋ Własny lek</button><button class="b" onclick="scanLabel()">📷 Skanuj etykietę</button>'); };
PAGES.medbase.r = pMedBase;
