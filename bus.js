'use strict';
/* 🚌 Autobusy – rozkłady z przystanków (ręcznie lub ze zdjęcia tabliczki, OCR), następne odjazdy, połączenie z planem lekcji (na który autobus do szkoły i z powrotem) */
const BUS_STOPS = ['Wtórek PKS', 'Lewiatan', 'Lotnicza Poznańska'], BUS_DT = [['wd', 'Dni robocze'], ['sat', 'Soboty'], ['sun', 'Niedziele i święta']];
const busAll = () => live('bus').sort((a, b) => (a.stop || '').localeCompare(b.stop || '') || String(a.line).localeCompare(String(b.line), 'pl', { numeric: true }));
const busKey = d => (typeof aptHoliday === 'function' && aptHoliday(d)) || d.getDay() === 0 ? 'sun' : d.getDay() === 6 ? 'sat' : 'wd';
const bm = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
const bt = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
// godziny z tekstu: „5:12 6.40” albo tabliczka „6 | 12 42 55” (godzina + minuty)
function busParse(t) {
  const out = new Set(); String(t || '').split(/\n/).forEach(line => {
    const L = line.replace(/[|;,]/g, ' ').replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, '0').trim(); if (!L) return;
    const full = L.match(/\b\d{1,2}[:.]\d{2}\b/g);
    if (full) { full.forEach(x => { const [h, m] = x.split(/[:.]/).map(Number); if (h < 24 && m < 60) out.add(h * 60 + m); }); return; }
    const tk = L.split(/\s+/).filter(Boolean), h = +tk[0];
    if (/^\d{1,2}$/.test(tk[0]) && h < 24) tk.slice(1).forEach(m => { const x = m.match(/^(\d{2})/); if (x && +x[1] < 60) out.add(h * 60 + +x[1]); });
  });
  return [...out].sort((a, b) => a - b).map(bt);
}
function busNext(b, from, n = 3) { // najbliższe odjazdy od daty „from”
  const res = []; for (let dd = 0; dd < 3 && res.length < n; dd++) {
    const d = new Date(from); d.setDate(d.getDate() + dd); const L = (b[busKey(d)] || []).map(bm), now = dd ? -1 : from.getHours() * 60 + from.getMinutes();
    L.filter(m => m >= now).forEach(m => { if (res.length < n) res.push({ m, dd, t: bt(m), inMin: dd ? null : m - now }); });
  } return res;
}
const busTxt = x => x.dd === 1 ? 'jutro ' + x.t : x.dd > 1 ? 'pojutrze ' + x.t : x.inMin <= 0 ? 'teraz' : x.inMin < 60 ? x.t + ' (za ' + x.inMin + ' min)' : x.t;
const busName = b => `${b.line ? '🚌 ' + b.line : '🚌'} ${b.stop}${b.dir ? ' → ' + b.dir : ''}`;

// ---------- strona „Autobusy” ----------
function vBus() {
  const L = busAll(), d = new Date();
  let h = `<div class="card"><div class="rowb"><h2 style="margin:0">🚌 Autobusy</h2><button class="b pri sm" onclick="busEdit()">＋ Rozkład</button></div><div class="mut" style="font-size:13px">Dodaj rozkład z przystanku – zdjęciem tabliczki albo ręcznie. Przypiszesz go dziecku w planie lekcji (🚌 Dojazd).</div></div>`;
  if (!L.length) h += `<div class="card mut">Brak rozkładów. Stuknij „＋ Rozkład”.</div>`;
  L.forEach(b => { const N = busNext(b, d, 4), old = b.valid && (Date.now() - new Date(b.valid)) > 300 * 864e5;
    h += `<div class="card"><div class="rowb"><b style="font-size:17px">${esc(busName(b))}</b><button class="b sm" onclick="busEdit('${b.id}')">✎</button></div>
    ${N.length ? `<div style="margin:6px 0"><span style="font-size:22px;font-weight:800;color:#22c55e">${esc(busTxt(N[0]))}</span>${N.slice(1).map(x => ` <span class="mut">· ${esc(busTxt(x))}</span>`).join('')}</div>` : '<div class="mut">Brak odjazdów w najbliższych dniach</div>'}
    <details><summary class="mut" style="font-size:13px">Cały rozkład${b.valid ? ' · ważny od ' + esc(fmtD(b.valid)) : ''}${old ? ' ⚠️ może być nieaktualny' : ''}</summary>${BUS_DT.map(([k, l]) => `<div style="margin-top:6px"><b style="font-size:13px">${l}${busKey(d) === k ? ' (dziś)' : ''}</b><div style="font-size:14px;line-height:1.7">${(b[k] || []).map(t => `<span style="display:inline-block;min-width:46px">${t}</span>`).join('') || '<span class="mut">—</span>'}</div></div>`).join('')}</details></div>`; });
  return h;
}
PAGES.bus = { r: vBus, title: () => 'Autobusy' };
if (typeof TILES !== 'undefined' && !TILES.some(t => t.k === 'bus')) TILES.push({ k: 'bus', ic: '🚌', c: '#2563eb', t: 'Autobusy', on: "openP({t:'bus'})" });
if (typeof dashSub !== 'undefined' || true) { const s0 = window.dashSub; window.dashSub = () => { const o = s0 ? s0() : {}, L = busAll(); if (!L.length) return Object.assign(o, { bus: ['dodaj rozkład'] });
  const n = L.map(b => ({ b, x: busNext(b, new Date(), 1)[0] })).filter(z => z.x && !z.x.dd).sort((a, b) => a.x.m - b.x.m)[0];
  return Object.assign(o, { bus: [n ? `${n.b.line || ''} ${n.b.stop}: ${n.x.t}` : 'dziś już nic'] }); }; }

