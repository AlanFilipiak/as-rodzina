// ---------- Spiżarnia: co jest w domu (lodówka, zamrażarka, szafka, przyprawy) ----------
(() => {
  const PL = ['Lodówka', 'Zamrażarka', 'Szafka', 'Przyprawy'], IC = { 'Lodówka': '🧊', 'Zamrażarka': '❄️', 'Szafka': '🗄️', 'Przyprawy': '🧂' };
  const UN = ['', 'szt.', 'g', 'kg', 'ml', 'l', 'opak.'];
  let Q = '', draft = [];
  const all = () => live('pantry').sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pl'));
  const n2 = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const amount = x => x.qty === '' || x.qty == null ? '' : n2(+x.qty) + (x.unit ? ' ' + x.unit : '');
  const left = x => x.exp ? dN(x.exp) - dN(today()) : null;
  const badge = x => { const d = left(x); if (d === null) return ''; const c = d < 0 ? 'var(--bad)' : d <= 3 ? '#f59e0b' : 'var(--mut)'; return `<span style="color:${c};font-weight:${d <= 3 ? 700 : 400}">${d < 0 ? '⚠️ po terminie ' : d === 0 ? 'dziś ostatni dzień ' : 'ważne do '}${d === 0 ? '' : fmtD(x.exp)}</span>`; };

  // ---- porównywanie nazw mimo odmiany („mąka” = „mąki”, „jajka” = „jajek”) ----
  const stem = w => { if (w.length > 4 && /ek$/.test(w)) w = w.slice(0, -2) + 'k'; if (w.length > 4 && /ier$/.test(w)) w = w.slice(0, -3) + 'r'; const s = w.replace(/[aąeęioóuy]+$/, ''); return s.length >= 2 ? s : w; };
  const stems = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-ząćęłńóśźż]+/).filter(w => w.length > 1 && !/^(do|ze|na|po|lub|oraz|np|ok)$/.test(w)).map(stem);
  const fits = (a, b) => { const x = stems(a), y = stems(b); if (!x.length || !y.length) return false; return x.every(s => y.includes(s)) || y.every(s => x.includes(s)); };
  window.spizHas = name => all().find(p => (p.qty === '' || p.qty == null || +p.qty > 0) && fits(p.name, name));
  window.spizAmount = amount; window.spizFits = fits;

  const guess = name => { const s = String(name).toLowerCase();
    if (/mroż|lody|frytk/.test(s)) return 'Zamrażarka';
    if (/pieprz|przypraw|papryka (słodka|ostra|mielona|wędzona)|cynamon|\bsól|\bsol\b|ziele|oregano|bazyli|majeran|kurkum|curry|tymian|liść|liści|goździk|gałka|imbir mielony/.test(s)) return 'Przyprawy';
    if (/mleko|mleka|jaj|parów|\bser|masł|jogurt|śmietan|wędlin|szynk|kiełbas|mięs|kurcz|\bryb|twaróg|kefir|sałat|pasztet/.test(s)) return 'Lodówka';
    return 'Szafka'; };

  // ---- dyktowanie: „mąka dwa kilo, parówki 10 sztuk do 3 stycznia, jajka 6” ----
  const NW = { 'jeden': 1, 'jedna': 1, 'jedno': 1, 'dwa': 2, 'dwie': 2, 'trzy': 3, 'cztery': 4, 'pięć': 5, 'sześć': 6, 'siedem': 7, 'osiem': 8, 'dziewięć': 9, 'dziesięć': 10, 'jedenaście': 11, 'dwanaście': 12, 'piętnaście': 15, 'dwadzieścia': 20, 'trzydzieści': 30, 'pół': 0.5, 'półtora': 1.5, 'półtorej': 1.5 };
  const unitOf = w => /^(kg|kilo|kilogram\S*)$/.test(w) ? 'kg' : /^(g|gram\S*)$/.test(w) ? 'g' : /^(dag|dkg|deko)$/.test(w) ? 'dag' : /^(ml|mililitr\S*)$/.test(w) ? 'ml' : /^(l|litr\S*)$/.test(w) ? 'l' : /^(szt\.?|sztuk\S*)$/.test(w) ? 'szt.' : /^(opak\.?|opakowa\S*|paczk\S*|paczek|słoik\S*|butelk\S*|butelek|puszk\S*|puszek|karton\S*)$/.test(w) ? 'opak.' : '';
  const MON = ['stycz', 'lut', 'mar', 'kwie', 'maj', 'czerw', 'lip', 'sierp', 'wrze', 'paźdz', 'listop', 'grud'];
  const mkDate = (d, m, y) => { if (!d || !m || d > 31 || m > 12) return ''; const p = v => String(v).padStart(2, '0'); const now = new Date(); let Y = y ? (y < 100 ? 2000 + y : y) : now.getFullYear();
    let s = `${Y}-${p(m)}-${p(d)}`; if (!y && dN(s) < dN(today()) - 30) s = `${Y + 1}-${p(m)}-${p(d)}`; return s; };
  function parse(text) {
    const dates = [];
    let t = ' ' + String(text || '').toLowerCase() + ' ';
    t = t.replace(/(?:(?:data ważności|ważn[aey]|termin|data)\s*)?(?:do\s+)?(?:dnia\s+)?\b(\d{1,2})(?:\s*[./]\s*(\d{1,2})(?:\s*[./]\s*(\d{2,4}))?|\s+(stycz\S*|lut\S*|marc\S*|marzec|kwie\S*|maj[a]?|czerw\S*|lip\S*|sierp\S*|wrze\S*|paźdz\S*|listop\S*|grud\S*)(?:\s+(\d{4}))?)/g, (m, d, mn, y, word, y2) => {
      const mon = mn ? +mn : MON.findIndex(k => word.startsWith(k)) + 1; const iso = mkDate(+d, mon, +(y || y2 || 0)); if (!iso) return m; dates.push(iso); return ' §' + (dates.length - 1) + ' '; });
    t = t.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)(kg|g|ml|l|dag|dkg|szt)\b/g, '$1 $2').replace(/[,;\n]|\.(?=\s)|\s(potem|następnie|oraz|dalej)(?=\s)/g, ' | ');
    const out = []; let c = null;
    const fresh = () => ({ name: [], qty: '', unit: '', exp: '', before: false });
    const push = () => { if (c && c.name.length) out.push(c); else if (c && c.exp && out.length) out[out.length - 1].exp = c.exp; c = null; };
    const tok = t.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tok.length; i++) {
      const w = tok[i];
      if (w === '|') { push(); continue; }
      if (w[0] === '§') { const d = dates[+w.slice(1)]; if (c) c.exp = d; else if (out.length) out[out.length - 1].exp = d; continue; }
      if (/^(mam|jest|są|to|jeszcze|tego|około|ważn\S*|termin|data|ważności)$/.test(w)) continue;
      if (w === 'i' && (tok[i + 1] === 'pół') && c && c.qty !== '') { c.qty += 0.5; i++; continue; }
      if (w === 'i' && c && c.qty !== '') { push(); continue; }
      const num = /^\d+(\.\d+)?$/.test(w) ? +w : NW[w];
      if (num !== undefined) { if (c && c.qty !== '') push(); if (!c) c = fresh(); c.qty = num; c.before = !!c.name.length; continue; }
      let u = unitOf(w);
      if (u) { if (!c) c = fresh(); if (c.qty === '') { c.qty = 1; c.before = !!c.name.length; } if (u === 'dag') { u = 'g'; c.qty *= 10; } c.unit = u; continue; }
      if (c && c.qty !== '' && c.before) push();
      if (!c) c = fresh();
      c.name.push(w);
    }
    push();
    return out.map(x => { const name = x.name.join(' '); return { name: name.charAt(0).toUpperCase() + name.slice(1), qty: x.qty, unit: x.unit || (x.qty !== '' ? 'szt.' : ''), exp: x.exp, place: guess(name) }; });
  }
  window.spizParse = parse;

  // ---- dodawanie / edycja ----
  const save = o => { const same = !o.id && all().find(p => p.name.toLowerCase() === o.name.toLowerCase() && (p.unit || '') === (o.unit || '') && (p.exp || '') === (o.exp || ''));
    if (same) { if (o.qty !== '' && o.qty != null) same.qty = (+same.qty || 0) + (+o.qty); if (o.th) same.th = o.th; if (o.ean) same.ean = o.ean; put('pantry', same); } else put('pantry', o); };
  window.spizEdit = (id, preset) => {
    const old = id ? byId('pantry', id) : null, v = Object.assign({ place: '', unit: '' }, old || {}, preset || {});
    form(old ? 'Edytuj' : 'Dodaj do spiżarni', [
      { k: 'name', l: 'Co to jest', req: 1, ph: 'np. mąka pszenna' },
      { k: 'qty', l: 'Ile (można puste)', t: 'number' },
      { k: 'unit', l: 'Jednostka', t: 'sel', o: UN.map(u => [u, u || '—']) },
      { k: 'place', l: 'Gdzie leży', t: 'sel', o: [['', 'dobierz sam']].concat(PL) },
      { k: 'exp', l: 'Data ważności', t: 'date' }
    ], v, out => { const o = Object.assign({}, old || {}, out); o.place = o.place || guess(o.name); if (v.th) o.th = v.th; if (v.ean) { o.ean = v.ean; if (!old) o.pack = o.qty; } save(o); render(); toast('Zapisane w spiżarni'); },
    { top: `${v.th ? `<img src="${v.th}" alt="" style="max-height:120px;border-radius:12px;display:block;margin:0 auto 8px">` : ''}<button class="b" style="width:100%" onclick="spizSay()">🎤 Powiedz nazwę, ilość i datę</button><button class="b" style="width:100%;margin-top:8px" onclick="spizDate()">📷 Odczytaj datę ze zdjęcia</button>`, del: old ? () => del('pantry', old.id) : null });
    window.spizFormTh = v.th || '';
  };
  window.spizSay = () => listen('Np. „mąka dwa kilo do 3 marca”', t => {
    const p = parse(t)[0]; if (!p) return toast('Nie zrozumiałem – wpisz ręcznie');
    const set = (k, val) => { const e = $('#f_' + k); if (e && val !== '' && val != null) e.value = val; };
    if (!$('#f_name').value) set('name', p.name); else if (p.qty === '') set('name', p.name);
    set('qty', p.qty); set('unit', p.unit); set('exp', p.exp); set('place', p.place);
  });
  window.spizPhoto = async () => {
    const fs = await pickFiles('image/*', false, true); if (!fs || !fs[0]) return;
    try { const p = await imgPrep(fs[0]); spizEdit(null, { th: p.th }); } catch (e) { toast('Nie udało się wczytać zdjęcia'); }
  };

  // ---- lista z głosu / z ręki ----
  window.spizList = () => {
    sheet(`<h2>Dodaj kilka naraz</h2><p class="mut">Mów lub pisz: „mąka 2 kilo, parówki 10 sztuk do 3 stycznia, jajka 6”. Po każdej rzeczy możesz powiedzieć „potem”.</p>
      <textarea id="spt" rows="5" placeholder="mąka 2 kg, mleko 3 litry, pieprz"></textarea>
      <div class="btns"><button class="b" id="spMic">🎤 Mów (dopisuje)</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="spNext">Dalej</button></div>`);
    $('#spMic').onclick = () => listen('Co i ile?', t => { const e = $('#spt'); e.value = (e.value.trim() ? e.value.trim() + ', ' : '') + t; });
    $('#spNext').onclick = () => { draft = parse($('#spt').value); if (!draft.length) return toast('Nic nie rozpoznałem'); showDraft('Sprawdź i zapisz'); };
  };
  function showDraft(title) {
    sheet(`<h2>${title}</h2>${draft.map((x, i) => `<label class="row" style="margin:8px 0;color:var(--tx)"><input type="checkbox" class="spd" data-i="${i}" checked> <span><b>${esc(x.name)}</b> ${esc(amount(x))}<small class="mut" style="display:block">${IC[x.place]} ${x.place}${x.exp ? ' · ważne do ' + fmtD(x.exp) : ''}</small></span></label>`).join('')}
      <div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" onclick="spizSaveDraft()">Zapisz zaznaczone</button></div>`);
  }
  window.spizSaveDraft = () => {
    const L = $$('.spd').filter(e => e.checked).map(e => draft[+e.dataset.i]);
    L.forEach(x => { const sid = x.sid; delete x.sid; save(Object.assign({}, x)); const s = sid && byId('shop', sid); if (s) { s.spz = 1; put('shop', s); } });
    closeSheet(); render(); toast('Dodane: ' + L.length);
  };
  const bought = () => live('shop').filter(s => s.done && !s.spz);
  window.spizBought = () => {
    draft = bought().map(s => { const m = String(s.qty || '').trim().match(/^(\d+(?:[.,]\d+)?)\s*(\S*)/); let qty = m ? +m[1].replace(',', '.') : '', unit = m ? unitOf(m[2].toLowerCase()) || 'szt.' : ''; if (unit === 'dag') { unit = 'g'; qty *= 10; }
      return { name: s.name, qty, unit, exp: '', place: s.cat === 'Mrożonki' ? 'Zamrażarka' : guess(s.name), sid: s.id, cat: s.cat }; }).filter(x => !['Chemia', 'Apteka', 'Dzieci'].includes(x.cat));
    draft.forEach(x => delete x.cat);
    showDraft('Kupione – dodać do spiżarni?');
  };

  // ---- zużycie ----
  const toShop = p => { if (live('shop').some(s => !s.done && fits(s.name, p.name))) return false; const c = Object.keys(CATALOG).find(k => CATALOG[k].some(n => fits(n, p.name))); put('shop', { name: p.name, qty: '', shop: '', cat: c || 'Inne', done: 0 }); return true; };
  window.spizStep = (id, d) => { const p = byId('pantry', id); if (!p) return; const step = p.unit === 'g' || p.unit === 'ml' ? 100 : p.unit === 'kg' || p.unit === 'l' ? 0.5 : 1;
    const v = Math.max(0, Math.round(((+p.qty || 0) + d * step) * 100) / 100); if (v === 0 && d < 0) return spizOut(id); p.qty = v; put('pantry', p); render(); };
  window.spizOut = id => { const p = byId('pantry', id); if (!p) return;
    sheet(`<h2>${esc(p.name)} – skończyło się?</h2><div class="btns"><button class="b" onclick="closeSheet()">Anuluj</button><button class="b" onclick="spizGone('${id}',0)">Tylko usuń</button><button class="b pri" onclick="spizGone('${id}',1)">Usuń i dopisz do zakupów</button></div>`); };
  window.spizGone = (id, shop) => { const p = byId('pantry', id); if (p) { if (shop) toast(toShop(p) ? 'Dopisane do zakupów' : 'Już jest na liście'); del('pantry', id); } closeSheet(); render(); };
  window.spizToShop = id => { const p = byId('pantry', id); if (p) toast(toShop(p) ? 'Dopisane do zakupów' : 'Już jest na liście'); };

  // ---- zużycie przy gotowaniu: dopasowanie składnika i przeliczenie jednostek ----
  const BASE = { g: ['m', 1], dag: ['m', 10], kg: ['m', 1000], ml: ['v', 1], l: ['v', 1000], 'szt.': ['s', 1], 'szt': ['s', 1], '': ['s', 1] };
  const conv = (v, from, to) => { const a = BASE[from], b = BASE[to || '']; return a && b && a[0] === b[0] ? Math.round(v * a[1] / b[1] * 100) / 100 : null; };
  window.spizUse = (name, qty) => {
    const m = String(qty || '').split(' + ').length > 1 ? null : String(qty || '').replace('½', '.5').replace('¼', '.25').replace('¾', '.75').replace(/(\d)\s+\./, '$1.').match(/^(\d*[.,]?\d+)\s*(\S*)/);
    const v = m ? parseFloat(m[1].replace(',', '.')) : null, u = m ? m[2].toLowerCase() : '';
    const P = all().filter(p => (p.qty === '' || p.qty == null || +p.qty > 0) && fits(p.name, name)).sort((a, b) => (a.exp || '9').localeCompare(b.exp || '9'));   // najpierw to, co się wcześniej psuje
    const p = P[0]; return { p, use: p && v != null && p.qty !== '' && p.qty != null ? (x => x == null ? null : Math.min(x, +p.qty))(conv(v, u, p.unit)) : null };
  };
  // zwraca true, gdy się skończyło
  window.spizTake = (id, n, shop) => {
    const p = byId('pantry', id); if (!p || p.del) return false;
    const left2 = n == null ? 0 : Math.max(0, Math.round((+p.qty - n) * 100) / 100);
    if (left2 > 0) { p.qty = left2; put('pantry', p); return false; }
    if (shop) toShop(p); p.del = 1; put('pantry', p); return true;
  };

  // ---- co z tego ugotować ----
  window.spizCook = () => {
    const R = live('recipes').map(r => {
      const L = String(r.ing || '').split('\n').map(s => s.trim()).filter(s => s && !/:$/.test(s)).map(l => window.rcMetric ? window.rcMetric(l).name : l).filter(n => !/^(sól|sol|woda|pieprz)\b/i.test(n));
      const have = L.filter(n => window.spizHas(n)); return { r, have: have.length, all: L.length, miss: L.filter(n => !window.spizHas(n)) };
    }).filter(x => x.have).sort((a, b) => b.have / b.all - a.have / a.all || b.have - a.have).slice(0, 12);
    sheet(`<h2>🍳 Co z tego ugotować</h2>${R.length ? R.map(x => `<div class="card" style="cursor:pointer" onclick="closeSheet();rcOpen();rcShow('${x.r.id}')"><b>${esc(x.r.name)}</b><div class="mut">masz ${x.have} z ${x.all}${x.miss.length ? ' · brakuje: ' + esc(x.miss.slice(0, 4).join(', ')) + (x.miss.length > 4 ? '…' : '') : ' · masz wszystko ✅'}</div></div>`).join('') : '<p class="mut">Żaden przepis z Przepiśnika nie pasuje jeszcze do tego, co jest w spiżarni.</p>'}
      <div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button></div>`);
  };

  // ---- widok ----
  const row = x => `<div class="card spr"><div class="row">${x.th ? `<img src="${x.th}" alt="">` : ''}<div class="grow" onclick="spizEdit('${x.id}')"><b>${esc(x.name)}</b> <span>${esc(amount(x))}</span><div class="mut">${badge(x)}</div></div>
    <button class="b" aria-label="Mniej" onclick="spizStep('${x.id}',-1)">−</button><button class="b" aria-label="Więcej" onclick="spizStep('${x.id}',1)">+</button><button class="b" title="Na zakupy" onclick="spizToShop('${x.id}')">🛒</button><button class="b" title="Skończyło się" onclick="spizOut('${x.id}')">✕</button></div></div>`;
  const listHtml = () => {
    const L = all().filter(x => !Q || x.name.toLowerCase().includes(Q.toLowerCase()) || fits(x.name, Q));
    if (!L.length) return `<div class="card"><p class="mut">${Q ? 'Nie ma w spiżarni.' : 'Pusto. Dodaj ręcznie, zdjęciem albo podyktuj całą listę.'}</p></div>`;
    const soon = L.filter(x => x.exp && left(x) <= 3).sort((a, b) => left(a) - left(b));
    return (soon.length ? `<h3>⏰ Zjedz najpierw</h3>${soon.map(row).join('')}` : '') + PL.map(p => { const R = L.filter(x => (x.place || 'Szafka') === p && !soon.includes(x)); return R.length ? `<h3>${IC[p]} ${p} <span class="mut">${R.length}</span></h3>${R.map(row).join('')}` : ''; }).join('');
  };
  window.spizFind = q => { Q = q; $('#spl').innerHTML = listHtml(); };
  window.spizAsk = () => listen('Czego szukasz? Np. „mąka”', t => { const q = t.replace(/^(ile|czy)\s+(jest|mam|mamy|zostało)\s+/i, '').replace(/\?$/, '').trim(); const hit = all().filter(x => fits(x.name, q));
    toast(hit.length ? hit.map(x => x.name + ': ' + (amount(x) || 'jest')).join(' · ') : 'Nie ma: ' + q); Q = q; const e = $('#spq'); if (e) e.value = q; $('#spl').innerHTML = listHtml(); });
  PAGES.spiz = { title: () => '🥫 Spiżarnia', r: () => {
    const b = bought().filter(s => !['Chemia', 'Apteka', 'Dzieci'].includes(s.cat)).length;
    return `<div class="btns"><button class="b pri" onclick="spizEdit()">＋ Dodaj</button><button class="b" onclick="spizScan()">🏷️ Kod kreskowy</button><button class="b" onclick="spizPhoto()">📷 Zdjęcie</button><button class="b" onclick="spizList()">🎤 Lista</button></div>
      <div class="btns"><button class="b" onclick="spizCook()">🍳 Co ugotować</button>${window.menuShop ? '<button class="b" onclick="menuShop()">📅 Zakupy z jadłospisu</button>' : ''}${b ? `<button class="b" onclick="spizBought()">🛒 Kupione → spiżarnia (${b})</button>` : ''}</div>
      <div class="row"><input id="spq" class="grow" placeholder="🔎 Czy mamy…?" value="${esc(Q)}" oninput="spizFind(this.value)"><button class="b" onclick="spizAsk()">🎤 Ile mam?</button></div><div id="spl">${listHtml()}</div>`;
  } };
  TILES.push({ k: 'spiz', ic: '🥫', c: '#0d9488', t: 'Spiżarnia', on: "openP({t:'spiz'})" });
  window.spizOpen = () => { if (window.FRAME) window.frRodzina('dash'); else go('dash'); openP({ t: 'spiz' }); };
  document.head.insertAdjacentHTML('beforeend', `<style>.spr{padding:10px 12px!important}.spr .row{gap:6px;align-items:center}.spr img{width:44px;height:44px;border-radius:10px;object-fit:cover}.spr .b{min-width:38px;padding:8px 6px}</style>`);
})();
