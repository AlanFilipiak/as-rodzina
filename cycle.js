// ===================== KALENDARZYK (cykl) + historia zdrowia kobiety =====================
// Dane: kolekcja 'cycle' – jeden rekord na osobę i dzień {who, date, flow, temp, tt, mucus, lh, sym[], mood, pill, note}
//       kolekcja 'whist' – historia: choroby, zabiegi, badania {who, type, date, title, note, next}
// Ustawienia osoby: children.cyc = {len, lut, per, n, remP, remT, remPill, priv}
// Szacunki to NIE jest metoda antykoncepcji. Normy cyklu wg FIGO (24–38 dni, zmienność ≤ 7–9 dni, krwawienie ≤ 8 dni); nastolatki 21–45 dni.
const CY_FLOW = [['', 'brak'], ['plamienie', '· plamienie'], ['lekkie', '💧 lekkie'], ['średnie', '💧💧 średnie'], ['obfite', '💧💧💧 obfite']];
const CY_MUC = ['suchy / brak', 'lepki', 'kremowy', 'wodnisty', 'jak białko jajka'];
const CY_SYM = ['skurcze / ból podbrzusza', 'ból głowy', 'migrena', 'wzdęcia', 'tkliwość piersi', 'trądzik', 'zmęczenie', 'bezsenność', 'zachcianki', 'nudności', 'ból pleców', 'biegunka / zaparcie', 'drażliwość', 'smutek / płaczliwość', 'lęk / napięcie', 'wahania nastroju', 'ból przy owulacji', 'zawroty głowy'];
const CY_MOOD = [['😄', 'świetnie'], ['🙂', 'dobrze'], ['😐', 'tak sobie'], ['😟', 'słabo'], ['😢', 'źle']];
const WH_TYPES = ['Badanie (cytologia, USG, mammografia…)', 'Wynik badania', 'Choroba / infekcja', 'Zabieg / operacja', 'Ciąża / poród', 'Antykoncepcja (start / zmiana)', 'Inne'];
const BLEED = f => f && f !== 'plamienie';
const dN = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const nD = n => new Date(n * 864e5).toISOString().slice(0, 10);
const women = () => live('children').filter(k => k.sex === 'd' && (!k.birth || (ageOf(k.birth) || {}).y >= 9));
const cyS = k => Object.assign({ len: 28, lut: 14, per: 5, n: 6, remP: 2, remT: '', remPill: '', priv: 0, shopPad: 1 }, k.cyc || {});
const cyDays = who => live('cycle').filter(c => c.who === who).sort((a, b) => a.date.localeCompare(b.date));
const cyDay = (who, d) => live('cycle').find(c => c.who === who && c.date === d);
const isTeen = k => k.birth && (ageOf(k.birth) || {}).y < 18;

