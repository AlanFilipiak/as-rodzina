// ---------- Kalendarzyk: szybkie zaznaczanie dni i wydruk podsumowania z 3 / 12 miesięcy ----------
(() => {
  let mode = '';            // '' = szczegóły dnia, inaczej: rodzaj krwawienia albo 'x' = wymaż
  const PICK = [['lekkie', '💧', 'lekki'], ['średnie', '💧💧', 'średni'], ['obfite', '💧💧💧', 'obfity']];
  window.cyMode = m => { mode = m; render(); };
  const EXTRA = ['temp', 'mucus', 'lh', 'mood', 'pill', 'note'];
  function mark(who, d) {
    if (dN(d) > dN(today())) return toast('Nie można zaznaczyć dnia z przyszłości.');
    const c = cyDay(who, d) || { who, date: d }, flow = mode === 'x' || c.flow === mode ? '' : mode;
    if (!flow && !EXTRA.some(k => c[k]) && !(c.sym || []).length) { if (c.id) del('cycle', c.id); }
    else put('cycle', Object.assign(c, { flow }));
    render(); pushCycle();
  }
  // krótkie dotknięcie = zaznacz (albo szczegóły), przytrzymanie = zawsze szczegóły
  let hold = 0, held = false, at = null;
  window.cyTap = (who, d) => { if (held) { held = false; return; } return mode ? mark(who, d) : cyEdit(who, d); };
  addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('.cyd[data-d]'); held = false; clearTimeout(hold); if (!c || !mode) return;
    at = [e.clientX, e.clientY]; hold = setTimeout(() => { held = true; cyEdit(c.dataset.w, c.dataset.d); }, 550); }, true);
  addEventListener('pointerup', () => clearTimeout(hold), true); addEventListener('pointercancel', () => clearTimeout(hold), true);
  addEventListener('pointermove', e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 12) clearTimeout(hold); }, true);
  addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cyd')) e.preventDefault(); });

  const dni = n => n === 1 ? '1 dzień' : n + ' dni';
  const btn = (on, m, t) => `<button class="chip${on ? ' on' : ''}" onclick="cyMode('${m}')">${t}</button>`;
  const cal0 = cyCal;
  cyCal = function (k, r, m) {
    const period = PICK.some(p => p[0] === mode);
    const bar = `<div class="cyq">${btn(!mode, '', '👆 Szczegóły')}${btn(period, 'średnie', '🩸 Okres')}${btn(mode === 'plamienie', 'plamienie', '· Plamienie')}${btn(mode === 'x', 'x', '⌫ Wymaż')}</div>
      ${period ? `<div class="cyq sub">${PICK.map(p => btn(mode === p[0], p[0], p[1] + ' ' + p[2])).join('')}</div>` : ''}
      <div class="mut cyh2">${mode ? 'Dotykaj kolejnych dni – zapisują się od razu. Przytrzymaj dzień, żeby dopisać więcej. <button class="b sm" onclick="cyMode(\'\')">✓ Gotowe</button>' : 'Dotknij dzień, żeby wpisać temperaturę, objawy i notatkę.'}</div>`;
    return cal0.apply(this, arguments)
      .replace(/onclick="cyEdit\('([^']*)','(\d{4}-\d\d-\d\d)'\)"/g, (a, w, d) => `data-w="${w}" data-d="${d}" onclick="cyTap('${w}','${d}')"`)
      .replace('<div class="cyg">', bar + '<div class="cyg">')
      .replace('<span><i class="lg pr">', '<span><i class="lg spt"></i>plamienie</span><span><i class="lg pr">');
  };

  // ---- wydruk: cykle jeden pod drugim, żeby było widać przesunięcia ----
  window.cyReport = (who, months) => {
    const k = byId('children', who), r = cyAnalyze(k), days = cyDays(who), from = r.td - Math.round(months * 30.44);
    const all = r.C.concat(r.cur ? [{ s: r.cur.s, len: r.td - r.cur.s + 1, per: r.cur.e - r.cur.s + 1, open: true }] : []).filter(c => c.s + c.len > from);
    const closed = all.filter(c => !c.open), avg = closed.length ? Math.round(closed.reduce((a, c) => a + c.len, 0) / closed.length) : 0;
    const by = {}; days.forEach(c => by[dN(c.date)] = c);
    const W = Math.min(60, Math.max(35, ...all.map(c => c.len)));
    const COL = { obfite: '#9f1239', 'średnie': '#e11d48', lekkie: '#fb7185', plamienie: '#fbcfe8' };
    let spotAll = 0; const sym = {};
    const rows = all.map(c => {
      let cells = '', spot = [], heavy = 0;
      for (let i = 0; i < W; i++) { const x = i < c.len ? by[c.s + i] : null, fl = x && x.flow;
        if (x) (x.sym || []).forEach(y => sym[y] = (sym[y] || 0) + 1);
        if (fl === 'plamienie') spot.push(i + 1); if (fl === 'obfite') heavy++;
        cells += `<td class="d" style="background:${fl ? COL[fl] : i < c.len ? '#f1f1f1' : '#fff'}">${fl === 'plamienie' ? '·' : ''}</td>`; }
      spotAll += spot.length;
      const diff = c.open || !avg ? null : c.len - avg;
      return { bar: `<tr><th>${esc(fmtD(nD(c.s)))}</th>${cells}<td class="n">${c.open ? c.len + '…' : c.len}</td></tr>`,
        row: `<tr><td>${esc(fmtD(nD(c.s)))}</td><td>${c.open ? 'trwa (dz. ' + c.len + ')' : dni(c.len)}</td><td${diff != null && Math.abs(diff) >= 4 ? ' style="font-weight:700;color:#b91c1c"' : ''}>${diff == null ? '—' : diff === 0 ? 'bez zmian' : diff > 0 ? '+' + diff + ' dni (później)' : diff + ' dni (wcześniej)'}</td><td>${dni(c.per)}${heavy ? ' (obfite: ' + heavy + ')' : ''}</td><td>${spot.length ? dni(spot.length) + ' (dz. ' + spot.join(', ') + ')' : '—'}</td></tr>` };
    });
    const notes = days.filter(c => c.note && dN(c.date) >= from);
    const head = '<tr><th>Dzień cyklu</th>' + Array.from({ length: W }, (_, i) => `<td class="h">${(i + 1) % 5 === 0 || !i ? i + 1 : ''}</td>`).join('') + '<td class="h">dni</td></tr>';
    printHtml(`<!doctype html><meta charset="utf-8"><style>${PRINT_CSS}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.g{table-layout:fixed;font-size:9px}.g th{width:64px;text-align:left;font-weight:400;border:0;padding:1px}.g td{padding:0;border:1px solid #ddd;height:13px;text-align:center}.g td.h{border:0;color:#666;font-size:7px;overflow:visible}.g td.n{width:24px;border:0;font-weight:700}</style>
    <h1 style="font-size:22px">Cykle – ${esc(k.name)}</h1><div class="mut">Ostatnie ${months} miesięcy · przygotowano ${esc(fmtD(today()))}</div>
    <p>Zakończone cykle: <b>${closed.length}</b>${closed.length ? ` · średnio <b>${avg} dni</b> · najkrótszy ${Math.min(...closed.map(c => c.len))} · najdłuższy ${Math.max(...closed.map(c => c.len))}` : ''} · dni z plamieniem: ${spotAll}</p>
    <h3>Porównanie cykli</h3><table class="g">${head}${rows.map(x => x.bar).join('')}</table>
    <div class="mut" style="font-size:11px">Ciemniejszy kolor = obfitsze krwawienie, jasnoróżowy z kropką = plamienie.</div>
    <h3>Odstępstwa od średniej</h3><table><tr><th>Początek</th><th>Długość</th><th>Przesunięcie</th><th>Krwawienie</th><th>Plamienia</th></tr>${rows.map(x => x.row).reverse().join('')}</table>
    ${Object.keys(sym).length ? `<h3>Objawy</h3><p>${Object.entries(sym).sort((a, b) => b[1] - a[1]).map(([x, n]) => esc(x) + ' (' + n + ' dni)').join(', ')}</p>` : ''}
    ${notes.length ? `<h3>Notatki</h3><table>${notes.map(c => `<tr><td style="width:24%">${esc(fmtD(c.date))}</td><td>${esc(c.note)}</td></tr>`).join('')}</table>` : ''}`, 'Cykle ' + k.name + ' ' + months + ' mies');
  };
  const p0 = pCycle;
  pCycle = function (p) {
    const h = p0.apply(this, arguments); if (!cyWho) return h;
    const first = cyDays(cyWho)[0], need = first ? dN(first.date) + 90 : 0, ready = first && dN(today()) >= need;
    return h + `<div class="card"><h3 style="margin-top:0">🖨 Podsumowanie cykli</h3>${ready
      ? `<div class="btns"><button class="b" onclick="cyReport('${cyWho}',3)">Z 3 miesięcy</button><button class="b" onclick="cyReport('${cyWho}',12)">Z 12 miesięcy</button></div>`
      : `<div class="mut">Wydruk z 3 i 12 miesięcy pojawi się po 3 miesiącach zapisów${first ? ' – od ' + esc(fmtD(nD(need))) : ''}.</div>`}</div>`;
  };
  document.head.insertAdjacentHTML('beforeend', `<style>.cyq{display:flex;flex-wrap:wrap;margin:0 0 6px}.cyq .chip{flex:1 1 auto;margin:0 4px 4px 0;padding-left:6px;padding-right:6px;font-size:13px;white-space:nowrap}.cyq .chip:last-child{margin-right:0}.cyq.sub .chip{font-size:13px}.cyh2{font-size:12.5px;margin-bottom:8px}.cyh2 .b{width:auto;display:inline-block;margin-left:6px}
.cyd{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.cyd.sp,.lg.spt{background:repeating-linear-gradient(135deg,rgba(251,113,133,.45) 0 4px,transparent 4px 8px);box-shadow:none;border:1px solid #fb7185}</style>`);
})();
