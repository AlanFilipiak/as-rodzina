// AS Rodzina – profesjonalny raport dla lekarza: podsumowanie, wykres temperatury z punktami leków, zdjęcia
(function () {
  if (typeof repHtml !== 'function') return;
  const MC = ['#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777'];
  window.repChart = function (r) {
    const T = r.temps.map(t => ({ x: toDate(t.dt).getTime(), y: +t.temp })), D = r.doses.map(d => ({ x: toDate(d.dt).getTime(), d }));
    if (!T.length && !D.length) return '';
    const xs = T.map(p => p.x).concat(D.map(p => p.x)), x0 = Math.min(...xs) - 18e5, x1 = Math.max(...xs) + 18e5;
    const meds = [...new Set(r.doses.map(d => d.med))], W = 680, pl = 40, pr = 12, pt = 14, ch = 170, lane = 18, H = pt + ch + 26 + meds.length * lane + 6;
    const ys = T.map(p => p.y), y0 = Math.min(35.5, ...ys) , y1 = Math.max(40, ...ys);
    const X = x => pl + (x - x0) / (x1 - x0 || 1) * (W - pl - pr), Y = y => pt + (y1 - y) / (y1 - y0) * ch;
    let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;font-family:inherit" xmlns="http://www.w3.org/2000/svg">`;
    s += `<rect x="${pl}" y="${Y(y1)}" width="${W - pl - pr}" height="${Y(38) - Y(y1)}" fill="#fee2e2" opacity=".55"/>`;
    for (let v = Math.ceil(y0); v <= y1; v++) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e5e7eb"/><text x="${pl - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="#6b7280">${v}°</text>`;
    s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(38)}" y2="${Y(38)}" stroke="#ef4444" stroke-dasharray="5 4"/><text x="${W - pr}" y="${Y(38) - 4}" font-size="10" text-anchor="end" fill="#ef4444">gorączka 38°</text>`;
    // podziałka dni
    const d0 = new Date(x0); d0.setHours(0, 0, 0, 0);
    for (let d = d0.getTime() + 864e5; d < x1; d += 864e5) s += `<line x1="${X(d)}" x2="${X(d)}" y1="${pt}" y2="${H - 4}" stroke="#d1d5db" stroke-dasharray="2 3"/><text x="${X(d) + 3}" y="${pt + ch + 14}" font-size="10" fill="#6b7280">${new Date(d).toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' })}</text>`;
    // pionowe znaczniki leków na wykresie temperatury
    D.forEach(p => { const c = MC[meds.indexOf(p.d.med) % MC.length]; s += `<line x1="${X(p.x)}" x2="${X(p.x)}" y1="${pt}" y2="${pt + ch}" stroke="${c}" stroke-opacity=".35"/>`; });
    if (T.length > 1) s += `<polyline fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linejoin="round" points="${T.map(p => X(p.x).toFixed(1) + ',' + Y(p.y).toFixed(1)).join(' ')}"/>`;
    T.forEach(p => s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.6" fill="${p.y >= 38 ? '#dc2626' : '#f59e0b'}" stroke="#fff" stroke-width="1.2"/>` + (p.y === Math.max(...ys) ? `<text x="${X(p.x)}" y="${Y(p.y) - 8}" font-size="11" font-weight="700" text-anchor="middle" fill="#991b1b">${fmtN(p.y)}°</text>` : ''));
    // pasy leków: każdy lek w swoim wierszu, punkt = podanie
    meds.forEach((m, i) => { const c = MC[i % MC.length], yy = pt + ch + 26 + i * lane + lane / 2;
      s += `<text x="${pl - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="${c}">💊</text><line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" stroke="${c}" stroke-opacity=".18" stroke-width="8" stroke-linecap="round"/>`;
      D.filter(p => p.d.med === m).forEach(p => s += `<circle cx="${X(p.x)}" cy="${yy}" r="5" fill="${c}"><title>${esc(m)} ${esc(fmtN(p.d.amt) + ' ' + p.d.unit)} ${esc(fmtDT(p.d.dt))}</title></circle>`); });
    s += '</svg>';
    const leg = meds.map((m, i) => `<span style="display:inline-flex;align-items:center;gap:5px;margin:2px 12px 2px 0;font-size:12px"><i style="width:10px;height:10px;border-radius:50%;background:${MC[i % MC.length]};display:inline-block"></i>${esc(m)} (${r.doses.filter(d => d.med === m).length}×)</span>`).join('');
    return `<div class="rp-chart">${s}<div>${leg}<span style="font-size:12px;color:#dc2626">● temperatura</span></div></div>`;
  };
  const KPI = r => { const mx = r.temps.length ? Math.max(...r.temps.map(t => +t.temp)) : null, lastD = r.doses[r.doses.length - 1], days = r.ep ? epDays(r.ep) : Math.max(1, Math.round((Date.now() - toDate(r.from).getTime()) / 864e5));
    const box = (v, l, c) => `<div class="rp-k"><b style="color:${c || 'inherit'}">${v}</b><span>${l}</span></div>`;
    return `<div class="rp-kpi">${box(r.ep ? 'dzień ' + days : days + ' dni', r.ep ? esc(r.ep.name) : 'okres raportu')}${box(mx != null ? fmtN(mx) + '°C' : '–', 'najwyższa temp.', mx >= 38 ? '#dc2626' : '')}${box(r.temps.length, 'pomiarów temp.')}${box(r.doses.length, 'podań leków')}${box(lastD ? lastD.dt.slice(11, 16) : '–', lastD ? 'ostatnio: ' + esc(lastD.med.split(' ')[0]) : 'ostatnia dawka')}</div>`; };
  const PH = r => { const ids = r.sy.map(s => s.id).concat(r.marks.map(m => m.id)), fs = live('files').filter(f => ids.includes(f.ref) && f.th);
    if (!fs.length) return ''; const by = id => r.sy.concat(r.marks).find(e => e.id === id) || {};
    return `<h3>Zdjęcia</h3><div class="rp-ph">${fs.map(f => { const e = by(f.ref); return `<figure><img src="${f.th}" alt=""><figcaption>${esc(e.rl || '')} · ${esc(fmtDT(e.dt || ''))}</figcaption></figure>`; }).join('')}</div>`; };
  const CSS = `<style>.rp-head{display:block;border-bottom:3px solid #2f9e78;padding-bottom:8px;margin-bottom:10px}.rp-head small{display:block;color:#6b7280;margin-top:4px;font-size:12px}.rp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:12px 0}.rp-k{border:1px solid #e5e7eb;border-radius:10px;padding:8px 10px;background:#f9fafb;color:#111}.rp-k b{display:block;font-size:18px}.rp-k span{font-size:11px;color:#6b7280}.rp-chart{border:1px solid #e5e7eb;border-radius:10px;padding:8px;background:#fff;margin:8px 0}.rp-ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.rp-ph figure{margin:0}.rp-ph img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb}.rp-ph figcaption{font-size:11px;color:#6b7280}.rp-foot{margin-top:16px;border-top:1px solid #e5e7eb;padding-top:6px;font-size:10px;color:#9ca3af}</style>`;
  const h0 = repHtml;
  repHtml = function (r) {
    let h = h0(r);
    h = h.replace(/^<h1[^>]*>Raport dla lekarza – ([^<]*)<\/h1><div class="mut">([^]*?)<\/div>/, (m, n, sub) => `${CSS}<div class="rp-head"><div><div style="font-size:12px;letter-spacing:.08em;color:#2f9e78;font-weight:700">RAPORT DLA LEKARZA</div><h1 style="font-size:24px;margin:2px 0 0">${n}</h1></div><small>${sub}</small></div>` + KPI(r));
    h = h.replace(/<svg[^]*?<\/svg>/, '') ;   // stary wykres
    const chart = repChart(r);
    h = h.replace('<h3>Objawy</h3>', (chart ? `<h3>Temperatura i leki</h3>${chart}` : '') + '<h3>Objawy</h3>');
    return h + PH(r) + `<div class="rp-foot">Wygenerowano w AS Rodzina · ${esc(fmtDT(nowLocal()))} · dane wpisane przez rodziców, nie zastępują dokumentacji medycznej</div>`;
  };
  // podsumowanie dnia dla drugiego rodzica
  window.sickSummary = function () {
    const td = today(), L = ['Podsumowanie dnia ' + fmtD(td)];
    sickList().forEach(x => { const k = x.k; L.push('', '👤 ' + k.name + (x.ep ? ' – ' + x.ep.name + ', dzień ' + epDays(x.ep) : ''));
      const T = ents(k.id).filter(s => s.temp && s.dt.slice(0, 10) === td).sort((a, b) => a.dt.localeCompare(b.dt)); if (T.length) L.push('🌡 ' + T.map(t => t.dt.slice(11, 16) + ' ' + fmtN(t.temp) + '°').join(', '));
      const Dd = live('doses').filter(d => d.child === k.id && d.dt.slice(0, 10) === td).sort((a, b) => a.dt.localeCompare(b.dt)); if (Dd.length) L.push('💊 ' + Dd.map(d => d.dt.slice(11, 16) + ' ' + d.med.split('(')[0].trim() + ' ' + fmtN(d.amt) + ' ' + d.unit).join('; '));
      const nx = nextDoseTxt(k.id); if (nx) L.push('⏱ ' + nx); });
    const txt = L.join('\n');
    sheet(`<h2>📋 Podsumowanie dnia</h2><pre style="white-space:pre-wrap;font-family:inherit;font-size:14px;background:var(--chip);padding:12px;border-radius:12px">${esc(txt)}</pre><div class="btns"><button class="b" onclick="closeSheet()">Zamknij</button><button class="b pri" onclick="${N ? 'N.share(\'Podsumowanie dnia\',' + esc(JSON.stringify(txt)) + ')' : 'navigator.clipboard.writeText(' + esc(JSON.stringify(txt)) + ');toast(\'Skopiowano\')'}">📤 Wyślij</button></div>`);
  };
})();