// okresy (ciągi dni krwawienia, dopuszczalna 1-dniowa przerwa) i cykle
function cyPeriods(who) {
  const B = cyDays(who).filter(c => BLEED(c.flow)).map(c => dN(c.date)), P = [];
  B.forEach(n => { const l = P[P.length - 1]; if (l && n - l.e <= 2) l.e = n; else P.push({ s: n, e: n }); });
  return P;
}
// skok temperatury 3 nad 6 (3 kolejne pomiary wyżej niż max z 6 poprzednich, trzeci ≥ +0,2°C) → owulacja ≈ dzień przed skokiem
function cyShift(T) {
  for (let i = 6; i + 2 < T.length; i++) {
    const mx = Math.max(...T.slice(i - 6, i).map(x => x.t));
    if (T[i].t > mx && T[i + 1].t > mx && T[i + 2].t >= mx + 0.2) return { day: T[i].n - 1, cover: mx };
  }
  return null;
}
function cyAnalyze(k) {
  const s = cyS(k), P = cyPeriods(k.id), days = cyDays(k.id), td = dN(today());
  const C = []; // cykle zamknięte
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i].s, b = P[i + 1].s, T = days.filter(c => c.temp && dN(c.date) >= a && dN(c.date) < b).map(c => ({ n: dN(c.date), t: +String(c.temp).replace(',', '.') })).filter(x => x.t > 34 && x.t < 39);
    const sh = cyShift(T), lh = days.find(c => c.lh === 'poz' && dN(c.date) >= a && dN(c.date) < b);
    const ov = sh ? sh.day : lh ? dN(lh.date) + 1 : null;
    const spot = days.filter(c => c.flow === 'plamienie' && dN(c.date) > P[i].e + 2 && dN(c.date) < b - 2).length;
    C.push({ s: a, len: b - a, per: P[i].e - a + 1, ov, lut: ov ? b - ov : null, spot });
  }
  const last = C.slice(-s.n), lens = last.map(c => c.len);
  const avg = lens.length ? Math.round(lens.reduce((x, y) => x + y, 0) / lens.length) : +s.len;
  const luts = C.filter(c => c.lut && c.lut >= 9 && c.lut <= 17).slice(-s.n).map(c => c.lut);
  const lut = luts.length ? Math.round(luts.reduce((x, y) => x + y, 0) / luts.length) : +s.lut;
  const pers = last.map(c => c.per).concat(P.length ? [] : []);
  const perAvg = pers.length ? Math.round(pers.reduce((x, y) => x + y, 0) / pers.length) : +s.per;
  const spread = lens.length >= 2 ? Math.max(...lens) - Math.min(...lens) : null;
  const cur = P.length ? P[P.length - 1] : null;
  let r = { s, C, P, avg, lut, perAvg, spread, cur, n: lens.length, td };
  if (!cur) return r;
  // przewidywania na bieżący i 3 kolejne cykle
  const next = cur.s + avg, late = td > next + 0 ? td - next : 0;
  const curT = days.filter(c => c.temp && dN(c.date) >= cur.s).map(c => ({ n: dN(c.date), t: +String(c.temp).replace(',', '.') })).filter(x => x.t > 34 && x.t < 39);
  const curSh = cyShift(curT), curLh = days.find(c => c.lh === 'poz' && dN(c.date) >= cur.s);
  const ovConf = curSh ? curSh.day : null, ovLh = curLh ? dN(curLh.date) + 1 : null;
  const ov = ovConf || ovLh || next - lut;
  const fut = [];
  for (let i = 0; i < 4; i++) { const st = cur.s + avg * (i + 1), o = st - lut; fut.push({ st, en: st + perAvg - 1, o, f1: o - 5, f2: o + 1 }); }
  if (ovConf || ovLh) { fut[0].o = ov; fut[0].f1 = ov - 5; fut[0].f2 = ov + 1; }
  Object.assign(r, { day: td - cur.s + 1, next, late, ov, ovConf: !!ovConf, ovLh: !!ovLh && !ovConf, cover: curSh && curSh.cover, curT, fut });
  return r;
}
function cyPhase(r) {
  if (!r.cur) return { t: 'Zaznacz pierwszy dzień okresu', c: 'var(--mut)' };
  const d = r.td;
  if (d <= r.cur.e && d >= r.cur.s) return { t: 'Okres – dzień ' + (d - r.cur.s + 1), c: '#e11d48' };
  if (r.late > 0) return { t: 'Okres spóźnia się ' + r.late + ' dni', c: '#ea580c' };
  const f = r.fut[0];
  if (d === f.o) return { t: (r.ovConf ? 'Owulacja (potwierdzona temperaturą)' : 'Owulacja (szacunek)'), c: '#0d9488' };
  if (d >= f.f1 && d <= f.f2) return { t: 'Okno płodne (szacunek)', c: '#0d9488' };
  if (d > f.f2) return { t: r.ovConf ? 'Po owulacji – faza lutealna' : 'Faza lutealna (szacunek)', c: '#7c3aed' };
  return { t: 'Faza folikularna', c: '#2563eb' };
}
function cyAnoms(k, r) {
  const A = [], lo = isTeen(k) ? 21 : 24, hi = isTeen(k) ? 45 : 38;
  r.C.slice(-12).forEach(c => {
    if (c.len < lo) A.push(`Krótki cykl: ${c.len} dni (od ${fmtD(nD(c.s))})`);
    if (c.len > hi) A.push(`Długi cykl: ${c.len} dni (od ${fmtD(nD(c.s))})`);
    if (c.per > 8) A.push(`Długie krwawienie: ${c.per} dni (od ${fmtD(nD(c.s))})`);
    if (c.spot) A.push(`Plamienie między okresami: ${c.spot} dni (cykl od ${fmtD(nD(c.s))})`);
  });
  if (r.spread != null && r.n >= 3 && r.spread > 9) A.push(`Duża zmienność długości cykli: ${r.spread} dni różnicy (ostatnie ${r.n})`);
  if (r.late >= 7) A.push(`Okres spóźnia się ${r.late} dni – rozważ test ciążowy lub kontakt z lekarzem`);
  return A;
}

