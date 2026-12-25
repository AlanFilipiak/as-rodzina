// ---------- Nowy styl (ciemne szkło, bento, jeden zestaw ikon) i nowy Pulpit ----------
(() => {
  const P = {
    temp: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v6"/>',
    pill: '<rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-45 12 12)"/><path d="M9.6 9.6l4.8 4.8"/>',
    cart: '<path d="M3 4h2.5l2 11h10l2.5-8H6.3"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    health: '<path d="M12 20s-8-4.7-8-10.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15.3 12 20 12 20z"/><path d="M7 12h2.5l1.5-2.5 2 4.5 1.5-2H17"/>',
    pack: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 12.5h16"/>',
    stock: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5h6v2M12 10.5v6M9 13.5h6"/>',
    school: '<path d="M6 10a6 6 0 0 1 12 0v10H6z"/><path d="M9.5 4.5a2.5 2 0 0 1 5 0M9 20v-5h6v5M9 11h6"/>',
    wardrobe: '<path d="M8.5 4L3 7l2 4.5 2.5-1V20h9v-9.500l2.5 1L21 7l-5.500-3a3.500 2.5 0 0 1-7 0z"/>',
    house: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>', gifts: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M3 7.5h18V11H3zM12 7.5V21M12 7.5S7 8 7 5s4-2 5 2.5c1-4.500 5-5.500 5-2.500s-5 2.500-5 2.500z"/>', pick: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.500" cy="16.500" r="1.800"/><circle cx="16.500" cy="16.500" r="1.800"/>',
    terms: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    exp: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2M6 6l9-3 1 3"/>',
    contacts: '<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
    vacc: '<path d="M17 3l4 4M19 5l-3 3M9 7l8 8M14.500 5.500l4 4L10 18l-4-4zM8 16l-5 5"/>',
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    frame: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="M5 17l5-4 3 2.500 3-3 3 3"/>',
    note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.500 9h7M8.500 12.500h4"/>',
    book: '<path d="M12 6c-2-1.700-5-2-8-1.200V19c3-.800 6-.500 8 1.200 2-1.700 5-2 8-1.200V4.800C17 4 14 4.300 12 6zM12 6v14"/>',
    meals: '<path d="M4 17h16M5.500 17a6.500 6.500 0 0 1 13 0M12 10.500V8M10 8h4M3 20h18"/>',
    kids: '<path d="M12 3l2.600 5.600 6 .700-4.500 4.100 1.200 6-5.300-3-5.300 3 1.200-6L3.400 9.300l6-.700z"/>',
    bus: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 21v-3M16 21v-3M8.500 14.500h.100M15.500 14.500h.100"/>',
    cycle: '<circle cx="12" cy="12" r="3"/><path d="M12 9a3.500 3.500 0 1 1 3-5 3.500 3.500 0 0 1 4 5 3.500 3.500 0 0 1-4 6 3.500 3.500 0 0 1-6 0 3.500 3.500 0 0 1-4-6 3.500 3.500 0 0 1 4-5 3.500 3.500 0 0 1 3 5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const svg = k => `<svg class="lic" viewBox="0 0 24 24">${P[k]}</svg>`;
  window.asIcon = svg;
  // ikonę kafelka dobieramy po kluczu, a gdy to folder – po nazwie
  const BYNAME = [[/zdrow/i, 'health', '#f2666a'], [/edu|szko/i, 'school', '#9d8cff'], [/^dom/i, 'home', '#f0a43a'], [/ramka w/i, 'frame', '#9d8cff'], [/kartka/i, 'note', '#f0c14b'], [/przepi/i, 'book', '#ff8a5c'], [/jad/i, 'meals', '#f0a43a'], [/zaj/i, 'kids', '#6fb1ff'], [/autobus/i, 'bus', '#6fb1ff'], [/kalend/i, 'cycle', '#f28ab2']];
  const tileIcons = root => root.querySelectorAll('.sec-t').forEach(t => {
    const si = t.querySelector('.si'), name = (t.querySelector('b') || {}).textContent || ''; if (!si || si.dataset.ic) return;
    const hit = BYNAME.find(x => x[0].test(name)), key = P[t.dataset.k] ? t.dataset.k : hit && hit[1];
    if (!key) return; si.dataset.ic = 1; si.innerHTML = svg(key); if (hit) t.style.setProperty('--c', hit[2]);
  });

  const temps = id => live('symptoms').filter(s => s.child === id && s.temp !== '' && s.temp != null).sort((a, b) => a.dt.localeCompare(b.dt)).slice(-8).map(s => +s.temp);
  function line(vals, col) {
    if (vals.length < 2) return '';
    const lo = Math.min(...vals), r = (Math.max(...vals) - lo) || 1, pt = vals.map((v, i) => (2 + i * 96 / (vals.length - 1)).toFixed(1) + ',' + (26 - (v - lo) / r * 22).toFixed(1));
    return `<svg class="spk" viewBox="0 0 100 30" preserveAspectRatio="none"><polygon points="2,30 ${pt.join(' ')} 98,30" fill="${col}" opacity=".14"/><polyline points="${pt.join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  // następna zaplanowana dawka z kursów (dziś)
  const nextSlot = () => careToday(kids()).filter(x => !x.done && x.t > Date.now() - 3 * 36e5)[0];
  const inTxt = t => { const m = Math.round((t - Date.now()) / 6e4); return m < 0 ? 'spóźniona' : m < 60 ? 'za ' + m + ' min' : 'za ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  window.asGiven = (cid, k, e) => { e.stopPropagation(); const c = byId('courses', cid); if (!confirm('Podano: ' + c.med + ' ' + fmtN(c.amt) + ' ' + c.unit + ' – ' + kidName(c.child) + '?')) return; slotTog(cid, k); render(); };

  function bento() {
    const last = kids().map(k => ({ k, t: lastTemp(k.id) })).filter(x => x.t && Date.now() - toDate(x.t.dt).getTime() < 864e5).sort((a, b) => b.t.temp - a.t.temp)[0];
    const hot = last && +last.t.temp >= 37.5, nx = nextSlot();
    return `<div class="bn">
      <button class="bx b2${hot ? ' hot' : ''}" onclick="dashTemp()"><span class="bh">${svg('temp')}Temperatura</span><strong>${last ? fmtN(last.t.temp) + '°C' : '＋'}</strong>${last ? line(temps(last.k.id), hot ? '#ff8a7a' : '#4cc39a') : ''}<small>${last ? esc(last.k.name) : 'dodaj pomiar'}</small></button>
      <div class="bx b2${nx ? ' due' : ''}" onclick="pickPerson('Podaj lek – komu?',id=>doseDlg({child:id}))"><span class="bh">${svg('pill')}Podaj lek</span>${nx ? `<strong>${inTxt(nx.t)}</strong><small>${esc(nx.c.med)} · ${esc(nx.k.slice(11))} · ${esc(kidName(nx.c.child))}</small><button class="ok" onclick="asGiven('${nx.c.id}','${nx.k}',event)">✓ Podano</button>` : '<strong>＋</strong><small>zapisz dawkę</small>'}</div>
      <button class="bx row1" onclick="go('shop');setTimeout(()=>$('#aName')&&$('#aName').focus(),150)">${svg('cart')}<span><b>Zakupy</b><small>${live('shop').filter(x => !x.done).length} do kupienia</small></span></button>
      <button class="bx row1" onclick="sayCmd()">${svg('mic')}<span><b>Powiedz</b><small>komenda głosowa</small></span></button></div>`;
  }
  // pasek cyklu: okres, okno płodne, owulacja, dziś
  function cycleBar(k) {
    const r = cyAnalyze(k); if (!r.cur) return '';
    const len = Math.max(r.avg, r.day), pc = d => Math.max(0, Math.min(100, d / len * 100));
    const seg = (a, b, c) => `<i style="left:${pc(a)}%;width:${pc(b) - pc(a)}%;background:${c}"></i>`;
    const f = r.fut[0], o = f.o - r.avg >= r.cur.s ? f.o - r.avg - r.cur.s : f.o - r.cur.s, ov = r.ov ? r.ov - r.cur.s : o;
    const ph = cyPhase(r), nxt = r.fut[0];
    return `<div class="cyb" onclick="event.stopPropagation();openP({t:'cycle',id:'${k.id}'})"><div class="cyh"><b>${esc(k.name)}</b><span style="color:${ph.c}">dzień ${r.day}</span></div><div class="mut">${esc(ph.t)}</div>
      <div class="cytl">${seg(0, r.cur.e - r.cur.s + 1, '#f0627a')}${seg(ov - 5, ov + 2, '#2fc4ad')}${seg(ov + 2, len, '#8f7cf0')}<em style="left:${pc(ov + .5)}%"></em><u style="left:${pc(r.day - .5)}%"></u></div>
      <div class="cyf"><span>Okres</span><span>Płodne</span><span>${r.late ? 'spóźnia się ' + r.late + ' dni' : 'następny ' + esc(fmtD(nD(nxt.st))) + ' (za ' + (nxt.st - r.td) + ' dni)'}</span></div></div>`;
  }

  const d0 = TABS.dash.r;
  TABS.dash.r = function () {
    const t = document.createElement('div'); t.innerHTML = d0.apply(this, arguments);
    const qt = t.querySelector('.qt'); if (qt) qt.outerHTML = bento();
    // „następne przypomnienie” o leku jest już na kafelku
    const nx = t.querySelector('.card.next'); if (nx && nextSlot() && nx.textContent.includes('💊')) nx.remove();
    const cy = [...t.querySelectorAll('.card')].find(c => /Kalendarzyk/.test((c.querySelector('h2') || {}).textContent || ''));
    if (cy) { const bars = women().filter(k => !cyS(k).priv).map(cycleBar).join(''); if (bars) cy.innerHTML = `<h2>${svg('cycle')} Kalendarzyk</h2>${bars}`; cy.classList.add('cycard'); }
    tileIcons(t);
    return t.innerHTML;
  };
  const r0 = render; render = function () { const x = r0.apply(this, arguments); tileIcons(document); return x; };

  const D = ':root[data-theme=dark]';
  document.head.insertAdjacentHTML('beforeend', `<style>
${D}{--bg:#0a0e1a;--card:rgba(255,255,255,.05);--ln:rgba(255,255,255,.09);--chip:rgba(255,255,255,.08);--mut:#96a0b8;--shadow:inset 0 1px 0 rgba(255,255,255,.05),0 10px 28px rgba(0,0,0,.35)}
${D} body{background:#0a0e1a}
${D} body:before{content:"";position:fixed;left:0;right:0;top:0;bottom:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 40% at 0% 0%,rgba(76,195,154,.16),transparent),radial-gradient(55% 35% at 100% 30%,rgba(240,164,58,.09),transparent),radial-gradient(70% 45% at 40% 100%,rgba(240,122,104,.10),transparent)}
${D} header,${D} #people{background:rgba(10,14,26,.94)}
${D} input,${D} select,${D} textarea{background:rgba(255,255,255,.06)}
${D} option,${D} optgroup{background:#161c2c}
${D} #sheet{background:#141a29}${D} #rc{background:#0a0e1a}
${D} nav{background:rgba(22,28,44,.82)}
${D} .b.pri{background:linear-gradient(135deg,#6fdcb4,#3aa884);color:#06231a}
body:after{content:"";position:fixed;left:0;right:0;bottom:0;height:96px;z-index:4;pointer-events:none;background:linear-gradient(transparent,var(--bg))}
html.ramka body:after{display:none}
.lic{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none;vertical-align:-5px}
.ppl button{width:76px}.ppl .av{box-shadow:0 0 0 1px var(--ln)}
.ppl span.sk{position:relative;border-color:#ff8a7a;box-shadow:0 0 16px rgba(255,122,104,.6)}
.ppl span.sk:after{content:"";position:absolute;right:1px;bottom:1px;width:13px;height:13px;border-radius:50%;background:#ff6b5e;border:2px solid var(--bg)}
.hero.alert{border-left:1px solid rgba(255,138,122,.35)!important;border-color:rgba(255,138,122,.35)!important;background:linear-gradient(140deg,rgba(240,110,90,.20),rgba(240,164,58,.06) 60%,rgba(255,255,255,.03))!important;box-shadow:0 0 34px rgba(240,110,90,.18)!important}
:root[data-theme=light] .hero.alert{background:#fff4f2!important}
.hero.alert h3{color:#ff8a7a!important}
.hero.alert .sick .t{background:rgba(255,110,95,.18);border-radius:14px;padding:3px 10px;font-size:18px!important;font-variant-numeric:tabular-nums;text-align:right}
.hero.alert .b.sm{border-radius:999px;border:1px solid var(--ln)}
.bn{display:grid;grid-template-columns:1fr 1fr;grid-gap:10px;margin-bottom:14px}
.bx{display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-width:0;border:1px solid var(--ln);border-radius:22px;background:var(--card);box-shadow:var(--shadow);color:var(--tx);font:inherit;padding:14px}
.bx .lic{margin-right:8px;color:var(--pri)}.bx .bh{font-weight:700;font-size:14px}
.bx strong{font-size:27px;font-weight:800;letter-spacing:-.8px;margin-top:6px;font-variant-numeric:tabular-nums;line-height:1.15}
.bx small{display:block;color:var(--mut);font-size:12.5px;line-height:1.35}
.bx .spk{width:100%;height:30px;margin:4px 0}
.bx.hot{border-color:rgba(255,138,122,.4)}.bx.hot strong,.bx.hot .bh .lic{color:#ff8a7a}
.bx.due{border-color:rgba(240,164,58,.55);box-shadow:0 0 24px rgba(240,164,58,.18)}.bx.due .bh .lic,.bx.due strong{color:#f5b544;font-size:22px}
.bx .ok{margin-top:auto;align-self:stretch;border:1px solid var(--ln);border-radius:999px;background:var(--chip);color:var(--tx);font:inherit;font-weight:700;padding:7px}
.bx .ok{margin-top:10px}
.bx.row1{flex-direction:row;align-items:center}.bx.row1 b{display:block}
:root[data-theme=light] .bx.hot strong,:root[data-theme=light] .bx.hot .bh .lic{color:#d9485f}:root[data-theme=light] .bx.due strong,:root[data-theme=light] .bx.due .bh .lic{color:#b45309}
.cycard h2{margin-top:0}.cyb{margin-top:8px}.cyh{display:flex;justify-content:space-between;font-weight:800}
.cytl{position:relative;height:10px;border-radius:9px;background:var(--chip);margin:14px 0 8px}
.cytl i{position:absolute;top:0;height:10px;border-radius:9px}
.cytl em{position:absolute;top:-3px;width:4px;height:16px;margin-left:-2px;border-radius:3px;background:#b9fff1}
.cytl u{position:absolute;top:-5px;width:20px;height:20px;margin-left:-10px;border-radius:50%;border:4px solid #fff;background:#f0627a;box-shadow:0 0 14px rgba(255,255,255,.55)}
.cyf{display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)}
.secs .sec-t{position:relative;border-radius:22px}
.sec-t .si .lic{width:23px;height:23px;color:var(--c);vertical-align:0}
.sec-t span.al:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;margin-right:5px}
</style>`);
})();
