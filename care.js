'use strict';
/* AS Rodzina – przebieg choroby (temperatura + podania leków), kto wpisał, baza leków w kategoriach, nowa szata */

document.head.insertAdjacentHTML('beforeend', `<style>
:root{--bg:#f2f4f8;--pri:#1d4f7a;--pri2:#2a86b0;--acc:#f0745e;--chip:#e9eef5;--ln:#e3e8ef}
@media (prefers-color-scheme:dark){:root{--bg:#0c131b;--card:#152130;--chip:#1f2d3e;--ln:#24354a;--pri:#6cb6e6;--pri2:#4fc3d9}}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
header{background:linear-gradient(120deg,#143757,#1d4f7a 55%,#2a86b0);box-shadow:0 2px 10px rgba(10,30,55,.18)}
@media (prefers-color-scheme:dark){header{background:linear-gradient(120deg,#0d2034,#163b5c)}}
header h1{font-weight:700;letter-spacing:.2px}
.card{border-radius:18px;border:1px solid rgba(20,40,70,.05);box-shadow:0 1px 2px rgba(16,32,56,.05),0 6px 18px rgba(16,32,56,.06)}
@media (prefers-color-scheme:dark){.card{border-color:#1f3044;box-shadow:none}}
h2{font-weight:700;letter-spacing:.1px}
.b{border-radius:12px;transition:transform .08s}.b:active{transform:scale(.97)}
.b.pri{background:linear-gradient(135deg,var(--pri),var(--pri2));box-shadow:0 2px 8px rgba(29,79,122,.25)}
.chip{border-radius:999px}.chip.on{background:linear-gradient(135deg,var(--pri),var(--pri2));border-color:transparent}
.tag{border-radius:999px;padding:2px 9px}
nav{background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(10px)}
nav button.on b{transform:translateY(-1px)}
nav button.on{color:var(--pri)}
.ck{border-radius:9px}
.av{box-shadow:0 2px 6px rgba(0,0,0,.15)}
.tline{position:relative;padding-left:18px}.tline:before{content:"";position:absolute;left:6px;top:4px;bottom:4px;width:2px;background:var(--ln)}
.tev{position:relative;display:flex;gap:10px;align-items:flex-start;padding:7px 0}
.tev:before{content:"";position:absolute;left:-16px;top:14px;width:10px;height:10px;border-radius:50%;background:var(--dot,#94a3b8);box-shadow:0 0 0 3px var(--card)}
.tev .tm{font-variant-numeric:tabular-nums;font-weight:700;min-width:44px}
.bigt{font-size:34px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.catc .chip{font-size:13px}
</style>`);

// ---------- kto wpisuje (widać „Ania podała / Alan podał”) ----------
function askMe() {
  sheet(`<h2>👋 Jak masz na imię?</h2><p class="mut">Przy każdym wpisie (lek, temperatura, zakupy) będzie widać, kto go dodał – przydaje się, gdy oboje rodzice prowadzą aplikację.</p><input id="meIn" placeholder="np. Alan" value="${esc(S.me || '')}"><div class="btns" style="margin-top:12px"><span style="flex:1"></span><button class="b pri" id="meOk">Zapisz</button></div>`);
  $('#meOk').onclick = () => { const v = $('#meIn').value.trim(); if (!v) { toast('Wpisz imię'); return; } S.me = v; saveAll(); closeSheet(); render(); };
}

