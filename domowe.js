// ---------- Dom i auto, prezenty, odbiory dzieci (domyślnie ukryte), automatyczna kopia na Dysk ----------
window.odbOn = () => !!fam().odb;
(() => {
  const addM = (d, m) => { const x = toDate(d), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + m); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return dstr(x); };
  window.addMonths = addM;
  const days = d => dN(d) - dN(today());

  // ===== Dom i auto (kolekcja terms, grp = 'dom' – przypomnienia działają jak przy dokumentach) =====
  const HT = [['OC auta', 12], ['Przegląd auta', 12], ['Wymiana oleju', 12], ['Opony', 6], ['Serwis pieca / kotła', 12], ['Przegląd kominiarski', 12], ['Przegląd gazowy', 12], ['Czujnik czadu / dymu', 6], ['Filtr wody', 3], ['Ubezpieczenie domu', 12], ['Gwarancja', 0], ['Inne', 0]];
  window.houseEdit = id => {
    const t = id ? byId('terms', id) : { id: uid(), grp: 'dom', type: 'OC auta', remind: 14, person: '' }, isNew = !id;
    form(isNew ? 'Dom i auto' : t.title || t.type, [{ k: 'type', l: 'Co to', t: 'sel', o: HT.map(x => x[0]) }, { k: 'title', l: 'Opis', ph: 'np. Skoda, pralka Bosch' }, { k: 'exp', l: 'Termin (przy gwarancji: koniec)', t: 'date' }, { k: 'buy', l: 'Data zakupu (tylko gwarancja – termin policzę sam)', t: 'date' }, { k: 'gar', l: 'Gwarancja ile miesięcy', t: 'number', ph: '24' },
      { k: 'every', l: 'Powtarzać co ile miesięcy (puste = nie)', t: 'number' }, { k: 'remind', l: 'Przypomnij ile dni wcześniej', t: 'number' }, { k: 'note', l: 'Uwagi (firma, telefon, numer polisy)' }],
      t, v => { if (v.type === 'Gwarancja' && v.buy && !v.exp) v.exp = addM(v.buy, +v.gar || 24); if (!v.exp) { toast('Podaj termin'); return false; }
        if (isNew && v.every === '' && v.type !== 'Gwarancja') v.every = (HT.find(x => x[0] === v.type) || [0, 0])[1] || ''; put('terms', Object.assign(t, v)); if (window.reAlarms) reAlarms(); },
      { top: `${thumbs(t.id, true)}<button class="b" style="width:100%" onclick="addFiles('${t.id}','','image/*',()=>toast('Zdjęcie dodane'))">📷 Zdjęcie paragonu / polisy</button>`, del: id ? () => del('terms', id) : null });
  };
  window.houseDone = id => {
    const t = byId('terms', id), n = +t.every || 0; if (!n) return houseEdit(id);
    const next = addM(today() > t.exp ? today() : t.exp, n); if (!confirm('Zrobione? Następny termin: ' + fmtD(next))) return;
    t.last = today(); t.exp = next; put('terms', t); render(); toast('Następny termin: ' + fmtD(next));
  };
  PAGES.house = { title: () => 'Dom i auto', r: () => {
    const L = live('terms').filter(t => t.grp === 'dom').sort((a, b) => (a.exp || '9').localeCompare(b.exp || '9')), old = live('terms').filter(t => t.grp !== 'dom' && /auta|Ubezpieczenie/.test(t.type));
    const row = t => { const d = days(t.exp); return `<div class="it"><div class="grow" onclick="houseEdit('${t.id}')"><b>${esc(t.title ? t.type + ' – ' + t.title : t.type)}</b><div class="mut">${t.type === 'Gwarancja' ? 'do' : 'termin'} ${esc(fmtD(t.exp))}${+t.every ? ' · co ' + t.every + ' mies.' : ''}${t.last ? ' · ostatnio ' + esc(fmtD(t.last)) : ''}${t.note ? ' · ' + esc(t.note) : ''}</div>${thumbs(t.id)}</div><div style="text-align:right"><span class="tag ${d < 0 ? 'red' : d <= (+t.remind || 14) ? 'yel' : 'grn'}">${d < 0 ? 'po terminie' : d === 0 ? 'dziś' : d + ' dni'}</span>${+t.every ? `<br><button class="b sm" style="margin-top:6px" onclick="houseDone('${t.id}')">✓ Zrobione</button>` : ''}</div></div>`; };
    const A = L.filter(t => t.type !== 'Gwarancja'), G = L.filter(t => t.type === 'Gwarancja');
    return `<button class="b pri" style="width:100%;margin-bottom:12px" onclick="houseEdit()">＋ Termin / gwarancja</button><div class="card"><h2>🔧 Przeglądy i opłaty</h2><div class="list">${A.map(row).join('') || '<p class="mut">Dodaj np. OC, przegląd auta, serwis pieca. Przypomnę wcześniej.</p>'}</div></div>
      <div class="card"><h2>📄 Gwarancje</h2><div class="list">${G.map(row).join('') || '<p class="mut">Sfotografuj paragon i podaj datę zakupu, a policzę koniec gwarancji.</p>'}</div></div>
      ${old.length ? `<div class="card"><p class="mut">W „Dokumentach i terminach” też są: ${esc(old.map(t => t.title || t.type).join(', '))}.</p><button class="b" onclick="houseMove()">Przenieś tutaj</button></div>` : ''}`;
  } };
  window.houseMove = () => { live('terms').filter(t => t.grp !== 'dom' && /auta|Ubezpieczenie/.test(t.type)).forEach(t => { t.grp = 'dom'; put('terms', t); }); render(); };

  // ===== Prezenty =====
  const sizes = k => [k.clothes ? 'ubrania ' + k.clothes : '', k.shoe ? 'but ' + k.shoe : '', k.sizeNote || ''].filter(Boolean).join(', ');
  const wish = id => live('wishes').filter(w => w.who === id && !w.done);
  const giftTxt = k => { const b = nextBday(k.birth), W = wish(k.id), z = sizes(k); return [k.name + (b ? ' kończy ' + b.age + ' ' + plural(b.age, 'rok', 'lata', 'lat') + ' – ' + fmtD(dstr(b.date)) : ''), W.length ? 'Marzy o:\n' + W.map(w => '• ' + w.name + (w.note ? ' (' + w.note + ')' : '')).join('\n') : '', z ? 'Rozmiary: ' + z : ''].filter(Boolean).join('\n\n'); };
  window.giftTxt = giftTxt;
  window.giftSend = id => { const k = byId('children', id); shareText('Prezent – ' + k.name, giftTxt(k)); };
  PAGES.gifts = { title: () => 'Prezenty', r: () => kids().map(k => ({ k, b: nextBday(k.birth) })).sort((a, b) => (a.b ? a.b.days : 999) - (b.b ? b.b.days : 999)).map(({ k, b }) => { const W = wish(k.id), z = sizes(k);
    return `<div class="card"><div class="row">${avatar(k, 44)}<div class="grow"><b style="font-size:17px">${esc(k.name)}</b><div class="mut">${b ? (b.days ? 'urodziny za ' + b.days + ' ' + plural(b.days, 'dzień', 'dni', 'dni') : 'urodziny dziś!') + ' · kończy ' + b.age : 'brak daty urodzenia'}</div></div><button class="b sm" onclick="giftSend('${k.id}')">📤 Wyślij</button></div>
      <div style="margin-top:8px">${W.map(w => '🌟 ' + esc(w.name)).join('<br>') || '<span class="mut">Lista marzeń jest pusta</span>'}</div><div class="mut" style="margin-top:6px">${z ? 'Rozmiary: ' + esc(z) : 'Rozmiary niewpisane'}</div><div class="btns"><button class="b sm" onclick="openP({t:'pwish',id:'${k.id}'})">＋ Marzenie</button><button class="b sm" onclick="sizeEdit('${k.id}')">Rozmiary</button></div></div>`; }).join('') };

  // ===== Odbiory dzieci – włączane w opcjach, wspólnie dla rodziny =====
  // pickups: stały plan {child, dow 1–7, time, who, place} albo zmiana na dzień {child, date, …}; ok = odebrane (wpis dnia)
  const dayRow = (child, ds) => live('pickups').find(p => p.child === child && p.date === ds) || live('pickups').find(p => p.child === child && !p.date && +p.dow === rDow(ds));
  window.pickDay = ds => odbOn() ? kids().filter(k => !isAdult(k)).map(k => ({ k, p: dayRow(k.id, ds) })).filter(x => x.p && !x.p.off).sort((a, b) => (a.p.time || '').localeCompare(b.p.time || '')) : [];
  window.pickOk = (child, ds) => { const p = dayRow(child, ds), id = 'pk_' + child + '_' + ds; const o = p.date ? p : { id, child, date: ds, time: p.time, who: p.who, place: p.place }; o.ok = o.ok ? 0 : nowLocal().slice(11, 16); o.okBy = S.me || ''; put('pickups', o); refreshAll(); };
  const WHO = () => kids().filter(isAdult).map(k => k.name).concat([...new Set(live('pickups').map(p => p.who))]).filter((x, i, a) => x && a.indexOf(x) === i);
  const endOf = (id, dow) => { try { const l = lessonsOf(id), d = l && lesDay(l, dow); return d ? d.out : ''; } catch (e) { return ''; } };
  window.pickEdit = (child, dow, ds) => {
    const cur = ds ? dayRow(child, ds) : live('pickups').find(p => p.child === child && !p.date && +p.dow === dow), w = WHO();
    const v = { who: cur ? cur.who : '', time: cur ? cur.time : endOf(child, dow), place: cur ? cur.place : '' };
    form(kidName(child) + ' – ' + (ds ? 'tylko ' + fmtD(ds) : RDOW[dow - 1]), [{ k: 'who', l: 'Kto odbiera', t: 'chips', o: w, single: 1, extra: 'ktoś inny, np. Dziadek' }, { k: 'time', l: 'O której', t: 'time' }, { k: 'place', l: 'Skąd', ph: 'np. przedszkole, basen' }], v, o => {
      const x = $('#f_who_x'), who = (x && x.value.trim()) || o.who; if (!who) { toast('Wybierz, kto odbiera'); return false; }
      const base = ds ? (cur && cur.date ? cur : { id: 'pk_' + child + '_' + ds, child, date: ds }) : cur || { child, dow }; put('pickups', Object.assign(base, { who, time: o.time, place: o.place, off: 0 })); setTimeout(refreshAll, 0);
    }, cur ? { del: () => { if (ds && !cur.date) put('pickups', { id: 'pk_' + child + '_' + ds, child, date: ds, off: 1 }); else del('pickups', cur.id); } } : {});
  };
  const pickRow = ({ k, p }, ds) => `<div class="it"><div class="grow" onclick="pickEdit('${k.id}',${rDow(ds)},'${ds}')"><b>${esc(k.name)}</b> ${esc(p.time || '')}<div class="mut">${esc(p.who)}${p.place ? ' · ' + esc(p.place) : ''}${p.ok ? ' · odebrane ' + esc(p.ok) + (p.okBy ? ' (' + esc(p.okBy) + ')' : '') : ''}</div></div><button class="b sm${p.ok ? '' : ' pri'}" onclick="pickOk('${k.id}','${ds}')">${p.ok ? '✓ Cofnij' : 'Mam!'}</button></div>`;
  PAGES.pick = { title: () => 'Odbiory dzieci', r: () => { const td = today(), T = pickDay(td), K = kids().filter(k => !isAdult(k));
    return `<div class="card"><h2>🚗 Dziś</h2><div class="list">${T.map(x => pickRow(x, td)).join('') || '<p class="mut">Dziś nikogo nie trzeba odbierać.</p>'}</div></div>
      ${K.map(k => `<div class="card"><h2>${esc(k.name)} – stały plan</h2><div class="list">${[1, 2, 3, 4, 5].map(d => { const p = live('pickups').find(x => x.child === k.id && !x.date && +x.dow === d); return `<div class="it" onclick="pickEdit('${k.id}',${d})"><b style="width:44px">${RDOW[d - 1]}</b><div class="grow">${p ? esc((p.time || '') + ' ' + p.who) + (p.place ? ' <span class="mut">' + esc(p.place) + '</span>' : '') : '<span class="mut">dotknij, żeby ustawić</span>'}</div></div>`; }).join('')}</div></div>`).join('')}`; } };
  window.odbSet = on => { const f = fam(); f.odb = on ? 1 : 0; put('family', f); render(); toast(on ? 'Odbiory są teraz w folderze Dom' : 'Odbiory ukryte'); };

  if (typeof TILES !== 'undefined') TILES.push({ k: 'house', ic: '🔧', c: '#0891b2', t: 'Dom i auto', on: "openP({t:'house'})" }, { k: 'gifts', ic: '🎁', c: '#8b5cf6', t: 'Prezenty', on: "openP({t:'gifts'})" }, { k: 'pick', ic: '🚗', c: '#2563eb', t: 'Odbiory dzieci', on: "openP({t:'pick'})" });
  if (window.dashSub) { const s0 = window.dashSub; window.dashSub = () => { const o = s0() || {}, H = live('terms').filter(t => t.grp === 'dom' && t.exp && days(t.exp) <= (+t.remind || 14)), g = kids().map(k => nextBday(k.birth)).filter(b => b && b.days <= 30).length, P2 = pickDay(today()).filter(x => !x.p.ok);
    o.house = [H.length ? 'zbliża się: ' + H.length : 'przeglądy i gwarancje', H.length ? 1 : 0]; o.gifts = [g ? 'urodziny w 30 dni: ' + g : 'marzenia i rozmiary', 0]; o.pick = [P2.length ? 'dziś zostało: ' + P2.length : 'kto odbiera', 0]; return o; }; }

  if (!window.FRAME) {
    const d0 = TABS.dash.r; TABS.dash.r = function () {
      let c = ''; const h = d0.apply(this, arguments), td = today(), T = pickDay(td).filter(x => !x.p.ok);
      if (T.length) c += `<div class="card" id="odbC"><h2>🚗 Odbiory dziś</h2><div class="list">${T.map(x => pickRow(x, td)).join('')}</div></div>`;
      const B = kids().map(k => ({ k, b: nextBday(k.birth) })).filter(x => x.b && x.b.days > 0 && x.b.days <= 30 && !(S.giftHide || []).includes(x.k.id + x.b.date.getFullYear())).sort((a, b) => a.b.days - b.b.days)[0];
      if (B) c += `<div class="card" id="prezC"><h2>🎁 ${esc(B.k.name)} – urodziny za ${B.b.days} ${plural(B.b.days, 'dzień', 'dni', 'dni')}</h2><div class="mut">${wish(B.k.id).length ? 'Marzenia: ' + esc(wish(B.k.id).slice(0, 4).map(w => w.name).join(', ')) : 'Lista marzeń jest pusta – zapytajcie, co by się przydało.'}</div><div class="btns"><button class="b" onclick="giftSend('${B.k.id}')">📤 Wyślij dziadkom</button><button class="b" onclick="S.giftHide=(S.giftHide||[]).concat('${B.k.id + B.b.date.getFullYear()}');saveAll();render()">Ukryj</button></div></div>`;
      if (!c) return h; const i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
    };
    const x0 = window.extraAlarms; window.extraAlarms = now => {
      const L = x0 ? x0(now) : [];
      live('terms').filter(t => t.grp === 'dom' && t.exp).forEach(t => [+t.remind || 14, 1].forEach(n => { const at = toDate(t.exp + 'T09:00').getTime() - n * 864e5; if (at > now && at < now + 60 * 864e5) L.push({ id: 'dm' + n + t.id, t: at, ti: '🏠 ' + (t.title || t.type), tx: t.type + ' – termin ' + fmtD(t.exp) }); }));
      kids().forEach(k => { const b = nextBday(k.birth); if (!b) return; const at = b.date.getTime() - 30 * 864e5 + 10 * 36e5; if (at > now && at < now + 60 * 864e5) L.push({ id: 'pz' + k.id, t: at, ti: '🎁 Za 30 dni urodziny: ' + k.name, tx: 'Lista marzeń i rozmiary są gotowe do wysłania' }); });
      return L;
    };
  }

  // ===== Automatyczna kopia: raz w tygodniu plik na Dysku właściciela arkusza =====
  const KEEP = 8, rec = () => byId('frame', 'kopia') || { id: 'kopia', list: [] }, b64 = s => btoa(unescape(encodeURIComponent(s)));
  window.kopNow = async manual => {
    if (!S.url || !S.key || (navigator.onLine === false)) return manual && toast('Brak połączenia z arkuszem');
    if (manual) toast('Robię kopię…');
    await sync(false);
    const data = {}; COLS.forEach(c => data[c] = D[c]);
    const r = await post(S.url, { key: S.key, action: 'upload', id: 'kopia', mime: 'application/json', name: 'Kopia AS Rodzina ' + nowLocal().replace('T', ' ').replace(/:/g, '-') + '.json', data: b64(JSON.stringify({ app: 'AS Rodzina', at: new Date().toISOString(), data })) });
    if (!r || !r.ok) return manual && toast('Nie udało się: ' + ((r && r.err) || 'brak odpowiedzi'));
    const k = rec(), L = [{ fid: r.fid, at: Date.now(), n: COLS.reduce((a, c) => a + live(c).length, 0) }].concat(k.list || []);
    for (const x of L.splice(KEEP)) await post(S.url, { key: S.key, action: 'trash', fid: x.fid });   // starsze kopie do kosza Dysku
    k.list = L; k.at = Date.now(); put('frame', k); schedSync(1000); if (manual) { render(); toast('Kopia gotowa'); } return true;
  };
  const due = () => S.url && S.key && !Object.keys(P).length && live('children').length && Date.now() - (rec().at || 0) > 7 * 864e5;
  const tryAuto = () => { if (due() && S.lastSync && Date.now() - S.lastSync < 10 * 6e4) kopNow(false).catch(() => { }); };
  // losowe opóźnienie, żeby telefon i ramka nie zrobiły kopii w tej samej chwili
  setTimeout(tryAuto, 60000 + Math.random() * 240000); setInterval(tryAuto, 60 * 6e4 + Math.random() * 6e5);
  window.kopBack = async (fid, full) => {
    if (!confirm(full ? 'Cofnąć WSZYSTKO, co jest w kopii, do stanu z tamtego dnia? Późniejsze zmiany tych wpisów przepadną. Najpierw zrobię świeżą kopię.' : 'Przywrócić wpisy, których teraz brakuje (np. usunięte)? Reszta zostanie bez zmian.')) return;
    if (full && !(await kopNow(true))) return toast('Przerwane – nie udało się zrobić świeżej kopii');
    toast('Pobieram kopię…'); const r = await post(S.url, { key: S.key, action: 'file', fid }); if (!r || !r.ok) return toast('Nie udało się pobrać kopii');
    let j; try { j = JSON.parse(decodeURIComponent(escape(atob(r.data)))); } catch (e) { return toast('Plik kopii jest uszkodzony'); }
    let n = 0; COLS.forEach(c => { if (c === 'frame') return; (j.data && j.data[c] || []).forEach(o => { const l = byId(c, o.id); if (!full && (o.del || (l && !l.del))) return; if (l && full && JSON.stringify(l) === JSON.stringify(o)) return; const x = Object.assign({}, o); if (!x.del) x.del = 0; put(c, x); n++; }); });
    closeSheet(); render(); toast('Przywrócono wpisów: ' + n, 5000);
  };
  window.kopDlg = () => { const L = rec().list || []; sheet(`<h2>Przywracanie z kopii</h2><p class="mut">„Brakujące” dodaje tylko to, co zniknęło. „Wszystko” cofa zmiany do tamtego dnia.</p><div class="list">${L.map(x => `<div class="it"><div class="grow"><b>${new Date(x.at).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b><div class="mut">wpisów: ${x.n}</div></div><button class="b sm" onclick="kopBack('${x.fid}',0)">Brakujące</button><button class="b sm danger" style="margin-left:6px" onclick="kopBack('${x.fid}',1)">Wszystko</button></div>`).join('') || '<p class="mut">Nie ma jeszcze kopii.</p>'}</div><div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button></div>`); };
  if (!window.FRAME && typeof vMore === 'function') { const v0 = vMore; vMore = function () { const k = rec(); return `<div class="card"><h2>🧩 Dodatkowe działy</h2><label class="row" style="color:var(--tx)"><input type="checkbox" ${odbOn() ? 'checked' : ''} onchange="odbSet(this.checked)"> <span>Odbiory dzieci – kto, skąd i o której (dla całej rodziny)</span></label></div>` + (S.url ? `<div class="card"><h2>💾 Automatyczna kopia</h2><p class="mut">Raz w tygodniu cały arkusz trafia jako plik na Dysk właściciela, do folderu „AS Rodzina – pliki”. Trzymam ${KEEP} ostatnich.<br>${k.at ? 'Ostatnia: <b>' + new Date(k.at).toLocaleString('pl-PL') + '</b>' : 'Jeszcze nie było kopii.'}</p><div class="btns"><button class="b pri" onclick="kopNow(true)">Zrób kopię teraz</button><button class="b" onclick="kopDlg()">Przywróć…</button></div></div>` : '') + v0(); }; }
  if (typeof TUTS !== 'undefined') Object.assign(TUTS, { p_house: [['button[onclick="houseEdit()"]', 'Dodaj przegląd, opłatę albo gwarancję. Przypomnę przed terminem, a „Zrobione” samo ustawi następny.']], p_gifts: [['.card', 'Marzenia i rozmiary każdej osoby. „Wyślij” przygotuje wiadomość np. dla dziadków.']], p_pick: [['.card', 'Dzisiejsze odbiory. „Mam!” oznacza, że dziecko jest już odebrane, i widzi to cała rodzina.']], p_spiz: [['button[onclick="spizScan()"]', 'Zrób zdjęcie kodu kreskowego, a znajdę nazwę produktu. Datę ważności dopowiedz albo sfotografuj.']] });
})();
