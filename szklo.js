// ---------- Styl „szkło” w całej aplikacji i na ramce: kolory, karty, ikony liniowe, strona osoby ----------
(() => {
  // ===== 1. jeden zestaw ikon liniowych zamiast emoji w nagłówkach, przyciskach i kaflach =====
  const I = {
    steth: '<path d="M5 3v5a4.500 4.500 0 0 0 9 0V3M5 3H3.500M14 3h1.500M9.500 12.500V16a4.500 4.500 0 0 0 9 0v-2"/><circle cx="18.500" cy="11.500" r="2.300"/>',
    chart: '<path d="M4 4v16h16"/><path d="M7.500 14.500l3.500-4 3 2.500 5-6"/>', doc: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', gear: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.600"/><circle cx="9" cy="17" r="2.600"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>',
    wifi: '<path d="M3 9.500a13 13 0 0 1 18 0M6 13a8.700 8.700 0 0 1 12 0M9 16.300a4.300 4.300 0 0 1 6 0"/><path d="M12 19.500h.100"/>', trash: '<path d="M4 7h16M9.500 7V4h5v3M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',
    print: '<path d="M7 8V3h10v5M7 17H4V9.500A1.500 1.500 0 0 1 5.500 8h13A1.500 1.500 0 0 1 20 9.500V17h-3"/><rect x="7" y="14" width="10" height="7"/>', share: '<path d="M12 15V3.500M7.500 7.500L12 3l4.500 4.500M5 13v7h14v-7"/>', down: '<path d="M12 3.500V15M7.500 11l4.500 4.500 4.500-4.500M5 16v4h14v-4"/>',
    cam: '<path d="M4 7.500h4l1.500-3h5l1.500 3h4V20H4z"/><circle cx="12" cy="13.500" r="3.600"/>', pen: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11z"/><path d="M14 6.500l3.500 3.500"/>', gift: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M3 7.500h18V11H3zM12 7.500V21M12 7.500S7 8 7 5s4-2 5 2.500c1-4.500 5-5.500 5-2.500s-5 2.500-5 2.500z"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.300h.100"/>', glass: '<path d="M6.500 3h11M6.500 21h11M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>', timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 2.500h5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>',
    bell: '<path d="M6 16V10.500a6 6 0 0 1 12 0V16l1.500 2h-15zM10 20.500h4"/>', lock: '<rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>', bulb: '<path d="M9 17.500a6.500 6.500 0 1 1 6 0V19H9zM10 21.500h4"/>', box: '<path d="M4 7.500l8-4 8 4v9l-8 4-8-4z"/><path d="M4 7.500l8 4 8-4M12 11.500v9"/>',
    pin: '<path d="M12 21s-7-6-7-11.300a7 7 0 0 1 14 0C19 15 12 21 12 21z"/><circle cx="12" cy="9.700" r="2.500"/>', sync: '<path d="M4.500 10a8 8 0 0 1 14-3L20.500 9M20.500 4v5h-5M19.500 14a8 8 0 0 1-14 3l-2-2M3.500 20v-5h5"/>', find: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', check: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8 12.300l2.800 2.800L16 9.500"/>',
    broom: '<path d="M19.500 3.500L12.500 11M9 10l5 5c-1.500 4-4 5.500-10.500 5.500C5 17.500 5 12.500 9 10zM8 16l-2 4M11 17.500L10 20"/>', star: '<path d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.800z"/>', sick: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 9.500l1.500 1M15.500 9.500l-1.500 1M8.500 16c1.800-2 5.200-2 7 0"/>',
    run: '<circle cx="14.500" cy="4.500" r="1.800"/><path d="M6 10l4-2.500 3.500 2-2.500 4.500 4 2.500-1 4.500M11 14l-2.500 3H4.500M13.500 9.500L16 12h3"/>', ruler: '<path d="M4 3v18M4 6h3M4 10h2M4 14h3M4 18h2"/><circle cx="15" cy="6" r="2.200"/><path d="M11 21v-9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v9M15 15v6"/>', drop: '<path d="M12 3.500s6.500 6.700 6.500 11a6.500 6.500 0 0 1-13 0c0-4.300 6.500-11 6.500-11z"/>',
    sos: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="M6 6l3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500"/>', game: '<path d="M7.500 7.500h9a5 5 0 0 1 4.700 6.500l-.700 2.500c-.600 2-3 2-4 .500L15 15H9l-1.500 2c-1 1.500-3.400 1.500-4-.500l-.700-2.500A5 5 0 0 1 7.500 7.500z"/><path d="M8.500 9.800v3M7 11.300h3M15.500 10.500h.100M17 12.500h.100"/>',
    cross: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>', gym: '<path d="M7 7v10M4 9.500v5M17 7v10M20 9.500v5M7 12h10"/>', cake: '<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 16c2.500 2 5 0 8 0s5.500 2 8 0M12 11V7.500M12 4.500v.500"/>', cloud: '<path d="M7 19a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 9.500a4.800 4.800 0 0 1-.500 9.500z"/>',
    art: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.700 0 2-1 1.500-2.200-.600-1.600.500-2.800 2-2.800h2.500a2.500 2.500 0 0 0 2.500-2.700C20 7.500 16.500 3.500 12 3.500z"/><path d="M8 11h.100M11 7.500h.100M15.500 8.500h.100"/>', snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>', pizza: '<path d="M3.500 7.500C8.500 4.200 15.500 4.200 20.500 7.500L12 21z"/><path d="M5 10c4.300-2.600 9.700-2.600 14 0M9.500 12.500h.100M13.800 11.800h.100M12 16h.100"/>', jar: '<path d="M7 3.500h10v3H7zM6.500 6.500h11A2 2 0 0 1 19 8.500V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8.500a2 2 0 0 1 1.500-2zM5 12h14M5 17h14"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.500 4.500 3.700 4.700M16 5.500h3.500c0 3-1.500 4.500-3.700 4.700M12 13v4M8.500 20.500h7M10 17h4v3.500h-4z"/>', wand: '<path d="M4 20L15 9M17.500 3v4M15.500 5h4M7 4v3M5.500 5.500h3M19 13v3M17.500 14.500h3"/>', cards: '<path d="M4 6h16M4 12h16M4 18h10"/>', link: '<path d="M10 14a4 4 0 0 0 6 .500l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.500l-3 3a4 4 0 0 0 5.700 5.700L12 17"/>', folder: '<path d="M3.500 6.500A1.500 1.500 0 0 1 5 5h4.500l2 2.500H19A1.500 1.500 0 0 1 20.500 9v9.500A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500z"/>',
    pinb: '<path d="M9 3.500h6l-1 6 3.500 3.500H6.500L10 9.500zM12 13v7.500"/>',
    tag: '<path d="M4 4h8l8.500 8.500-8 8L4 12z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
    skin: '<circle cx="9" cy="8" r="3.300"/><path d="M2.800 20a6.200 6.200 0 0 1 12.400 0M15.500 5a3.300 3.300 0 0 1 0 6M17.500 14.300A6.200 6.200 0 0 1 21.200 20"/>'
  };
  const G = '#6fdcb4', A = '#f5b064', R = '#ff8a7a', B = '#7db8ff', V = '#b3a4ff', T = '#5fd9e6', N0 = '';
  const M = { '🌡': ['temp', R], '💊': ['pill', A], '🛒': ['cart', G], '🎤': ['mic', G], '📅': ['cal', B], '📆': ['cal', B], '📄': ['doc', N0], '📋': ['doc', N0], '📃': ['doc', N0], '📷': ['cam', N0], '🍲': ['meals', A], '🍳': ['meals', A], '🍽': ['meals', A], '✏': ['pen', N0], '🎁': ['gift', V], '⚠': ['warn', A], '📤': ['share', N0], '📥': ['down', N0], '⏳': ['glass', A], '🖨': ['print', N0],
    '🩺': ['steth', T], '🎒': ['school', R], '🌙': ['moon', V], '📝': ['note', A], '🖼': ['frame', V], '🎂': ['cake', V], '🩸': ['drop', R], '📶': ['wifi', B], '🗑': ['trash', N0], '☀': ['sun', A], '📖': ['book', A], '📚': ['book', V], '📦': ['box', A], '📍': ['pin', R], '✨': ['wand', A], '🏠': ['home', B], '⏰': ['clock', A], '💉': ['vacc', T], '⚙': ['gear', N0], '🎨': ['art', V], '💡': ['bulb', A], '🔒': ['lock', A], '💧': ['drop', B],
    '🧰': ['stock', R], '🔍': ['find', N0], '🔎': ['find', N0], '🗄': ['folder', A], '🗂': ['folder', A], '📂': ['folder', A], '🤒': ['sick', A], '🤕': ['sick', A], '📞': ['contacts', G], '🚌': ['bus', B], '⏱': ['timer', G], '⏲': ['timer', G], '🔄': ['sync', B], '🌟': ['star', A], '⭐': ['star', A], '🎮': ['game', V], '📈': ['chart', G], '📊': ['chart', G], '🌸': ['cycle', '#f28ab2'], '⛑': ['cross', R], '🔔': ['bell', A], '🧹': ['broom', G], '👕': ['wardrobe', '#f28ab2'],
    '💰': ['exp', G], '🌤': ['cloud', B], '🌦': ['cloud', B], '❄': ['snow', B], '🧊': ['snow', B], '🏆': ['trophy', A], '🧳': ['pack', B], '🆘': ['sos', R], '🆕': ['wand', A], '🎓': ['school', V], '🥫': ['jar', G], '🍕': ['pizza', A], '✅': ['check', G], '👤': ['ruler', B], '👥': ['skin', B], '👨‍👩‍👧': ['skin', B], '🏃': ['run', A], '🎯': ['run', A], '💪': ['gym', A], '🧂': ['jar', N0], '🌈': ['star', V], '🔗': ['link', B], '🛠': ['gear', N0], '🔠': ['cards', N0], '🔤': ['cards', V], '💬': ['note', N0], '📲': ['share', G], '🐞': ['warn', R], '🧭': ['pin', G], '👨‍👩‍👧‍👦': ['skin', B], '📺': ['frame', V], '🔧': ['gear', N0], '🚗': ['pick', B], '📌': ['pinb', A], '💾': ['folder', B], '🧩': ['cards', V], '🗓': ['cal', B], '🏷': ['tag', N0], '💳': ['exp', B], '🤔': ['bulb', A], '💸': ['exp', G], '🍼': ['jar', B], '🛏': ['home', N0], '🧴': ['jar', T], '📸': ['cam', N0], '🌡️': ['temp', R] };
  const svg = (k, c) => { const s = I[k] ? `<svg class="lic" viewBox="0 0 24 24">${I[k]}</svg>` : window.asIcon(k); return c ? s.replace('<svg ', `<svg style="color:${c}" `) : s; };
  const KEYS = Object.keys(M).sort((a, b) => b.length - a.length);
  const WHERE = 'h1,h2,h3,button,summary,.lab,.si,.ic,label,label>b,.hb,.hub i,.ppg i,.bt,.tic,.belsep';
  const SKIP = '.wky,.wtx,.wpv,.wbig,.gmg,.qgrid,.icos,.ttt,.chk,#ring,.hc,.hstep,.he,.chip2,.chore,.wish,#pv,#ss,.note,#notes,div.kb,.catg,#rcg,.tutov,.cheer,option,textarea,svg,.chips[data-multi]';
  function one(el) {
    if (el.closest(SKIP)) return;
    let n = el.firstChild; while (n && ((n.nodeType === 3 && !n.data.trim()) || n.nodeType === 8)) n = n.nextSibling;
    if (!n || n.nodeType !== 3) return;
    const s = n.data.replace(/^\s+/, ''), k = KEYS.find(x => s.startsWith(x)); if (!k) return;
    const pri = el.matches('.pri,.danger');
    n.data = ' ' + s.slice(k.length).replace(/^[\uFE0F\u200D]+/, '').replace(/^\s+/, '');
    n.parentNode.insertBefore(document.createRange().createContextualFragment(svg(M[k][0], pri ? '' : M[k][1])), n);
  }
  const icons = root => { if (root.nodeType !== 1) return; if (root.matches(WHERE)) one(root); root.querySelectorAll(WHERE).forEach(one); };
  window.icObs = new MutationObserver(L => L.forEach(m => { if (m.type === 'characterData') { const p = m.target.parentElement; if (p && p.matches(WHERE)) one(p); } else if (m.addedNodes.length) { if (m.target.matches && m.target.matches(WHERE)) one(m.target); m.addedNodes.forEach(icons); } }));
  icObs.observe(document.body, { childList: true, subtree: true });
  icons(document.body);

  // ===== 2. strona osoby =====
  const rel = dt => { const m = Math.round((Date.now() - toDate(dt).getTime()) / 6e4), h = String(dt).slice(11, 16); if (m >= 0 && m < 60) return m + ' min temu'; if (String(dt).slice(0, 10) === today()) return 'dziś ' + h; const y = new Date(); y.setDate(y.getDate() - 1); return dstr(y) === String(dt).slice(0, 10) ? 'wczoraj ' + h : fmtD(String(dt).slice(0, 10)); };
  const when = dt => { const d = String(dt).slice(0, 10), h = String(dt).slice(11, 16), t = new Date(); t.setDate(t.getDate() + 1); return (d === today() ? 'dziś ' : d === dstr(t) ? 'jutro ' : fmtD(d) + ' ') + h; };
  function curve(vals) {
    if (vals.length < 2) return ''; const lo = Math.min(...vals), r = (Math.max(...vals) - lo) || 1, P = vals.map((v, i) => [4 + i * 88 / (vals.length - 1), 27 - (v - lo) / r * 21]);
    const d = P.map((q, i) => { if (!i) return 'M' + q; const a = P[i - 1], x = (a[0] + q[0]) / 2; return `C${x},${a[1]} ${x},${q[1]} ${q}`; }).join(' '), e = P[P.length - 1];
    return `<svg class="gsp" viewBox="0 0 100 34"><path d="${d} L${e[0]},34 L4,34z" fill="currentColor" opacity=".13"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="3.200" fill="currentColor"/></svg>`;
  }
  const chip = (k, c) => `<span class="zgi" style="color:${c || 'var(--tx)'}">${svg(k)}</span>`;
  const tile = (k, c, t, a, b, on) => `<button class="zgt" onclick="${on}">${chip(k, c)}<b>${t}</b><span>${a}</span>${b ? `<small>${b}</small>` : ''}</button>`;
  PAGES.person = { title: p => kidName(p.id), r: p => {
    const id = p.id, k = byId('children', id); if (!k || k.del) return '';
    const grown = isAdult(k), td = today(), priv = !!(window.hiddenCol && window.hiddenCol('poop'));
    const temps = live('symptoms').filter(s => s.child === id && s.temp !== '' && s.temp != null).sort((a, b) => a.dt.localeCompare(b.dt)), lt = temps[temps.length - 1];
    const fresh = lt && Date.now() - toDate(lt.dt).getTime() < 7 * 864e5, hot = fresh && +lt.temp >= 37.5;
    const ill = sickList().find(x => x.k.id === id), ep = activeEp(id);
    const syms = live('symptoms').filter(s => s.child === id && !s.healed && symTxt(s) && !/^Pomiar temperatury$/.test(symTxt(s))).sort((a, b) => b.dt.localeCompare(a.dt));
    const recent = syms.find(s => Date.now() - toDate(s.dt).getTime() < 3 * 864e5);
    const state = ill ? ['bad', 'sick', ep ? 'Choruje: ' + esc(ep.name || 'infekcja') : 'Gorączka'] : recent ? ['warn', 'sick', 'Zgłoszony objaw'] : ['ok', 'check', 'Bez zgłoszonych objawów'];
    const dose = live('doses').filter(d => d.child === id).sort((a, b) => b.dt.localeCompare(a.dt))[0];
    const nx = careToday([k]).filter(x => !x.done && x.t > Date.now() - 3 * 36e5)[0];
    const vis = live('visits').filter(v => v.child === id && v.dt >= nowLocal().slice(0, 16)).sort((a, b) => a.dt.localeCompare(b.dt))[0];
    const act = actsOn(td).filter(a => a.child === id)[0], allActs = live('acts').filter(a => a.child === id).length;
    const tdo = todoOpen(id), td0 = tdo.length, W = live('wishes').filter(w => w.who === id && !w.done).length;
    const ch = choresFor(td).filter(c => c.who === id || c.who === 'all' || (c.who === 'adults' && grown)), chd = ch.filter(c => doneOf(c.id, td).length).length;
    const m = lastMeasure(id), tr = window.trWeek ? trWeek(id) : { n: 0 };
    const L = !grown && lessonsOf(id), dw = rDow(td), les = L && dw <= 5 && lesDay(L, dw);
    const P2 = priv ? [] : live('poop').filter(x => x.child === id).sort((a, b) => b.dt.localeCompare(a.dt));
    let openM = ill || recent; try { const s = localStorage.getItem('rd_med_' + id); if (s) openM = s === '1'; } catch (e) { }
    let h = `<div class="card zgh ${state[0]}"><div class="gav">${avatar(k, 84)}<i></i></div><div class="grow"><div class="zgn">${esc(k.name)}</div><div class="mut">${esc(ageTxt(k.birth))}</div><span class="gst">${svg(state[1])} ${state[2]}</span></div></div>
      <div class="g2"><div class="zgt big${hot ? ' hot' : ''}" onclick="${lt ? `openP({t:'flow',id:'${id}'})` : `tempDlg('${id}')`}"><div class="zgr">${chip('temp', R)}<b>Temperatura</b></div>${fresh ? `<div class="zgr"><strong>${fmtN(lt.temp)}°</strong><span class="gsw" style="color:${hot ? R : G}">${curve(temps.slice(-8).map(s => +s.temp))}</span></div>` : '<strong>–</strong>'}
        <div class="zgr end"><small>${lt ? rel(lt.dt) : 'brak pomiarów'}</small><button class="zgp" onclick="event.stopPropagation();tempDlg('${id}')">＋ Pomiar</button></div></div>
      <div class="zgt big${nx ? ' due' : ''}" onclick="openP({t:'doses'})"><div class="zgr">${chip('pill', A)}<b>Leki</b></div><span>${nx ? 'Następny: ' + esc(nx.c.med) + ' o ' + esc(nx.k.slice(11)) : 'Nic zaplanowanego'}</span><div class="zgr end"><small>${dose ? 'Ostatnio: ' + esc(dose.med) + ', ' + rel(dose.dt) : 'brak podanych'}</small><button class="zgp" onclick="event.stopPropagation();doseDlg({child:'${id}'})">＋ Podaj</button></div></div></div>
      <div class="g3">${tile('check', G, 'Do zrobienia', td0 ? td0 + ' ' + plural(td0, 'rzecz', 'rzeczy', 'rzeczy') : 'Lista pusta', td0 ? esc(tdo[0].name).slice(0, 34) : '', `openP({t:'todo',id:'${id}'})`)}
      ${tile('broom', T, 'Obowiązki', ch.length ? 'Dziś ' + chd + ' z ' + ch.length : 'Dziś wolne', points(id) ? points(id) + ' pkt' : '', `openP({t:'pchores',id:'${id}'})`)}
      ${tile('star', A, 'Marzenia', W ? W + ' na liście' : 'Dodaj pierwsze', '', `openP({t:'pwish',id:'${id}'})`)}
      ${tile('gym', R, 'Treningi', tr.n ? 'W tym tyg. ' + tr.txt : 'Zapisz trening', tr.last ? esc(tr.last.kind) + ', ' + rel(tr.last.dt) : '', `openP({t:'treningi',id:'${id}'})`)}
      ${grown ? '' : tile('school', V, 'Lekcje', les && les.rows.length ? 'Dziś ' + les.rows[0].s.replace(/^0/, '') + '–' + les.out.replace(/^0/, '') : L ? 'Dziś bez lekcji' : 'Dodaj plan', '', `lessonsDlg('${id}')`)}
      ${tile('run', A, 'Zajęcia', act ? esc(act.name) + (act.time ? ' ' + esc(act.time) : '') : allActs ? 'Dziś nic' : 'Dodaj zajęcia', '', "openP({t:'acts'})")}
      ${tile('ruler', B, 'Profil i pomiary', m && (m.h || m.w) ? [m.h ? fmtN(m.h) + ' cm' : '', m.w ? fmtN(m.w) + ' kg' : ''].filter(Boolean).join(' · ') : 'Dodaj pomiar', m ? esc(fmtD(m.date)) : '', `openP({t:'child',id:'${id}'})`)}
      ${tile('note', A, 'Kartka na ramkę', 'Napisz wiadomość', '', `noteDlg(${esc(JSON.stringify(k.name + ', '))})`)}</div>
      <details class="gmed" ${openM ? 'open' : ''} ontoggle="try{localStorage.setItem('rd_med_${id}',this.open?'1':'0')}catch(e){}"><summary>${chip('steth', T)}<span class="grow"><b>Medyczne</b><small>objawy, wizyty, przebieg, raport, wypróżnienia</small></span></summary><div class="g3">
      ${tile('sick', A, 'Objawy', 'Zgłoś objaw', recent ? esc(symTxt(recent)).slice(0, 40) : '', `editSym(null,'${id}')`)}
      ${tile('steth', T, 'Wizyta', vis ? esc(vis.spec || 'Lekarz') : 'Umów wizytę', vis ? when(vis.dt) : '', vis ? `openP({t:'visit',id:'${vis.id}'})` : `editVisit(null,'${id}')`)}
      ${tile('chart', G, 'Przebieg', 'Historia i wykres', '', `openP({t:'flow',id:'${id}'})`)}
      ${tile('doc', '', 'Raport', 'Dla lekarza', '', `reportDlg('${id}')`)}
      ${priv ? tile('lock', A, 'Prywatne', 'Pokaż po PIN-ie', '', 'frPriv()') : tile('cards', '', 'Wypróżnienia', P2[0] ? rel(P2[0].dt) : 'Zapisz', P2[0] ? esc(window.poopTxt(P2[0])).slice(0, 40) : '', P2[0] ? `openP({t:'wypr',id:'${id}'})` : `poopDlg('${id}')`)}</div></details>`;
    return h;
  } };
  // lista wypróżnień na osobnej stronie (dane te same co dotąd)
  PAGES.wypr = { title: p => 'Wypróżnienia – ' + kidName(p.id), r: p => {
    if (window.hiddenCol && window.hiddenCol('poop')) return '<div class="card"><h2>🔒 Prywatne</h2><button class="b" onclick="frPriv()">Pokaż po PIN-ie</button></div>';
    const L = live('poop').filter(x => x.child === p.id).sort((a, b) => b.dt.localeCompare(a.dt));
    return `<button class="b pri" style="width:100%;margin-bottom:12px" onclick="poopDlg('${p.id}')">＋ Dodaj wpis</button><div class="card"><div class="list">${L.slice(0, 100).map(x => `<div class="it" onclick="poopDlg('${p.id}','${x.id}')"><div class="grow"><b>${esc(fmtDT(x.dt))}</b><div class="mut">${esc(window.poopTxt(x))}</div></div></div>`).join('') || '<p class="mut">Brak wpisów.</p>'}</div></div>`;
  } };

  // na ramce (i na karcie punktów) pod osobą też: do zrobienia i treningi
  { const p0 = personHtml; personHtml = function (id) {
    const h = p0.apply(this, arguments); if (!h) return h;
    const T = todoOpen(id), w = window.trWeek ? trWeek(id) : { n: 0 };
    const box = (t, inner, on) => `<div class="pbox"><div class="rowb"><h3>${t}</h3><button class="b sm" onclick="${on}">＋</button></div>${inner}</div>`;
    return h.replace(/<\/div>$/, '') + box('✅ Do zrobienia', T.map(t => `<div class="wish"><button aria-label="Zrobione" onclick="todoTog('${t.id}')">☐</button><span onclick="todoEdit('${t.id}')">${esc(t.name)}<small style="color:${todoPr(t)[1]}">${todoPr(t)[0]} · +${todoPts(t)} ⭐</small></span></div>`).join('') || '<p class="mut">Lista pusta</p>', `todoDlg('${id}')`)
      + box('💪 Treningi', w.last ? `<div><b>${w.n ? w.txt : '0 min'}</b> <span class="mut">w tym tygodniu</span></div><div class="mut">Ostatnio: ${esc(w.last.kind)}, ${rel(w.last.dt)}</div>` : '<p class="mut">Jeszcze nie ma treningów</p>', `trEdit('${id}')`) + '</div>';
  }; }

  // ===== 3. wygląd =====
  const K = ':root[data-theme=dark]', card = 'linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.02) 60%)', F = 'html.ramka';
  document.head.insertAdjacentHTML('beforeend', `<style>
${K}{--bg:#0b1020;--card:rgba(62,76,108,.34);--ln:rgba(255,255,255,.15);--chip:rgba(255,255,255,.1);--mut:#a3adc4;--shadow:inset 0 1px 0 rgba(255,255,255,.08),0 12px 30px rgba(0,0,0,.32)}
${K} body{background:#0b1020}
${K} body:before{background:radial-gradient(75% 34% at 100% 14%,rgba(222,140,70,.27),transparent),radial-gradient(55% 22% at 78% 26%,rgba(190,74,66,.16),transparent),radial-gradient(70% 36% at 0% 84%,rgba(60,170,132,.24),transparent),linear-gradient(#0c1224,#0b1020)}
${K} header,${K} #people{background:transparent}${K} header:before{content:"";position:absolute;left:0;right:0;top:0;bottom:-8px;z-index:-1;background:linear-gradient(#0c1224 72%,rgba(12,18,36,0))}
${K} .belr,${K} .card,${K} .pbox,${K} .tile,${K} .sec-t,${K} .bx,${K} .belka>summary,${K} .mgrp>summary,${K} .ppg button{background-image:${card};border:1px solid var(--ln)}
.card,.pbox{border-radius:26px;padding:16px 18px}.belka>summary,.mgrp>summary{border-radius:22px!important}
.card.warm,${K} .card.warm{border-color:rgba(245,176,100,.55);box-shadow:0 0 26px rgba(245,160,80,.16),inset 0 0 40px rgba(245,160,80,.08)}
${K} input:not([type=checkbox]):not([type=range]),${K} select,${K} textarea{background:rgba(8,12,26,.45);border:1px solid var(--ln);border-radius:16px}
.b{border-radius:999px;padding:10px 16px;border:1px solid transparent}${K} .b:not(.pri):not(.danger){border-color:var(--ln);background:rgba(255,255,255,.09)}${K} .b.danger{background:rgba(255,107,94,.18);color:#ffa79c;border-color:rgba(255,107,94,.35)}
${K} .b.pri{background:linear-gradient(135deg,#7be6bf,#3fb48f);box-shadow:0 6px 20px rgba(76,195,154,.24)}
${K} .chip{background:rgba(255,255,255,.07);border-color:var(--ln)}${K} .chip.on{background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a;border-color:transparent}
#back{width:44px;height:44px;padding:0;border-radius:15px;background:var(--card);border:1px solid var(--ln)!important;color:var(--tx);place-items:center;text-align:center}#theme{border:1px solid var(--ln)}
${K} nav{background:rgba(38,48,74,.94);border:1px solid var(--ln)}${K} nav button.on{background:rgba(255,255,255,.14);color:#7be6bf}
${K} #sheet{background:linear-gradient(165deg,#202a44,#141b30 65%);border:1px solid var(--ln);border-bottom:0}${K} #ov{background:rgba(5,8,18,.66)}
${K} #rc{background:radial-gradient(75% 34% at 100% 10%,rgba(222,140,70,.22),transparent),radial-gradient(70% 36% at 0% 88%,rgba(60,170,132,.20),transparent),#0b1020}
${K} #toast{background:#263150;border:1px solid var(--ln)}${K} option,${K} optgroup{background:#1a2238}
h1 .lic,h2 .lic,h3 .lic,summary .lic{margin-right:4px}.b .lic,.chip .lic{width:19px;height:19px;vertical-align:-4px}
.zgh{display:flex;align-items:center;--s:${G}}.zgh.warn{--s:${A}}.zgh.bad{--s:${R}}${K} .zgh{background-image:radial-gradient(60% 120% at 88% 40%,rgba(222,140,70,.34),transparent),${card};border-color:rgba(245,176,120,.42);box-shadow:0 0 28px rgba(245,160,90,.14)}
.gav{position:relative;margin-right:18px;border-radius:50%;padding:5px;border:3px solid var(--s);box-shadow:0 0 20px -2px var(--s)}.gav .av{margin:0;box-shadow:none}.gav>i{position:absolute;right:4px;bottom:4px;width:19px;height:19px;border-radius:50%;background:var(--s);border:3px solid #1a2136}:root[data-theme=light] .gav>i{border-color:#fff}
.zgn{font-size:28px;font-weight:800;letter-spacing:-.5px;line-height:1.15}.gst{display:inline-flex;align-items:center;margin-top:9px;border:1px solid var(--ln);border-radius:999px;padding:5px 12px;font-size:13.500px;font-weight:600;background:var(--chip)}.gst .lic{width:17px;height:17px;margin-right:6px;color:var(--s)}
.g2,.g3{display:grid;grid-gap:10px;margin-bottom:10px}.g2{grid-template-columns:repeat(2,minmax(0,1fr))}.g3{grid-template-columns:repeat(3,minmax(0,1fr))}
.zgt{display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-width:0;background:var(--card);border:1px solid var(--ln);border-radius:24px;box-shadow:var(--shadow);color:var(--tx);font:inherit;padding:12px 11px;cursor:pointer;overflow:hidden}${K} .zgt{background-image:${card}}
.zgt>b{font-size:13.500px;letter-spacing:-.2px;line-height:1.2;margin:9px 0 3px}.zgt span:not(.zgi):not(.gsw){font-size:12.500px;line-height:1.3}.zgt small{font-size:12px;line-height:1.3;color:var(--mut)}
.zgi{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:13px;border:1px solid currentColor;background:rgba(128,140,170,.14);box-shadow:0 0 14px -5px currentColor}.zgi .lic{width:22px;height:22px;vertical-align:0}
.zgt.big{padding:14px;min-height:148px}.zgr{display:flex;align-items:center;width:100%;min-width:0}.zgr b{margin-left:10px;font-size:15px}.zgt.big>span{margin-top:10px}.zgr.end small{min-width:0}.zgt.hot strong{color:#ff9d8f}.zgt strong{font-size:31px;font-weight:800;letter-spacing:-1px;font-variant-numeric:tabular-nums;line-height:1.3;margin-top:5px}.gsw{flex:1;min-width:0;margin-left:8px}.gsp{display:block;width:100%;height:36px}
.zgr.end{margin-top:auto;padding-top:8px;justify-content:space-between}.zgt em{font-style:normal;color:${R}}.zgp{flex:none;margin-left:6px;border:1px solid var(--ln);border-radius:999px;background:var(--chip);color:var(--tx);font:inherit;font-size:12.500px;font-weight:700;padding:7px 10px}
${K} .zgt.hot{border-color:rgba(255,138,122,.6);box-shadow:0 0 24px rgba(255,120,100,.22),inset 0 0 34px rgba(255,120,100,.10)}${K} .zgt.due{border-color:rgba(245,176,100,.6);box-shadow:0 0 24px rgba(245,160,80,.2),inset 0 0 34px rgba(245,160,80,.09)}
.gmed>summary{list-style:none;display:flex;align-items:center;background:var(--card);border:1px solid var(--ln);border-radius:24px;padding:12px 14px;margin-bottom:10px;font-weight:400}${K} .gmed>summary{background-image:${card}}.gmed>summary::-webkit-details-marker{display:none}.gmed>summary .grow{flex:1;margin-left:12px}.gmed summary small{display:block;color:var(--mut);font-size:12.500px}.gmed>summary:after{content:'▾';opacity:.6}.gmed[open]>summary:after{content:'▴'}
.hub i .lic{width:26px;height:26px}.hub button{border:1px solid var(--ln)!important;border-radius:20px!important}${K} .hub button{background-image:${card}}.phead .b{white-space:nowrap}
${K} .card.ep{color:var(--tx);background-color:rgba(245,176,100,.10);border-color:rgba(245,176,100,.45)}${K} .card.ep b{color:${A}}
:root[data-theme=light] .zgi,:root[data-theme=light] .lic[style],:root[data-theme=light] .zgt.hot strong,:root[data-theme=light] .gsw,:root[data-theme=light] .gst .lic{filter:brightness(.68) saturate(1.5)}
.rcvb{display:flex;flex-wrap:wrap;margin:4px 0 8px}.rcvb .chip{margin:0 6px 6px 0}.rcvs{grid-column:1/-1;margin:0 0 6px 16px;padding-left:10px;border-left:2px solid rgba(255,160,110,.5)}.rcvs .rcc{width:100%}
.usr{display:flex;align-items:center;padding:9px 0;border-bottom:1px solid var(--ln)}.usr:last-child{border:0}.usr>label:first-child{flex:1;display:flex;align-items:center;margin:0;color:var(--tx)}.usr input[type=checkbox]{margin-right:10px;flex:none}.usr small{display:block}.usq{white-space:nowrap;margin:0}.usq input[type=number]{width:84px;display:inline-block;margin:0}
/* --- ramka --- */
#frBg{background:radial-gradient(60% 60% at 100% 0%,rgba(222,140,70,.30),transparent),radial-gradient(45% 45% at 74% 30%,rgba(190,74,66,.14),transparent),radial-gradient(60% 65% at 0% 100%,rgba(60,170,132,.26),transparent),#0b1020!important}
${F} #fr{background:rgba(11,16,32,.42)!important;--card:rgba(62,76,108,.40);--tx:#f4f6fb;--mut:#b6bfd3;--chip:rgba(255,255,255,.11);--ln:rgba(255,255,255,.16);--bg:#141b30}
${F} #fr .k,${F} #fr .pbox,${F} #fr .opt,${F} #fr button.hc,${F} #fr .qgrid button:not(.on),${F} #fr .dv:not(.on),${F} #fr .kb button:not(.ok):not(.no),${F} .gmi,${F} .pkb,${F} #fr .pzd button,${F} #fr .bcol,${F} #fr .belka>summary{background:${card},rgba(62,76,108,.40)!important;border:1px solid rgba(255,255,255,.15)!important}
${F} #fr .k,${F} #fr .pbox{border-radius:26px}${F} #fr .rcbigt{background:radial-gradient(90% 120% at 100% 0%,rgba(255,138,92,.32),transparent),${card},rgba(62,76,108,.4)!important;border-color:rgba(255,160,110,.55)!important;box-shadow:0 0 26px rgba(255,140,90,.16)!important}
${F} #fr .wxk{background:radial-gradient(80% 90% at 100% 0%,rgba(110,170,255,.22),transparent),${card},rgba(62,76,108,.4)!important}
${F} #fr .clkk{background:radial-gradient(70% 90% at 50% 0%,rgba(90,210,160,.14),transparent),${card},rgba(62,76,108,.4)!important}
${F} #fr .botr .ic{flex:none;width:clamp(34px,6vh,54px);height:clamp(34px,6vh,54px)}${F} #fr .ic{border-radius:15px;box-shadow:0 0 16px -5px currentColor!important;border:1px solid rgba(255,255,255,.22)}${F} #fr .ic .lic{width:58%;height:58%;vertical-align:0}
${F} #fr .hb,${F} #frTop button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.17)}${F} #fr .hb{border-radius:999px}${F} #fr .hb.pri{background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a;border-color:transparent}${F} #fr .vbar>.hb:first-child{border-radius:20px}
${F} #frTop button .lic{width:26px;height:26px}${F} #fr .lab .lic{width:20px;height:20px}
${F} #fr .chip2:not(.hot):not(.tr){background:rgba(255,255,255,.12)}
${F}.frOn #sheet{--card:rgba(62,76,108,.40);--tx:#f4f6fb;--mut:#b6bfd3;--chip:rgba(255,255,255,.12);--ln:rgba(255,255,255,.16);--bg:rgba(8,12,26,.45);background:linear-gradient(165deg,#222c48,#141b30 65%);border:1px solid rgba(255,255,255,.16)}
${F}.frOn #sheet input:not([type=checkbox]):not([type=range]),${F}.frOn #sheet select,${F}.frOn #sheet textarea{background:rgba(8,12,26,.45);border-color:rgba(255,255,255,.16)}${F}.frOn #sheet .b:not(.pri){background:rgba(255,255,255,.12)}${F}.frOn #sheet .b.pri{background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a}
${F} #fr .k[style*="3a1f1f"]{background:linear-gradient(120deg,rgba(255,96,80,.34),rgba(255,96,80,.10))!important;border-color:rgba(255,130,110,.5)!important}
${F} #fr .gcal{background:rgba(40,52,82,.7);border:1px solid rgba(255,255,255,.15)}${F} #fr .gh>div,${F} #fr .ga{border-bottom-color:rgba(255,255,255,.14)}${F} #fr .gd{border-left-color:rgba(255,255,255,.12);background-image:repeating-linear-gradient(rgba(0,0,0,0) 0,rgba(0,0,0,0) calc(var(--hh) - 1px),rgba(255,255,255,.12) calc(var(--hh) - 1px),rgba(255,255,255,.12) var(--hh))}
#ring{background:radial-gradient(60% 60% at 100% 0%,rgba(222,140,70,.3),transparent),#0b1020!important}
</style>`);
})();
