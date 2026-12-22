'use strict';
// Rok szkolny: początek i koniec, dni wolne, „spakuj na dzień”. Domyślnie kalendarz MEN 2026/2027, ferie warmińsko-mazurskie.
const ROK0 = {
  start: '2026-09-01', end: '2027-06-25',
  off: [
    { od: '2026-11-11', do: '2026-11-11', n: 'Święto Niepodległości', all: 1 },
    { od: '2026-12-23', do: '2026-12-31', n: 'Zimowa przerwa świąteczna' },
    { od: '2026-12-24', do: '2026-12-26', n: 'Boże Narodzenie', all: 1 },
    { od: '2027-01-01', do: '2027-01-01', n: 'Nowy Rok', all: 1 },
    { od: '2027-01-06', do: '2027-01-06', n: 'Trzech Króli', all: 1 },
    { od: '2027-02-15', do: '2027-02-28', n: 'Ferie zimowe' },
    { od: '2027-03-25', do: '2027-03-30', n: 'Wiosenna przerwa świąteczna' },
    { od: '2027-03-29', do: '2027-03-29', n: 'Poniedziałek Wielkanocny', all: 1 },
    { od: '2027-05-03', do: '2027-05-03', n: 'Święto Konstytucji', all: 1 },
    { od: '2027-05-27', do: '2027-05-27', n: 'Boże Ciało', all: 1 }
  ]
};
const rok = () => Object.assign({ packs: [], pre: {} }, ROK0, fam().rok || {});
function rokSave(patch) { const f = fam(); f.rok = Object.assign(rok(), patch); put('family', f); rokPack(); }
// przedszkole: wolne tylko w święta (i dni oznaczone „też przedszkole”); domyślnie wg wieku – do 7. roku szkoła nie obowiązuje
function isPre(kid) { const k = byId('children', kid); if (!k) return false; const v = rok().pre[kid]; return v != null ? !!v : !!k.birth && +k.birth.slice(0, 4) >= +rok().start.slice(0, 4) - 6; }
function freeDay(date, kid) {
  const r = rok(), pre = kid && isPre(kid);
  const hit = r.off.filter(o => date >= o.od && date <= (o.do || o.od) && (!pre || o.all));
  if (hit.length) return hit[hit.length - 1].n || 'wolne';
  if (!pre && (date < r.start || date > r.end) && date.slice(5, 7) >= '06' && date.slice(5, 7) <= '08') return 'wakacje';
  return '';
}
const packsOn = date => rok().packs.filter(p => p.date === date);
function rokPack() { if (window.FRAME || !S.url || typeof packSync !== 'function') return; live('lessons').forEach(l => packSync(l.who)); }
setTimeout(rokPack, 8000);