// ---------- dodawanie / edycja (zdjęcie tabliczki → OCR → tabelka do poprawy) ----------
let BE = null;
function busEdit(id) {
  const b = id ? byId('bus', id) : null; BE = b ? JSON.parse(JSON.stringify(b)) : { stop: '', line: '', dir: '', valid: today(), wd: [], sat: [], sun: [] }; busDlg();
}
function busDlg() {
  const b = BE;
  sheet(`<h2>🚌 ${b.id ? 'Rozkład' : 'Nowy rozkład'}</h2>
  <label>Przystanek<input id="beS" list="beSL" value="${esc(b.stop)}" placeholder="np. Wtórek PKS"><datalist id="beSL">${[...new Set(BUS_STOPS.concat(busAll().map(x => x.stop)))].map(x => `<option>${esc(x)}</option>`).join('')}</datalist></label>
  <div class="row" style="gap:8px"><label style="flex:1">Linia<input id="beL" value="${esc(b.line)}" placeholder="np. 6" inputmode="numeric"></label><label style="flex:2">Kierunek<input id="beD" value="${esc(b.dir)}" placeholder="np. Lotnicza"></label></div>
  <label>Ważny od<input id="beV" type="date" value="${esc(b.valid || '')}"></label>
  <div class="warn" style="margin:8px 0">📷 Zrób zdjęcie tabliczki – osobno dla każdej kolumny (dni robocze / soboty / niedziele), albo całości i popraw godziny poniżej.</div>
  ${BUS_DT.map(([k, l]) => `<div style="margin-top:8px"><div class="rowb"><b>${l}</b><span><button class="b sm" onclick="busShot('${k}')">📷 Ze zdjęcia</button></span></div>
    <textarea id="be_${k}" rows="3" style="width:100%;box-sizing:border-box;font-size:15px" placeholder="np. 5:12 6:40 7:42 … albo jak na tabliczce: 6 12 40 (godzina, potem minuty)">${(b[k] || []).join(' ')}</textarea><div class="mut" style="font-size:12px" id="bc_${k}">${(b[k] || []).length} odjazdów</div></div>`).join('')}
  <div class="row2">${b.id ? `<button class="b" onclick="busDel()">🗑</button>` : ''}<button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" onclick="busSave()">Zapisz</button></div>`);
  BUS_DT.forEach(([k]) => { const t = $('#be_' + k); t.oninput = () => { $('#bc_' + k).textContent = busParse(t.value).length + ' odjazdów (po zapisaniu ułożą się po kolei)'; }; });
}
function busKeep() { BE.stop = $('#beS').value.trim(); BE.line = $('#beL').value.trim(); BE.dir = $('#beD').value.trim(); BE.valid = $('#beV').value; BUS_DT.forEach(([k]) => BE[k] = busParse($('#be_' + k).value)); }
async function busShot(k) {
  busKeep(); const fs = await pickFiles('image/*', false); if (!fs.length) return busDlg();
  let img; try { img = (await imgPrep(fs[0])).full; } catch (e) { toast('Nie udało się wczytać zdjęcia'); return busDlg(); }
  sheet(`<h2>📷 Czytam rozkład…</h2><img src="${img}" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px"><div class="bar" style="margin:12px 0"><i id="ocrBar" style="width:3%"></i></div><div class="mut">Pierwsze uruchomienie trwa dłużej.</div>`);
  try { const t = await ocrText(img, m => { if (m.progress != null && $('#ocrBar')) $('#ocrBar').style.width = Math.max(3, Math.round(m.progress * 100)) + '%'; });
    const got = busParse(t); BE[k] = [...new Set((BE[k] || []).concat(got))].sort((a, b) => bm(a) - bm(b)); toast(got.length ? 'Odczytano ' + got.length + ' godzin – sprawdź!' : 'Nie znalazłem godzin – wpisz ręcznie');
    if (!BE.line) { const m = t.match(/linia\s*(\d{1,3})|^\s*(\d{1,3})\s*$/im); if (m) BE.line = m[1] || m[2]; }
  } catch (e) { toast('Skaner: ' + (e.message || e)); }
  busDlg();
}
function busSave() { busKeep(); if (!BE.stop) return toast('Wpisz przystanek'); if (!BE.wd.length && !BE.sat.length && !BE.sun.length) return toast('Dodaj choć jedną godzinę'); put('bus', BE); BE = null; closeSheet(); render(); toast('Zapisano rozkład ✓'); }
function busDel() { if (!BE || !BE.id || !confirm('Usunąć ten rozkład?')) return; del('bus', BE.id); BE = null; closeSheet(); render(); }