// ---------- temperatura ----------
const TWHERE = ['pacha', 'ucho', 'czoło', 'odbyt', 'usta'];
function tempDlg(child, id) {
  const ex = id ? byId('symptoms', id) : null, e = ex || { child, dt: nowLocal(), where: S.lastWhere || 'pacha' };
  sheet(`<h2>🌡 Temperatura – ${esc(kidName(e.child))}</h2>
  <label>Temperatura (°C)<input id="t_v" inputmode="decimal" style="font-size:26px;font-weight:700" placeholder="38,2" value="${esc(fmtN(e.temp))}"></label>
  <div class="lab">Pomiar</div><div class="chips" id="t_w" data-multi="0">${TWHERE.map(w => `<button type="button" class="chip${e.where === w ? ' on' : ''}" data-v="${w}">${w}</button>`).join('')}</div>
  <label>Kiedy<input id="t_dt" type="datetime-local" value="${esc(e.dt)}"></label><label>Uwagi<input id="t_n" value="${esc(e.note || '')}" placeholder="np. dreszcze, śpi"></label>
  <div class="btns" style="margin-top:12px">${ex ? '<button class="b danger" id="t_del">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="t_ok">Zapisz</button></div>`);
  setTimeout(() => $('#t_v') && $('#t_v').focus(), 100);
  if (ex) $('#t_del').onclick = () => { if (confirm('Usunąć pomiar?')) { del('symptoms', ex.id); closeSheet(); render(); } };
  $('#t_ok').onclick = () => {
    const t = num($('#t_v').value); if (t === '' || t < 34 || t > 43) { toast('Wpisz temperaturę 34–43 °C'); return; }
    const w = ($('#t_w .chip.on') || {}).dataset; S.lastWhere = w ? w.v : ''; saveAll();
    put('symptoms', Object.assign(ex || { kind: 'sym', region: '', rl: 'Ogólne', sym: ['Pomiar temperatury'], child: e.child }, { temp: t, dt: $('#t_dt').value || nowLocal(), where: S.lastWhere, note: $('#t_n').value.trim() }));
    closeSheet(); render();
    if (t >= 38 && !ex) sheet(`<h2>🌡 ${fmtN(t)} °C – ${esc(kidName(e.child))}</h2><p>Zapisano gorączkę. Podać lek przeciwgorączkowy?</p>${(() => { const ld = live('doses').filter(x => x.child === e.child).sort((a, b) => b.dt.localeCompare(a.dt))[0]; return ld ? `<div class="warn">Ostatni lek: <b>${esc(ld.med)}</b> ${esc(fmtN(ld.amt) + ' ' + ld.unit)} · ${esc(whenTxt(toDate(ld.dt)))}</div>` : ''; })()}
      <div class="btns" style="margin-top:10px"><button class="b" onclick="closeSheet()">Nie teraz</button><button class="b pri" style="flex:1" onclick="doseDlg({child:'${e.child}',why:'gorączka'})">💊 Podaj lek na gorączkę</button></div>`);
    else toast('Zapisano ' + fmtN(t) + '°C');
  };
}
// „aktualna” temperatura: z dzisiaj (do 6:00 rano także z wieczora) – starsza zostaje tylko w przebiegu i raporcie
const tempFresh = dt => String(dt).slice(0, 10) === today() || (new Date().getHours() < 6 && Date.now() - toDate(dt).getTime() < 12 * 36e5);
const lastTemp = id => { const t = live('symptoms').filter(s => s.child === id && s.temp !== '' && s.temp != null).sort((a, b) => b.dt.localeCompare(a.dt))[0]; return t && tempFresh(t.dt) ? t : undefined; };
const tCol = t => t >= 39 ? '#dc2626' : t >= 38 ? '#ea580c' : t >= 37.5 ? '#d97706' : '#16a34a';
const subCol = s => /ibuprofen/.test(s) ? '#f97316' : /paracetamol/.test(s) ? '#2563eb' : '#7c3aed';