// prognoza objawów z WŁASNYCH wpisów: co zwykle pojawia się w tych samych dniach cyklu (min. 2 cykle, ≥ 50%)
function cyForecast(k, r) {
  if (!r.cur || r.C.length < 2) return [];
  const D = cyDays(k.id).filter(c => (c.sym || []).length), withData = r.C.filter(c => D.some(x => dN(x.date) >= c.s && dN(x.date) < c.s + c.len));
  if (withData.length < 2) return [];
  const next = r.fut[0].st, cnt = {};
  for (let d = r.td; d <= r.td + 3; d++) {
    const inPer = d >= next, off = inPer ? d - next : d - next, fromStart = d - r.cur.s;
    withData.forEach(c => { const end = c.s + c.len, seen = new Set();
      D.forEach(x => { const n = dN(x.date); if (n < c.s - 1 || n > end + 6) return;
        const ok = d < next && r.td >= r.cur.s + 7 ? Math.abs((n - end) - off) <= 1 : Math.abs((n - c.s) - fromStart) <= 1;
        if (ok) x.sym.forEach(y => seen.add(y)); });
      seen.forEach(y => { cnt[y] = cnt[y] || new Set(); cnt[y].add(c.s); }); });
  }
  return Object.entries(cnt).map(([y, set]) => ({ y, n: set.size, of: withData.length })).filter(x => x.n >= 2 && x.n / x.of >= 0.5).sort((a, b) => b.n / b.of - a.n / a.of).slice(0, 5);
}