// ---------- połączenie z planem lekcji: który autobus do szkoły i z powrotem ----------
// l.commute = { to: busId, ride: min jazdy, walk: min z przystanku do szkoły, back: busId, bwalk: min ze szkoły na przystanek }
function busPlan(l, d, r) { // r = lesDay(l, d) dla dnia tygodnia
  const C = (l && l.commute) || {}, out = {}; if (!r || !r.rows.length) return out; const date = new Date(); const dw = (date.getDay() + 6) % 7 + 1; if (dw !== d) date.setDate(date.getDate() + ((d - dw + 7) % 7));
  date.setHours(0, 0, 0, 0); const key = busKey(date);
  const to = C.to && byId('bus', C.to); if (to) { const need = bm(r.in) - (+C.ride || 15) - (+C.walk || 5); const L = (to[key] || []).map(bm).filter(m => m <= need); if (L.length) out.to = { b: to, t: bt(L[L.length - 1]), arr: bt(L[L.length - 1] + (+C.ride || 15)) }; }
  const bk = C.back && byId('bus', C.back); if (bk) { const from = bm(r.out) + (+C.bwalk || 5); const L = (bk[key] || []).map(bm).filter(m => m >= from); if (L.length) out.back = { b: bk, t: bt(L[0]) }; }
  return out;
}
const busLine = (bp, big) => !bp.to && !bp.back ? '' : `<div style="font-size:${big ? 18 : 13}px;margin-top:2px">${bp.to ? `🚌 do szkoły: <b>${esc(bp.to.b.line || '')} o ${bp.to.t}</b> <span class="mut">(${esc(bp.to.b.stop)})</span>` : ''}${bp.to && bp.back ? ' · ' : ''}${bp.back ? `powrót: <b>${esc(bp.back.b.line || '')} o ${bp.back.t}</b> <span class="mut">(${esc(bp.back.b.stop)})</span>` : ''}</div>`;
function commuteBox(id) {
  const l = lessonsOf(id) || {}, C = l.commute || {}, L = busAll(), td = 'style="padding:4px"';
  const sel = (k, v) => `<select onchange="busCm('${id}','${k}',this.value)" style="width:100%"><option value="">— brak / pieszo / autem —</option>${L.map(b => `<option value="${b.id}"${b.id === v ? ' selected' : ''}>${esc(busName(b))}</option>`).join('')}</select>`;
  const num = (k, v, list) => `<select onchange="busCm('${id}','${k}',+this.value)" style="width:auto">${list.map(x => `<option${+x === +v ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  return `<details style="margin:8px 0;background:var(--chip);border-radius:12px;padding:8px 10px"${C.to || C.back ? '' : ''}><summary><b>🚌 Dojazd autobusem</b> <span class="mut">${C.to || C.back ? '– ustawiony' : '– opcjonalnie'}</span></summary>
    ${L.length ? `<table style="width:100%;border-collapse:collapse;margin-top:6px"><tr><td ${td} colspan="2"><b>Do szkoły</b>${sel('to', C.to)}</td></tr><tr><td ${td}>jazda ${num('ride', C.ride || 15, [5, 10, 15, 20, 25, 30, 40, 50, 60])} min</td><td ${td}>z przystanku do szkoły ${num('walk', C.walk || 5, [0, 3, 5, 10, 15, 20])} min</td></tr>
    <tr><td ${td} colspan="2"><b>Powrót</b>${sel('back', C.back)}</td></tr><tr><td ${td} colspan="2">ze szkoły na przystanek ${num('bwalk', C.bwalk || 5, [0, 3, 5, 10, 15, 20])} min</td></tr></table>
    <div class="mut" style="font-size:12px">Aplikacja sama dobierze autobus: do szkoły – ostatni, którym zdąży na pierwszą lekcję; powrót – pierwszy po wyjściu ze szkoły.</div>` : `<div class="mut" style="margin-top:6px">Najpierw dodaj rozkład: Pulpit → 🚌 Autobusy → ＋ Rozkład.</div>`}</details>`;
}
window.busCm = (id, k, v) => { const l = lessonsOf(id) || { who: id }; l.commute = Object.assign({}, l.commute, { [k]: v }); put('lessons', l); if (typeof LE !== 'undefined' && LE) lessonsDlg(id); };