function rokDlg() {
  const r = rok(), ks = kids().filter(k => !isAdult(k)), tm = isoD(new Date(Date.now() + 864e5));
  const d = x => fmtD(x).replace(/ \d{4}$/, '');
  sheet(`<h2>🎓 Rok szkolny</h2>
  <div class="grid2"><label>Początek<input id="rkS" type="date" value="${r.start}"></label><label>Koniec zajęć<input id="rkE" type="date" value="${r.end}"></label></div>
  <h3>🎒 Spakuj na dzień</h3>
  ${r.packs.filter(p => p.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).map(p => `<div class="it" style="display:flex;align-items:center;gap:10px"><div class="grow" style="flex:1"><b>${esc(p.what)}</b><div class="mut">${d(p.date)} · ${esc(p.kid ? kidName(p.kid) : 'wszyscy')}</div></div><button class="b sm" data-pd="${p.id}">✕</button></div>`).join('')}
  <label>Co<input id="rkW" placeholder="np. biała koszulka"></label>
  <div class="grid2"><label>Na kiedy<input id="rkD" type="date" value="${tm}"></label><label>Kto<select id="rkK"><option value="">wszyscy</option>${opt(ks.map(k => [k.id, k.name]), '')}</select></label></div>
  <button class="b pri" id="rkP" style="width:100%">＋ Dodaj do spakowania</button>
  <h3>Kto gdzie chodzi</h3>
  ${ks.map(k => `<div class="it" style="display:flex;align-items:center;gap:10px"><div class="grow" style="flex:1"><b>${esc(k.name)}</b></div><select data-pre="${k.id}" style="width:auto;margin:0"><option value="0"${isPre(k.id) ? '' : ' selected'}>szkoła</option><option value="1"${isPre(k.id) ? ' selected' : ''}>przedszkole</option></select></div>`).join('')}
  <h3>Dni wolne</h3>
  ${r.off.map((o, i) => ({ o, i })).filter(x => (x.o.do || x.o.od) >= today()).sort((a, b) => a.o.od.localeCompare(b.o.od)).map(({ o, i }) => `<div class="it" style="display:flex;align-items:center;gap:10px"><div class="grow" style="flex:1"><b>${esc(o.n)}</b><div class="mut">${d(o.od)}${o.do && o.do !== o.od ? ' – ' + d(o.do) : ''}${o.all ? ' · też przedszkole' : ''}</div></div><button class="b sm" data-od="${i}">✕</button></div>`).join('')}
  <label>Nowy wolny dzień – nazwa<input id="rkN" placeholder="np. dzień dyrektorski"></label>
  <div class="grid2"><label>Od<input id="rkA" type="date"></label><label>Do<input id="rkB" type="date"></label></div>
  <label class="row" style="gap:8px"><input type="checkbox" id="rkAll"> przedszkole też nie pracuje</label>
  <button class="b" id="rkO" style="width:100%">＋ Dodaj wolne</button>
  <div class="btns" style="margin-top:12px"><span style="flex:1"></span><button class="b pri" onclick="closeSheet();render()">Gotowe</button></div>`);
  const re = () => { const y = $('#sheet').scrollTop; rokDlg(); $('#sheet').scrollTop = y; };
  $('#rkS').onchange = e => e.target.value && rokSave({ start: e.target.value });
  $('#rkE').onchange = e => e.target.value && rokSave({ end: e.target.value });
  $('#rkP').onclick = () => { const what = $('#rkW').value.trim(), date = $('#rkD').value; if (!what || !date) { toast('Wpisz co i na kiedy'); return; } rokSave({ packs: rok().packs.filter(p => p.date >= today()).concat({ id: uid(), what, date, kid: $('#rkK').value }) }); re(); };
  $('#rkO').onclick = () => { const od = $('#rkA').value, n = $('#rkN').value.trim() || 'Wolne'; if (!od) { toast('Wybierz datę „od”'); return; } const to = $('#rkB').value; rokSave({ off: rok().off.concat({ od, do: to >= od ? to : od, n, all: $('#rkAll').checked ? 1 : 0 }) }); re(); };
  document.querySelectorAll('#sheet [data-pd]').forEach(b => b.onclick = () => { rokSave({ packs: rok().packs.filter(p => p.id !== b.dataset.pd) }); re(); });
  document.querySelectorAll('#sheet [data-od]').forEach(b => b.onclick = () => { rokSave({ off: rok().off.filter((_, i) => i !== +b.dataset.od) }); re(); });
  document.querySelectorAll('#sheet [data-pre]').forEach(s => s.onchange = () => { const pre = Object.assign({}, rok().pre); pre[s.dataset.pre] = +s.value; rokSave({ pre }); });
}
{ const m0 = vMore; vMore = function () { return `<div class="card"><h2>🎓 Rok szkolny</h2><div class="mut">Dni wolne, ferie i „spakuj na jutro”</div><div class="btns"><button class="b pri" onclick="rokDlg()">Otwórz</button></div></div>` + m0.apply(this, arguments); }; }
{ const t0 = TABS.dash.r; TABS.dash.r = function () {
  const tm = isoD(new Date(Date.now() + 864e5)), P = packsOn(tm), ks = kids().filter(k => !isAdult(k));
  const free = ks.some(k => !isPre(k.id)) ? freeDay(tm, ks.find(k => !isPre(k.id)).id) : '';
  const weekend = [0, 6].includes(new Date(tm + 'T12:00').getDay());
  let c = '';
  if (P.length || (free && !weekend)) c = `<div class="card" onclick="rokDlg()">${free && !weekend ? `<div>🏖 <b>Jutro wolne od szkoły:</b> ${esc(free)}</div>` : ''}${P.map(p => `<div>🎒 <b>Na jutro spakuj:</b> ${esc(p.what)}${p.kid ? ' (' + esc(kidName(p.kid)) + ')' : ''}</div>`).join('')}</div>`;
  return c + t0.apply(this, arguments);
}; }
{ const ea = window.extraAlarms; window.extraAlarms = now => {
  const L = ea ? ea(now) : [];
  rok().packs.forEach(p => { const t = new Date(p.date + 'T19:00').getTime() - 864e5; if (t > now && t - now < 7 * 864e5) L.push({ id: 'pack' + p.id, t, ti: '🎒 Spakuj na jutro', tx: p.what + (p.kid ? ' (' + kidName(p.kid) + ')' : '') }); });
  return L;
}; }