// ---------- strona ----------
let cyM = null, cyWho = null;
function pCycle(p) {
  const W = women(); if (!W.length) return `<div class="card"><p>Kalendarzyk pokazuje się przy kobietach i dziewczynkach (płeć „dziewczyna/kobieta” w danych osoby).</p><button class="b" onclick="go('kids')">Otwórz Rodzinę</button></div>`;
  cyWho = (p && p.id) || cyWho || W[0].id; if (!W.some(w => w.id === cyWho)) cyWho = W[0].id;
  const k = byId('children', cyWho), r = cyAnalyze(k), ph = cyPhase(r);
  const m = cyM || today().slice(0, 7);
  let h = W.length > 1 ? `<div class="chips">${W.map(w => `<button class="chip${w.id === cyWho ? ' on' : ''}" onclick="cyWho='${w.id}';render()">${esc(w.name)}</button>`).join('')}</div>` : '';
  h += `<div class="card"><div class="row"><div class="grow"><div class="mut" style="font-size:13px">${r.cur ? 'Dzień cyklu' : ''}</div><div class="big" style="font-size:34px">${r.cur ? r.day : '🌸'}</div><b style="color:${ph.c}">${esc(ph.t)}</b></div>
    <button class="b pri" onclick="cyEdit('${k.id}','${today()}')">＋ Dziś</button></div>`;
  if (r.cur) {
    const f = r.fut[0];
    h += `<div class="mut" style="margin-top:8px;line-height:1.5">🩸 Następny okres: <b style="color:var(--tx)">${esc(fmtD(nD(r.late ? r.td + 1 : f.st)))}</b>${r.late ? ' (spóźnienie)' : ` (za ${f.st - r.td} dni${r.spread != null && r.n >= 3 ? ', ±' + Math.ceil(r.spread / 2) : ''})`}<br>🌱 Okno płodne: <b style="color:var(--tx)">${esc(fmtD(nD(f.f1)))} – ${esc(fmtD(nD(f.f2)))}</b>${r.ovConf ? ' · owulacja potwierdzona temp.' : r.ovLh ? ' · wg testu LH' : ' · szacunek'}<br>📊 Średni cykl ${r.avg} dni${r.n ? ' (z ' + r.n + ')' : ' (z ustawień)'} · faza lutealna ${r.lut} · okres ${r.perAvg} dni</div>`;
  }
  const fc = cyForecast(k, r);
  if (fc.length) h += `<div style="margin-top:8px;padding:8px 10px;border-radius:12px;background:var(--chip)">🔮 <b>Najbliższe dni – zwykle u Ciebie:</b> ${fc.map(x => esc(x.y) + ' <span class="mut">(' + x.n + ' z ' + x.of + ' cykli)</span>').join(', ')}</div>`;
  else if (r.cur && r.C.length < 3) h += `<div class="mut" style="font-size:12px;margin-top:6px">🔮 Zapisuj objawy (PMS) – po 2–3 cyklach podpowiem, czego się spodziewać w danych dniach.</div>`;
  h += `<p class="mut" style="font-size:11.5px;margin:8px 0 0">Szacunki pomagają planować i zauważać zmiany – nie są metodą antykoncepcji.</p></div>`;
  h += cyCal(k, r, m);
  const A = cyAnoms(k, r);
  if (A.length) h += `<div class="card"><h3 style="margin-top:0">⚠️ Do omówienia z lekarzem</h3>${A.map(a => `<div class="it" style="padding:6px 0"><span>•</span><div class="grow">${esc(a)}</div></div>`).join('')}<div class="mut" style="font-size:11.5px">Normy wg FIGO: cykl ${isTeen(k) ? '21–45 dni (nastolatki)' : '24–38 dni'}, różnica między cyklami do 7–9 dni, krwawienie do 8 dni.</div></div>`;
  h += cyTempCard(r) + cyStats(k, r) + cyHist(k);
  h += `<div class="btns"><button class="b" onclick="cySet('${k.id}')">⚙️ Ustawienia i kalibracja</button><button class="b" onclick="cyPrint('${k.id}')">🖨 Dla ginekologa</button></div>`;
  return h;
}
function cyCal(k, r, m) {
  const [y, mo] = m.split('-').map(Number), first = dN(m + '-01'), dim = new Date(Date.UTC(y, mo, 0)).getUTCDate(), wd = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
  const by = {}; cyDays(k.id).forEach(c => by[c.date] = c);
  const inP = n => r.P.some(p => n >= p.s && n <= p.e), pred = n => r.fut && r.fut.some(f => n >= f.st && n <= f.en) && n > r.td;
  const fert = n => r.fut && r.fut.some(f => n >= f.f1 && n <= f.f2), ovd = n => r.fut && r.fut.some(f => n === f.o);
  const mn = new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  let h = `<div class="card"><div class="row" style="margin-bottom:8px"><button class="b sm" onclick="cyM='${nD(first - 1).slice(0, 7)}';render()">‹</button><b class="grow" style="text-align:center;text-transform:capitalize">${esc(mn)}</b><button class="b sm" onclick="cyM='${nD(first + dim).slice(0, 7)}';render()">›</button></div>
  <div class="cyg">${['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map(d => `<div class="cyh">${d}</div>`).join('')}${'<div></div>'.repeat(wd)}`;
  for (let i = 0; i < dim; i++) {
    const n = first + i, d = nD(n), c = by[d], fl = c && c.flow, cls = ['cyd'];
    if (fl && BLEED(fl)) cls.push('bl', 'f' + CY_FLOW.findIndex(x => x[0] === fl)); else if (inP(n)) cls.push('bl', 'f2');
    if (fl === 'plamienie') cls.push('sp');
    if (pred(n)) cls.push('pr'); if (fert(n) && !(fl && BLEED(fl))) cls.push('fe'); if (n === r.td) cls.push('td');
    const mk = (ovd(n) ? '<i class="ov">●</i>' : '') + (c && c.temp ? '<i>🌡</i>' : '') + (c && (c.sym || []).length ? '<i>•</i>' : '') + (c && c.lh === 'poz' ? '<i>LH</i>' : '') + (c && c.note ? '<i>✎</i>' : '');
    h += `<div class="${cls.join(' ')}" onclick="cyEdit('${k.id}','${d}')"><b>${i + 1}</b><span>${mk}</span></div>`;
  }
  h += `</div><div class="cyl"><span><i class="lg bl"></i>okres</span><span><i class="lg pr"></i>przewidywany</span><span><i class="lg fe"></i>płodne (szac.)</span><span><i class="ov">●</i> owulacja</span><span>🌡 temp. · • objawy · ✎ notatka</span></div></div>`;
  return h;
}
function cyTempCard(r) {
  if (!r.cur || !r.curT || r.curT.length < 2) return '';
  const T = r.curT, W = 320, H = 120, x0 = r.cur.s, xs = n => 18 + (n - x0) / Math.max(r.avg, T[T.length - 1].n - x0 + 1) * (W - 24);
  const lo = Math.min(...T.map(t => t.t)) - 0.1, hi = Math.max(...T.map(t => t.t)) + 0.1, ys = t => H - 12 - (t - lo) / (hi - lo || 1) * (H - 24);
  return `<div class="card"><h3 style="margin-top:0">🌡 Temperatura w tym cyklu</h3><svg viewBox="0 0 ${W} ${H}" width="100%">${r.cover ? `<line x1="10" x2="${W}" y1="${ys(r.cover)}" y2="${ys(r.cover)}" stroke="#0d9488" stroke-dasharray="4 3"/>` : ''}<polyline fill="none" stroke="#e11d48" stroke-width="2" points="${T.map(t => xs(t.n) + ',' + ys(t.t)).join(' ')}"/>${T.map(t => `<circle cx="${xs(t.n)}" cy="${ys(t.t)}" r="3" fill="#e11d48"/>`).join('')}<text x="2" y="12" font-size="10" fill="currentColor" opacity=".6">${fmtN(Math.round(hi * 100) / 100)}</text><text x="2" y="${H - 2}" font-size="10" fill="currentColor" opacity=".6">${fmtN(Math.round(lo * 100) / 100)}</text></svg>
  <div class="mut" style="font-size:12px">${r.ovConf ? 'Wykryto skok temperatury (reguła „3 nad 6”) – linia pokrycia na zielono.' : 'Mierz rano, przed wstaniem, o podobnej porze – po skoku temperatury aplikacja potwierdzi owulację i dopasuje fazę lutealną.'}</div></div>`;
}
function cyStats(k, r) {
  if (!r.C.length) return `<div class="card"><h3 style="margin-top:0">📊 Cykle</h3><div class="mut">Po zaznaczeniu 2 okresów pojawią się długości cykli. Przewidywania są dokładniejsze od 3 cykli.</div></div>`;
  const L = r.C.slice(-12).reverse(), mx = Math.max(...L.map(c => c.len), 40);
  return `<div class="card"><h3 style="margin-top:0">📊 Cykle</h3><div class="mut" style="margin-bottom:6px">Średnio ${r.avg} dni · najkrótszy ${Math.min(...L.map(c => c.len))} · najdłuższy ${Math.max(...L.map(c => c.len))} · okres średnio ${r.perAvg} dni</div>
  ${L.map(c => `<div style="display:flex;align-items:center;gap:8px;margin:3px 0;font-size:13px"><span style="width:74px" class="mut">${esc(fmtD(nD(c.s)))}</span><div style="flex:1;height:14px;background:var(--chip);border-radius:7px;overflow:hidden;display:flex"><div style="width:${c.per / mx * 100}%;background:#e11d48"></div><div style="width:${(c.len - c.per) / mx * 100}%;background:#f9a8d4"></div></div><b style="width:28px;text-align:right">${c.len}</b>${c.ov ? '<span title="owulacja potwierdzona">●</span>' : ''}</div>`).join('')}</div>`;
}
function cyHist(k) {
  const L = live('whist').filter(x => x.who === k.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `<div class="card"><div class="row"><h3 class="grow" style="margin:0">🩺 Historia zdrowia</h3><button class="b sm" onclick="whEdit('${k.id}')">＋ Dodaj</button></div>
  <div class="list">${L.length ? L.map(x => `<div class="it" onclick="whEdit('${k.id}','${x.id}')"><div class="grow"><b>${esc(x.title || x.type)}</b><div class="mut">${esc([x.type, x.date && fmtD(x.date), x.next && 'kontrola: ' + fmtD(x.next)].filter(Boolean).join(' · '))}</div>${x.note ? `<div class="mut" style="font-size:12px">${esc(x.note)}</div>` : ''}</div></div>`).join('') : '<div class="mut">Choroby, zabiegi, badania (cytologia, USG, mammografia), ciąże, antykoncepcja – z datą następnej kontroli i przypomnieniem.</div>'}</div></div>`;
}
function whEdit(who, id) {
  const x = id ? byId('whist', id) : { who };
  form(id ? 'Historia zdrowia' : 'Dodaj do historii', [{ k: 'type', l: 'Rodzaj', t: 'sel', o: WH_TYPES }, { k: 'title', l: 'Co (np. cytologia, laparoskopia, Hashimoto)', req: 1 }, { k: 'date', l: 'Kiedy', t: 'date' }, { k: 'note', l: 'Wynik / uwagi', t: 'area', r: 3 }, { k: 'next', l: 'Następna kontrola (przypomnienie)', t: 'date' }], x,
    v => put('whist', Object.assign(x, v, { who })), id ? { del: () => del('whist', id), delMsg: 'Usunąć wpis?' } : {});
}
function cyEdit(who, d) {
  const c = cyDay(who, d) || { who, date: d }, ch = (id, arr, sel, multi) => `<div class="chips" id="${id}" data-multi="${multi ? 1 : 0}">${arr.map(x => { const v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return `<button type="button" class="chip${(Array.isArray(sel) ? sel.includes(v) : sel === v) ? ' on' : ''}" data-v="${esc(v)}">${esc(l)}</button>`; }).join('')}</div>`;
  const k = byId('children', who), s = cyS(k);
  sheet(`<h2>${esc(fmtD(d))} · ${esc(k.name)}</h2>
  <div class="lab">🩸 Krwawienie</div>${ch('cy_fl', CY_FLOW, c.flow || '', 0)}
  <div class="lab">🌡 Temperatura po przebudzeniu (opcjonalnie)</div><div class="row" style="gap:8px"><input id="cy_t" inputmode="decimal" placeholder="np. 36,45" value="${esc(c.temp || '')}" style="flex:1"><input id="cy_tt" type="time" value="${esc(c.tt || '')}" style="width:120px"></div>
  <details${c.mucus || c.lh ? ' open' : ''}><summary class="lab" style="cursor:pointer">🔬 Śluz i test owulacyjny</summary>${ch('cy_mu', CY_MUC, c.mucus || '', 0)}<div class="lab">Test LH</div>${ch('cy_lh', [['', '—'], ['neg', 'negatywny'], ['poz', 'pozytywny']], c.lh || '', 0)}</details>
  <div class="lab">PMS i objawy</div>${ch('cy_sy', CY_SYM, c.sym || [], 1)}<input id="cy_sx" placeholder="inne (po przecinku)" value="${esc((c.sym || []).filter(x => !CY_SYM.includes(x)).join(', '))}">
  <div class="lab">Samopoczucie</div>${ch('cy_mo', CY_MOOD.map(([e, t]) => [t, e + ' ' + t]), c.mood || '', 0)}
  ${s.remPill ? `<label class="row" style="margin:8px 0"><input type="checkbox" id="cy_pi"${c.pill ? ' checked' : ''}> 💊 Tabletka wzięta</label>` : ''}
  <label>Notatka<textarea id="cy_no" rows="2">${esc(c.note || '')}</textarea></label>
  <div class="btns"><button class="b" onclick="closeSheet()">Anuluj</button><span style="flex:1"></span><button class="b pri" id="cy_ok">Zapisz</button></div>`);
  const on = id => $$('#' + id + ' .chip.on').map(b => b.dataset.v);
  $('#cy_ok').onclick = () => {
    const t = $('#cy_t').value.trim().replace(',', '.');
    if (t && !(+t > 34 && +t < 39)) { toast('Temperatura poza zakresem 34–39 °C'); return; }
    const v = { flow: on('cy_fl')[0] || '', temp: t, tt: $('#cy_tt').value, mucus: on('cy_mu')[0] || '', lh: on('cy_lh')[0] || '', sym: on('cy_sy').concat($('#cy_sx').value.split(',').map(x => x.trim()).filter(Boolean)), mood: on('cy_mo')[0] || '', pill: $('#cy_pi') && $('#cy_pi').checked ? 1 : 0, note: $('#cy_no').value.trim() };
    const empty = !v.flow && !v.temp && !v.mucus && !v.lh && !v.sym.length && !v.mood && !v.pill && !v.note;
    if (empty) { if (c.id) del('cycle', c.id); } else put('cycle', Object.assign(c, v));
    closeSheet(); render(); pushCycle();
  };
}
function cySet(who) {
  const k = byId('children', who), s = cyS(k), r = cyAnalyze(k);
  form('Kalendarzyk – ' + k.name, [
    { k: 'len', l: `Typowa długość cyklu (dni) – używana, dopóki nie ma 2 zapisanych okresów${r.n ? '; teraz z danych: ' + r.avg : ''}`, t: 'number' },
    { k: 'per', l: 'Typowa długość okresu (dni)', t: 'number' },
    { k: 'lut', l: `Faza lutealna (dni, zwykle ok. 14)${r.C.some(c => c.lut) ? ' – z temperatury/LH wyliczono: ' + r.lut : ''}`, t: 'number' },
    { k: 'n', l: 'Ile ostatnich cykli liczyć do średniej', t: 'number' },
    { k: 'remP', l: 'Przypomnij o okresie (ile dni wcześniej, 0 = nie)', t: 'number' },
    { k: 'remT', l: 'Przypomnienie o pomiarze temperatury (godzina, puste = nie)', t: 'time' },
    { k: 'remPill', l: 'Przypomnienie o tabletce (godzina, puste = nie)', t: 'time' },
    { k: 'shopPad', l: '3 dni przed okresem dopisz do zakupów podpaski i czekoladę Goplana', t: 'chk' },
    { k: 'priv', l: 'Prywatne – nie pokazuj na Pulpicie ani w widżecie', t: 'chk' }
  ], s, v => { k.cyc = Object.assign({}, s, v); put('children', k); pushCycle(); });
  setTimeout(() => { const f = $('#sheet h2'); if (f) f.insertAdjacentHTML('afterend', '<p class="mut" style="font-size:12.5px">Kalibracja: zaznaczaj pierwszy i kolejne dni każdego okresu. Od 3 cykli średnia liczy się sama. Pomiar temperatury rano lub testy LH potwierdzają owulację i dopasowują fazę lutealną – wtedy okno płodne jest dokładniejsze.</p>'); }, 0);
}
function cyPrint(who) {
  const k = byId('children', who), r = cyAnalyze(k), A = cyAnoms(k, r), H = live('whist').filter(x => x.who === who).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const D = cyDays(who).filter(c => dN(c.date) >= r.td - 186), sy = {}; D.forEach(c => (c.sym || []).forEach(x => sy[x] = (sy[x] || 0) + 1));
  printHtml(`<!doctype html><meta charset="utf-8"><style>${PRINT_CSS}</style><h1 style="font-size:22px">Kalendarzyk – ${esc(k.name)}</h1><div class="mut">Przygotowano ${esc(fmtD(today()))}</div>
  <h3>Podsumowanie</h3><p>Ostatnia miesiączka: <b>${r.cur ? esc(fmtD(nD(r.cur.s))) : '—'}</b> · średni cykl ${r.avg} dni (z ${r.n}) · okres średnio ${r.perAvg} dni${r.spread != null ? ' · różnica najkr./najdł. ' + r.spread + ' dni' : ''}</p>
  ${r.C.length ? `<table><tr><th>Początek</th><th>Długość cyklu</th><th>Krwawienie</th><th>Owulacja</th><th>Plamienia</th></tr>${r.C.slice(-12).reverse().map(c => `<tr><td>${esc(fmtD(nD(c.s)))}</td><td>${c.len} dni</td><td>${c.per} dni</td><td>${c.ov ? 'dz. ' + (c.ov - c.s + 1) : '—'}</td><td>${c.spot || ''}</td></tr>`).join('')}</table>` : ''}
  ${A.length ? `<h3>Uwagi</h3><ul>${A.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
  ${Object.keys(sy).length ? `<h3>Objawy (ostatnie 6 mies.)</h3><p>${Object.entries(sy).sort((a, b) => b[1] - a[1]).map(([x, n]) => esc(x) + ' (' + n + ' dni)').join(', ')}</p>` : ''}
  ${H.length ? `<h3>Historia zdrowia</h3><table><tr><th>Kiedy</th><th>Co</th><th>Uwagi</th></tr>${H.map(x => `<tr><td>${esc(x.date ? fmtD(x.date) : '')}</td><td>${esc(x.title || '')}<br><small>${esc(x.type || '')}</small></td><td>${esc(x.note || '')}${x.next ? '<br>kontrola: ' + esc(fmtD(x.next)) : ''}</td></tr>`).join('')}</table>` : ''}`, 'Kalendarzyk ' + k.name);
}
document.head.insertAdjacentHTML('beforeend', `<style>.cyg{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.cyh{text-align:center;font-size:11px;color:var(--mut);font-weight:700}
.cyd{aspect-ratio:1;border-radius:12px;border:1px solid var(--ln);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;font-size:14px;position:relative}
.cyd span{font-size:9px;line-height:1;display:flex;gap:1px;min-height:9px}.cyd i{font-style:normal}.cyd.bl{background:#e11d48;color:#fff;border-color:#e11d48}.cyd.f1{background:#fecdd3;color:#9f1239}.cyd.f2{background:#fb7185;border-color:#fb7185}.cyd.f3{background:#e11d48}.cyd.f4{background:#9f1239;border-color:#9f1239}
.cyd.sp{box-shadow:inset 0 0 0 2px #fb7185}.cyd.pr{border:2px dashed #e11d48}.cyd.fe{background:rgba(13,148,136,.18);border-color:rgba(13,148,136,.5)}.cyd.td{outline:2.5px solid var(--pri);outline-offset:1px}.ov{color:#0d9488}.cyd.bl .ov{color:#fff}
.cyl{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:11.5px;color:var(--mut);margin-top:8px}.lg{display:inline-block;width:11px;height:11px;border-radius:4px;margin-right:4px;vertical-align:-1px}.lg.bl{background:#e11d48}.lg.pr{border:2px dashed #e11d48}.lg.fe{background:rgba(13,148,136,.3)}</style>`);
PAGES.cycle = { r: p => pCycle(p), title: () => '🌸 Kalendarzyk' };


// ---------- Pulpit, osoba, Zdrowie, przypomnienia, widżet ----------
function cyLine(k) {
  const r = cyAnalyze(k); if (!r.cur) return null; const ph = cyPhase(r), f = r.fut[0];
  const fc = cyForecast(k, r);
  return { n: k.name, l1: 'Dzień ' + r.day + ' · ' + ph.t, l2: (r.late ? 'Okres spóźnia się ' + r.late + ' dni' : 'Okres ~' + fmtD(nD(f.st)) + ' (za ' + (f.st - r.td) + ' dni)') + (fc.length ? ' · możliwe: ' + fc.slice(0, 2).map(x => x.y).join(', ') : ''), c: ph.c, id: k.id };
}
{ const d0 = TABS.dash.r; TABS.dash.r = function () {
  let h = d0.apply(this, arguments); const L = women().filter(k => !cyS(k).priv).map(cyLine).filter(Boolean); if (!L.length) return h;
  const card = `<div class="card" onclick="openP({t:'cycle'})" style="cursor:pointer"><h2>🌸 Kalendarzyk</h2>${L.map(x => `<div style="margin:6px 0"><b>${esc(x.n)}</b> <span style="color:${x.c};font-weight:700">${esc(x.l1)}</span><div class="mut" style="font-size:13px">${esc(x.l2)}</div></div>`).join('')}</div>`;
  const i = h.indexOf('<div class="qt">'); if (i < 0) return card + h; const j = h.indexOf('</div>', i); return h.slice(0, j + 6) + card + h.slice(j + 6);
}; }
{ const pc0 = pChild; pChild = function (id) { const k = byId('children', id), h = pc0.apply(this, arguments); if (!k || !women().some(w => w.id === id)) return h; const x = cyLine(k);
  return `<div class="card" onclick="openP({t:'cycle',id:'${id}'})" style="cursor:pointer;display:flex;align-items:center;gap:12px"><span style="font-size:28px">🌸</span><div class="grow"><b>Kalendarzyk</b><div class="mut">${x ? esc(x.l1 + ' · ' + x.l2) : 'Zaznacz pierwszy dzień okresu'}</div></div><span class="mut">›</span></div>` + h; }; }
{ const ea0 = window.extraAlarms; window.extraAlarms = now => {
  const L = ea0 ? ea0(now) : [];
  women().forEach(k => { const s = cyS(k), r = cyAnalyze(k);
    if (r.cur && +s.remP > 0 && !r.late) { const t = new Date(nD(r.fut[0].st - s.remP) + 'T09:00').getTime(); if (t > now) L.push({ id: 'cyP' + k.id, t, ti: '🌸 Kalendarzyk', tx: k.name + ': okres za ok. ' + s.remP + ' dni' }); }
    for (let i = 0; i < 7; i++) { const d = isoD(new Date(now + i * 864e5));
      if (s.remT) { const t = new Date(d + 'T' + s.remT).getTime(); if (t > now) L.push({ id: 'cyT' + k.id + d, t, ti: '🌡 Pomiar temperatury', tx: k.name + ': zmierz temperaturę przed wstaniem' }); }
      if (s.remPill) { const t = new Date(d + 'T' + s.remPill).getTime(); if (t > now) L.push({ id: 'cyPi' + k.id + d, t, ti: '💊 Tabletka', tx: k.name + ': pora na tabletkę' }); } } });
  live('whist').filter(x => x.next).forEach(x => { const t = new Date(nD(dN(x.next) - 7) + 'T09:00').getTime(); if (t > now && t - now < 30 * 864e5) L.push({ id: 'wh' + x.id, t, ti: '🩺 Kontrola za tydzień', tx: kidName(x.who) + ': ' + (x.title || x.type) + ' – ' + fmtD(x.next) }); });
  return L;
}; }
// widżet Androida „Kalendarzyk”
let cyPT = 0;
function pushCycle() { if (!N || !N.cycleWidget) return; clearTimeout(cyPT); cyPT = setTimeout(() => { try { N.cycleWidget(JSON.stringify(women().filter(k => !cyS(k).priv).map(cyLine).filter(Boolean))); } catch (e) { } }, 600); }
{ const r0 = render; render = function () { const x = r0.apply(this, arguments); pushCycle(); return x; }; }