// ---------- przebieg: wykres temperatury z podaniami leków + oś czasu ----------
let flowP = '72';
function flowFrom(id) {
  if (flowP === 'ep') { const e = activeEp(id); if (e) return e.start; }
  return msToLocal(Date.now() - (+flowP || 72) * 36e5);
}
function flowChart(temps, doses, from) {
  const W = 640, H = 220, pl = 34, pr = 10, pt = 26, pb = 22, t0 = toDate(from).getTime(), t1 = Date.now();
  if (!temps.length && !doses.length) return '<div class="mut">Brak pomiarów i podań w tym okresie.</div>';
  const vs = temps.map(t => +t.temp), lo = Math.min(36, ...vs) - .2, hi = Math.max(39.5, ...vs) + .2;
  const X = s => pl + (toDate(s).getTime() - t0) / (t1 - t0 || 1) * (W - pl - pr), Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  let g = '';
  for (let v = Math.ceil(lo); v <= hi; v++) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/><text x="4" y="${Y(v) + 4}" font-size="11" fill="currentColor" opacity=".6">${v}°</text>`;
  g += `<rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${Math.max(0, Y(38) - pt)}" fill="#ef4444" opacity=".06"/><line x1="${pl}" x2="${W - pr}" y1="${Y(38)}" y2="${Y(38)}" stroke="#ef4444" stroke-dasharray="4 3" opacity=".7"/>`;
  const days = Math.ceil((t1 - t0) / 864e5);
  for (let d = new Date(toDate(from)); d.getTime() <= t1; d.setHours(d.getHours() + (days > 4 ? 24 : 6), 0, 0, 0)) { const x = X(msToLocal(d.getTime())); if (x >= pl) g += `<text x="${x}" y="${H - 6}" font-size="10" fill="currentColor" opacity=".55" text-anchor="middle">${days > 4 ? d.getDate() + '.' + pad(d.getMonth() + 1) : pad(d.getHours()) + ':00'}</text>`; }
  doses.forEach((d, i) => { const x = X(d.dt), c = subCol(subOf(d)); g += `<line x1="${x}" x2="${x}" y1="${pt - 4}" y2="${H - pb}" stroke="${c}" stroke-width="2" opacity=".55"/><circle cx="${x}" cy="${pt - 10 - (i % 2) * 0}" r="7" fill="${c}"/><text x="${x}" y="${pt - 6.5}" font-size="9" fill="#fff" text-anchor="middle" font-weight="700">💊</text>`; });
  const ts = temps.slice().sort((a, b) => a.dt.localeCompare(b.dt));
  if (ts.length > 1) g += `<polyline points="${ts.map(t => X(t.dt).toFixed(1) + ',' + Y(+t.temp).toFixed(1)).join(' ')}" fill="none" stroke="var(--pri)" stroke-width="2.5" stroke-linejoin="round"/>`;
  g += ts.map(t => `<circle cx="${X(t.dt)}" cy="${Y(+t.temp)}" r="5" fill="${tCol(+t.temp)}" stroke="var(--card)" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="color:var(--tx)">${g}</svg><div class="mut" style="font-size:12px"><span style="color:#f97316">●</span> ibuprofen <span style="color:#2563eb">●</span> paracetamol <span style="color:#7c3aed">●</span> inne leki · kropki: temperatura · czerwone pole: od 38 °C</div>`;
}
function pFlow(id) {
  const k = byId('children', id); if (!k) { pages.pop(); setTimeout(render, 0); return ''; }
  const from = flowFrom(id), ep = activeEp(id);
  const temps = live('symptoms').filter(s => s.child === id && s.temp !== '' && s.temp != null && s.dt >= from);
  const doses = live('doses').filter(d => d.child === id && d.dt >= from).sort((a, b) => a.dt.localeCompare(b.dt));
  const lt = lastTemp(id);
  let h = `<div class="card"><div class="row">${avatar(k, 48)}<div class="grow"><b style="font-size:18px">${esc(k.name)}</b>${ep ? `<div class="mut">🤒 ${esc(ep.name)} · dzień ${epDays(ep)}</div>` : ''}</div>${lt ? `<div style="text-align:right"><div class="bigt" style="color:${tCol(+lt.temp)}">${fmtN(lt.temp)}°</div><div class="mut" style="font-size:12px">${esc(ago((Date.now() - toDate(lt.dt).getTime()) / 36e5))} temu</div></div>` : ''}</div>
  <div class="btns"><button class="b pri" onclick="tempDlg('${id}')">🌡 Temperatura</button><button class="b pri" onclick="doseDlg({child:'${id}'})">💊 Podaj lek</button><button class="b" onclick="entryDlg({child:'${id}',region:'',rl:'Ogólne'})">🤒 Objaw</button></div>`;
  // ostatnie podanie każdej substancji + kiedy można następne
  const subs = {}; live('doses').filter(d => d.child === id).sort((a, b) => b.dt.localeCompare(a.dt)).forEach(d => { const s = subOf(d); if (!subs[s] && Date.now() - toDate(d.dt).getTime() < 864e5) subs[s] = d; });
  const sl = Object.values(subs);
  if (sl.length) h += `<div class="list" style="margin-top:6px">${sl.map(d => { const m = medBy(d.med) || {}; const sameGap = medsAll().filter(x => String(x.s || x.n).toLowerCase() === subOf(d)).map(x => +x.gap || 0); const gap = +m.gap || Math.max(0, ...sameGap); const nx = gap ? toDate(d.dt).getTime() + gap * 36e5 : 0; return `<div class="it"><span style="width:10px;height:10px;border-radius:50%;background:${subCol(subOf(d))}"></span><div class="grow"><b>${esc(d.med)}</b> ${esc(fmtN(d.amt) + ' ' + d.unit)} · ${esc(d.dt.slice(11, 16))}<div class="mut">${esc(ago((Date.now() - toDate(d.dt).getTime()) / 36e5))} temu${d.by ? ' · ✍ ' + esc(d.by) : ''}</div></div>${nx ? (nx > Date.now() ? `<span class="tag yel">następna ${esc(msToLocal(nx).slice(11, 16))}</span>` : '<span class="tag grn">można podać</span>') : ''}</div>`; }).join('')}</div>`;
  h += `</div><div class="chips">${[['24', '24 h'], ['72', '3 dni'], ['168', '7 dni']].concat(ep ? [['ep', 'Cała choroba']] : []).map(([v, l]) => `<button class="chip${flowP === v ? ' on' : ''}" onclick="flowP='${v}';render()">${l}</button>`).join('')}</div>`;
  h += `<div class="card"><h2>Temperatura i leki</h2>${flowChart(temps, doses, from)}${temps.length ? `<div class="mut" style="margin-top:4px">Pomiarów: ${temps.length} · najwyższa ${fmtN(Math.max(...temps.map(t => +t.temp)))}°C · podań leków: ${doses.length}</div>` : ''}</div>`;
  // oś czasu
  const ev = [];
  doses.forEach(d => ev.push({ dt: d.dt, c: subCol(subOf(d)), h: `💊 <b>${esc(d.med)}</b> ${esc(fmtN(d.amt) + ' ' + d.unit)}${d.why ? `<div class="mut">${esc(d.why)}</div>` : ''}`, by: d.by, on: `doseDlg({id:'${d.id}'})` }));
  live('symptoms').filter(s => s.child === id && s.dt >= from).forEach(s => {
    const t = s.temp !== '' && s.temp != null, other = (s.sym || []).filter(x => x !== 'Pomiar temperatury');
    ev.push({ dt: s.dt, c: t ? tCol(+s.temp) : '#f59e0b', h: (t ? `🌡 <b style="color:${tCol(+s.temp)}">${fmtN(s.temp)}°C</b>${s.where ? ' <span class="mut">(' + esc(s.where) + ')</span>' : ''} ` : '') + ((s.kind || 'sym') === 'sym' ? (other.length ? (t ? '· ' : '🤒 ') + esc(other.join(', ')) : '') : KINDS[s.kind][1] + ' ' + esc(entryMain(s))) + (s.note && !/^przy podaniu/.test(s.note) ? `<div class="mut">${esc(s.note)}</div>` : ''), by: s.by, on: t && !s.dose && (s.sym || [])[0] === 'Pomiar temperatury' ? `tempDlg('${id}','${s.id}')` : s.dose ? `doseDlg({id:'${s.dose}'})` : `openP({t:'entry',id:'${s.id}'})` });
  });
  live('visits').filter(v => v.child === id && v.dt >= from && v.dt <= nowLocal()).forEach(v => ev.push({ dt: v.dt, c: '#0891b2', h: `🩺 <b>${esc(v.spec || 'Wizyta')}</b>${v.recs ? `<div class="mut">${esc(v.recs)}</div>` : ''}`, on: `openP({t:'visit',id:'${v.id}'})` }));
  if (typeof vits === 'function') live('vitals').filter(v => v.child === id && v.dt >= from).forEach(v => ev.push({ dt: v.dt, c: '#64748b', h: (v.t === 'bp' ? '🩺 ' : '🩸 ') + esc(vitTxt(v)), by: v.by, on: `vitDlg('${id}','${v.t}','${v.id}')` }));
  ev.sort((a, b) => b.dt.localeCompare(a.dt));
  let day = '', tl = '';
  ev.forEach(e => { const d = e.dt.slice(0, 10); if (d !== day) { day = d; tl += `<div class="grp" style="margin-left:-18px">${esc(fmtD(d))}</div>`; } tl += `<div class="tev" style="--dot:${e.c}" onclick="${e.on}"><span class="tm">${esc(e.dt.slice(11, 16))}</span><div class="grow">${e.h}</div>${e.by ? `<span class="mut" style="font-size:12px">✍ ${esc(e.by)}</span>` : ''}</div>`; });
  h += `<div class="card"><h2>Przebieg</h2>${tl ? `<div class="tline">${tl}</div>` : '<div class="mut">Nic nie zapisano w tym okresie.</div>'}</div>`;
  return h;
}
PAGES.flow = { r: p => pFlow(p.id), title: p => 'Przebieg – ' + kidName(p.id) };

// przyciski na stronie osoby i w zakładce Rodzina
const pChild3 = pChild;
pChild = function (id) {
  const k = byId('children', id), lt = lastTemp(id), recent = lt && Date.now() - toDate(lt.dt).getTime() < 864e5;
  return pChild3(id).replace(`<button class="b" onclick="reportDlg('${id}')">📄 Raport</button>`,
    `<button class="b" onclick="reportDlg('${id}')">📄 Raport</button><button class="b pri" onclick="openP({t:'flow',id:'${id}'})">📈 Przebieg${recent ? ' · ' + fmtN(lt.temp) + '°' : ''}</button><button class="b" onclick="tempDlg('${id}')">🌡 Temperatura</button>`);
};
const vitBtns3 = vitBtns;
vitBtns = function (k) {
  const lt = lastTemp(k.id), recent = lt && Date.now() - toDate(lt.dt).getTime() < 864e5;
  return `<button class="b sm" onclick="tempDlg('${k.id}')">🌡${recent ? ` <b style="color:${tCol(+lt.temp)}">${fmtN(lt.temp)}°</b>` : ''}</button><button class="b sm" onclick="openP({t:'flow',id:'${k.id}'})">📈</button>` + vitBtns3(k);
};

// ---------- baza leków w kategoriach ----------
let medCat = '';
pMedBase = function () {
  const all = medsAll(), cats = MG.filter(g => all.some(m => m.g === g)), vis = all.filter(m => !medCat || m.g === medCat);
  let g = '', h = `<div class="btns"><button class="b pri" onclick="medEdit()">＋ Własny lek</button></div>
  <div class="chips catc"><button class="chip${!medCat ? ' on' : ''}" onclick="medCat='';render()">Wszystkie</button>${cats.map(c => `<button class="chip${medCat === c ? ' on' : ''}" onclick="medCat=${esc(JSON.stringify(c))};render()">${MG_ICO[MG.indexOf(c)]} ${esc(c)}</button>`).join('')}</div>
  <div class="card" style="font-size:14px">Baza zawiera nazwy i postacie leków, bez dawek. Dawkę, odstęp i limit dobowy wpisz przy leku z ulotki albo od lekarza – wtedy aplikacja ostrzeże przy zbyt wczesnym podaniu. Antybiotyki i leki na receptę podawaj tylko według zaleceń lekarza.</div><div class="card list">`;
  vis.forEach(m => { if (m.g !== g) { g = m.g; h += `<div class="grp">${MG_ICO[MG.indexOf(g)] || '📦'} ${esc(g || 'Inne')}</div>`; } h += `<div class="it" onclick="medEdit(${esc(JSON.stringify(m.n))})"><div class="grow"><b>${esc(m.n)}</b>${m.builtin ? '' : ' <span class="tag">własny</span>'}<div class="mut">${esc([m.s, m.f, m.conc].filter(Boolean).join(' · '))}</div></div>${m.gap ? `<span class="tag grn">co ${fmtN(m.gap)} h</span>` : ''}</div>`; });
  return h + '</div>';
};

PAGES.medbase.r = pMedBase;
setTimeout(() => { if (!S.me && !$('#ov').classList.contains('on')) askMe(); }, 1200);
