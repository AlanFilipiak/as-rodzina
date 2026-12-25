// ---------- Tablica ogłoszeń: zlecenia za stałą kwotę albo licytacja, dzieci zgłaszają się buźką, rodzic akceptuje i płaci ----------
// jobs: ogłoszenie {name, note, mode: 'fix'|'bid', pay, until, st: open|taken|check|ok, who, by}; oferta {id: bd_<ogł>_<dziecko>, job, who, amt}
(() => {
  const KIDS = () => kids().filter(k => !isAdult(k)), J = () => live('jobs').filter(x => !x.job), job = id => byId('jobs', id);
  const bids = id => live('jobs').filter(x => x.job === id).sort((a, b) => a.amt - b.amt || (a.at || 0) - (b.at || 0));
  const bal = kid => Math.round(live('pocket').filter(p => p.kid === kid).reduce((a, p) => a + (+p.amt || 0), 0) * 100) / 100;
  const meKid = () => !window.FRAME && kids().find(k => !isAdult(k) && (k.name || '').toLowerCase() === String(S.me || '').trim().toLowerCase());
  // decyzje rodzica: w telefonie od razu, na ramce po PIN-ie rodzica
  const parent = fn => {
    if (window.FRAME) { if (S.rLock && S.rLock.pin) return pinAsk('PIN rodzica', [S.rLock.pin], fn); return toast('To potwierdza rodzic w telefonie (albo ustawcie PIN rodzica w „Ramka w domu”)', 5000); }
    if (meKid()) return toast('To może zrobić tylko mama albo tata'); fn();
  };
  const redraw = () => refreshAll();
  const party = (who, txt) => { cheer(who, 0); const b = document.querySelector('.cheer:last-of-type b'); if (b) b.textContent = txt; };

  // ---- rodzic: ogłoszenie ----
  window.jobEdit = id => parent(() => {
    const j = id ? job(id) : { mode: 'fix', st: 'open', by: S.me || '' };
    form(id ? 'Ogłoszenie' : 'Nowe ogłoszenie', [{ k: 'name', l: 'Co jest do zrobienia', req: 1, ph: 'np. Umyj auto' }, { k: 'mode', l: 'Jak płacimy', t: 'sel', o: [['fix', 'Stała kwota – kto pierwszy'], ['bid', 'Licytacja – dzieci podają cenę']] },
      { k: 'pay', l: 'Ile zł (przy licytacji: najwyżej tyle, może być puste)', t: 'number' }, { k: 'until', l: 'Do kiedy (można puste)', t: 'date' }, { k: 'note', l: 'Szczegóły', ph: 'np. w środku też, odkurzacz jest w garażu' }],
      j, v => { if (v.mode === 'fix' && !(+v.pay > 0)) { toast('Podaj kwotę'); return false; } put('jobs', Object.assign(j, v)); setTimeout(redraw, 0); },
      { top: !window.FRAME ? '<button class="b" style="width:100%" onclick="jobSay()">🎤 Powiedz, np. „umyj auto za 20 złotych”</button>' : '', del: id ? () => { bids(id).forEach(b => { b.del = 1; put('jobs', b); }); del('jobs', id); setTimeout(redraw, 0); } : null });
  });
  window.jobParse = t => { const m = String(t).match(/(\d+(?:[.,]\d+)?)\s*(?:zł|złot)\S*/i), n = String(t).replace(m ? m[0] : '', ' ').replace(/\s+za\s*$|\s+za(?=\s*[,.]|\s{2,})/i, ' ').replace(/\s+/g, ' ').replace(/[\s,.]+$/, '').trim(); return { name: n.charAt(0).toUpperCase() + n.slice(1), pay: m ? +m[1].replace(',', '.') : '' }; };
  window.jobSay = () => listen('Co i za ile?', t => { const r = jobParse(t); if ($('#f_name')) $('#f_name').value = r.name; if (r.pay !== '' && $('#f_pay')) $('#f_pay').value = r.pay; if (/licytac|przetarg/i.test(t) && $('#f_mode')) { $('#f_mode').value = 'bid'; $('#f_name').value = r.name.replace(/[,\s]*(licytacja|przetarg)[,\s]*/i, ' ').trim(); } });

  // ---- dziecko: biorę / licytuję ----
  window.jobTap = (id, kid) => { const j = job(id); if (!j || j.st !== 'open') return redraw(); const mk = meKid(); if (mk && mk.id !== kid) return toast('Kliknij swoją buźkę');
    if (j.mode === 'bid') return bidDlg(j, kid);
    const k = byId('children', kid); sheet(`<div class="ogbig">${avatar(k, 110)}<h2>${esc(k.name)}, bierzesz to?</h2><p>${esc(j.name)}</p><div class="ogpay">${zl(+j.pay)}</div></div><div class="btns"><button class="b" onclick="closeSheet()">Jednak nie</button><span style="flex:1"></span><button class="b pri" id="jbOk">Biorę!</button></div>`);
    $('#jbOk').onclick = () => { const x = job(id); closeSheet(); if (x.st !== 'open') { toast('Ktoś był szybszy'); return redraw(); } x.st = 'taken'; x.who = kid; x.takenAt = Date.now(); put('jobs', x); party(kid, 'Umowa stoi!'); redraw(); };
  };
  const bidDlg = (j, kid) => {
    const k = byId('children', kid), old = byId('jobs', 'bd_' + j.id + '_' + kid), has = old && !old.del, mx = +j.pay > 0 ? +j.pay : 0; let a = has ? old.amt : Math.min(5, mx || 5);
    sheet(`<div class="ogbig">${avatar(k, 90)}<h2>${esc(k.name)}, za ile to zrobisz?</h2><p>${esc(j.name)}${mx ? ' · najwyżej ' + zl(mx) : ''}</p><div class="ogpay" id="jbA"></div></div>
      <div class="ogbk">${[-5, -1, 1, 5].map(n => `<button class="b" data-n="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)} zł</button>`).join('')}</div>
      <div class="btns" style="margin-top:14px">${has ? '<button class="b danger" id="jbX">Wycofaj</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="jbOk">Licytuję!</button></div>`);
    const D2 = () => { $('#jbA').textContent = zl(a); }; D2();
    $$('.ogbk button').forEach(b => b.onclick = () => { a = Math.max(1, a + +b.dataset.n); if (mx) a = Math.min(mx, a); D2(); });
    $('#jbOk').onclick = () => { closeSheet(); if ((job(j.id) || {}).st !== 'open') { toast('Licytacja już się skończyła'); return redraw(); } put('jobs', { id: 'bd_' + j.id + '_' + kid, job: j.id, who: kid, amt: a, at: Date.now(), del: 0 }); toast(k.name + ': oferta ' + zl(a)); redraw(); };
    if (has) $('#jbX').onclick = () => { closeSheet(); old.del = 1; put('jobs', old); redraw(); };
  };
  window.jobAccept = bid => parent(() => { const b = byId('jobs', bid), j = b && job(b.job); if (!j || j.st !== 'open') return; j.st = 'taken'; j.who = b.who; j.win = b.amt; j.takenAt = Date.now(); put('jobs', j); toast(kidName(b.who) + ' robi to za ' + zl(b.amt)); redraw(); });
  window.jobDone = id => { const j = job(id), mk = meKid(); if (mk && mk.id !== j.who) return toast('To zadanie ma ' + kidName(j.who)); j.st = 'check'; j.doneAt = Date.now(); put('jobs', j); toast('Super! Teraz sprawdzi rodzic'); redraw(); };
  window.jobDrop = id => { if (!confirm('Oddać zadanie? Będzie mógł je wziąć ktoś inny.')) return; const j = job(id); j.st = 'open'; j.who = ''; j.win = ''; put('jobs', j); redraw(); };
  const price = j => j.mode === 'bid' ? +j.win || 0 : +j.pay || 0;
  window.jobPay = id => parent(() => { const j = job(id); if (!j || !['taken', 'check'].includes(j.st)) return;
    sheet(`<div class="ogbig">${avatar(byId('children', j.who), 90)}<h2>${esc(kidName(j.who))} – zrobione?</h2><p>${esc(j.name)}</p><div class="ogpay">${zl(price(j))}</div></div><button class="b pri" style="width:100%" id="jp1">Dopisz do portfela</button><button class="b" style="width:100%;margin-top:8px" id="jp2">Zapłaciłem od razu gotówką</button><div class="btns" style="margin-top:8px"><button class="b" id="jp3">Do poprawy</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button></div>`);
    const pay = cash => { closeSheet(); const x = job(id); if (x.st === 'ok') return redraw(); x.st = 'ok'; x.okAt = Date.now(); x.okBy = S.me || ''; put('jobs', x);
      put('pocket', { id: 'jb_' + id, kid: x.who, amt: price(x), what: 'Tablica: ' + x.name, date: today() }); if (cash) put('pocket', { id: 'jc_' + id, kid: x.who, amt: -price(x), what: 'Wypłacone: ' + x.name, date: today() });
      party(x.who, '+' + zl(price(x))); redraw(); };
    $('#jp1').onclick = () => pay(false); $('#jp2').onclick = () => pay(true); $('#jp3').onclick = () => { closeSheet(); const x = job(id); x.st = 'taken'; x.fix = 1; put('jobs', x); redraw(); };
  });
  window.jobCash = kid => parent(() => { const b = bal(kid); form('Wypłata – ' + kidName(kid), [{ k: 'amt', l: 'Ile zł wypłacasz', t: 'number', req: 1 }], { amt: b }, v => { if (!(+v.amt > 0)) return false; put('pocket', { kid, amt: -Math.abs(+v.amt), what: 'Wypłata', date: today() }); setTimeout(redraw, 0); }); });

  // ---- widok (ten sam w telefonie i na ramce) ----
  const face = (k, on, s) => `<button class="ogf" onclick="${on}" aria-label="${esc(k.name)}">${avatar(k, s)}<span>${esc(k.name)}</span></button>`;
  const fr = () => !!window.FRAME, sz = () => fr() ? 72 : 52;
  const cardOf = j => {
    const B = bids(j.id), k = j.who && byId('children', j.who), late = j.until && j.until < today(), tag = j.mode === 'bid' ? 'Licytacja' : 'Stała kwota';
    const top = `<div class="ogt"><div class="ogn"><small class="${j.mode}">${tag}${j.until ? ' · ' + (late ? 'po terminie' : 'do ' + esc(fmtD(j.until))) : ''}</small><b>${esc(j.name)}</b>${j.note ? `<span class="mut">${esc(j.note)}</span>` : ''}</div><div class="ogp">${j.st === 'open' && j.mode === 'bid' ? (B[0] ? '<small>najniżej</small>' + zl(B[0].amt) : j.pay ? '<small>do</small>' + zl(+j.pay) : '<small>podaj</small>cenę') : zl(price(j))}</div></div>`;
    let h = '';
    if (j.st === 'open') h = (B.length ? `<div class="ogb">${B.map(b => `<div>${avatar(byId('children', b.who), 34)}<b>${esc(kidName(b.who))}</b><strong>${zl(b.amt)}</strong><button class="b sm pri" onclick="jobAccept('${b.id}')">Akceptuj</button></div>`).join('')}</div>` : '') + `<div class="ogq">${j.mode === 'bid' ? 'Kliknij swoją buźkę i podaj cenę' : 'Kto to bierze? Kliknij swoją buźkę'}</div><div class="ogfs">${KIDS().map(x => face(x, `jobTap('${j.id}','${x.id}')`, sz())).join('')}</div>`;
    else h = `<div class="ogw">${avatar(k, sz())}<div><b>${esc(kidName(j.who))}</b><span class="mut">${j.st === 'check' ? 'zrobione – czeka na sprawdzenie' : j.fix ? 'do poprawy' : 'robi to'}</span></div></div><div class="btns">${j.st === 'taken' ? `<button class="b pri" onclick="jobDone('${j.id}')">Zrobione!</button><button class="b" onclick="jobDrop('${j.id}')">Oddaję</button>` : ''}<button class="b${j.st === 'check' ? ' pri' : ''}" onclick="jobPay('${j.id}')">${j.st === 'check' ? 'Sprawdź i zapłać' : 'Zapłać (rodzic)'}</button></div>`;
    return `<div class="card ogc ${j.st} ${j.mode}">${top}${h}<button class="oge" aria-label="Zmień" onclick="jobEdit('${j.id}')">✎</button></div>`;
  };
  const R = { check: 0, open: 1, taken: 2 };
  const board = () => {
    const L = J().filter(j => j.st !== 'ok').sort((a, b) => R[a.st] - R[b.st] || (a.until || '9').localeCompare(b.until || '9') || (b.u || 0) - (a.u || 0)), ok = J().filter(j => j.st === 'ok').sort((a, b) => (b.okAt || 0) - (a.okAt || 0));
    return `<div class="ogg">${L.map(cardOf).join('') || '<div class="card"><p class="mut">Na tablicy nic nie wisi. Rodzic dodaje ogłoszenie, a dzieci zgłaszają się buźką.</p></div>'}</div>
      <div class="card"><h2>💰 Portfele</h2>${KIDS().map(k => `<div class="ogl">${avatar(k, 38)}<b>${esc(k.name)}</b><strong>${zl(bal(k.id))}</strong>${bal(k.id) > 0 ? `<button class="b sm" onclick="jobCash('${k.id}')">Wypłać</button>` : ''}</div>`).join('')}</div>
      ${ok.length ? `<details class="card"><summary>Zrobione i zapłacone (${ok.length})</summary>${ok.slice(0, 15).map(j => `<div class="ogl">${avatar(byId('children', j.who), 30)}<span style="flex:1">${esc(j.name)}</span><strong>${zl(price(j))}</strong></div>`).join('')}</details>` : ''}`;
  };
  window.jobSum = () => { const O = J().filter(j => j.st === 'open'), c = J().filter(j => j.st === 'check').length, b = O.filter(j => bids(j.id).length).length; return { open: O.length, check: c, bid: b, zl: O.filter(j => j.mode === 'fix').reduce((a, j) => a + (+j.pay || 0), 0) }; };
  PAGES.tabl = { title: () => 'Tablica ogłoszeń', r: () => `${meKid() ? '' : '<button class="b pri" style="width:100%;margin-bottom:12px" onclick="jobEdit()">＋ Nowe ogłoszenie</button>'}${board()}` };

  if (window.FRAME) {
    const r0 = window.frRender; window.frRender = function () { const x = r0.apply(this, arguments); if (frView !== 'tabl') return x; const v = $('#fr .vw.jv'), y = v ? v.scrollTop : S._jy || 0;
      $('#fr').innerHTML = `<div class="vbar"><button class="hb" onclick="frGo('home')">⌂</button><h1 style="flex:1">Tablica ogłoszeń</h1><button class="hb pri" onclick="jobEdit()">＋ Ogłoszenie</button></div><div class="vw ogv">${board()}</div>`; $('#fr .ogv').scrollTop = y; return x; };
  } else {
    if (typeof TILES !== 'undefined') TILES.push({ k: 'tabl', ic: '📌', c: '#f59e0b', t: 'Tablica ogłoszeń', on: "openP({t:'tabl'})" });
    if (window.dashSub) { const s0 = window.dashSub; window.dashSub = () => { const o = s0() || {}, s = jobSum(); o.tabl = [s.check ? 'do sprawdzenia: ' + s.check : s.bid ? 'oferty: ' + s.bid : s.open ? 'wolne: ' + s.open : 'zlecenia za kasę', s.check || s.bid ? 1 : 0]; return o; }; }
    const d0 = TABS.dash.r; TABS.dash.r = function () {
      const h = d0.apply(this, arguments), s = jobSum(); if (meKid() || !(s.check || s.bid)) return h;
      const c = `<div class="card warm" id="tabC" onclick="openP({t:'tabl'})"><h2>📌 Tablica ogłoszeń</h2><div>${[s.check ? 'Do sprawdzenia i zapłaty: <b>' + s.check + '</b>' : '', s.bid ? 'Oferty do zaakceptowania: <b>' + s.bid + '</b>' : ''].filter(Boolean).join('<br>')}</div></div>`;
      const i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
    };
    // powiadomienie, gdy aplikacja działa: nowa oferta, wzięte zadanie, zrobione
    let seen = null; const sig = () => { const o = {}; J().forEach(j => { if (j.st === 'taken' && j.mode === 'fix') o['t' + j.id + j.who] = kidName(j.who) + ' bierze: ' + j.name; if (j.st === 'check') o['c' + j.id + j.doneAt] = kidName(j.who) + ' skończył(a): ' + j.name; bids(j.id).forEach(b => { if (j.st === 'open') o['b' + b.id + b.amt] = kidName(b.who) + ' chce ' + zl(b.amt) + ' za: ' + j.name; }); }); return o; };
    setInterval(() => { if (meKid()) return; const n = sig(); if (seen) Object.keys(n).filter(k => !seen[k]).slice(0, 3).forEach(k => { if (N && N.notifyNow) try { N.notifyNow('📌 Tablica ogłoszeń', n[k]); } catch (e) { } else toast(n[k], 5000); }); seen = n; }, 10000);
  }
  if (typeof TUTS !== 'undefined') TUTS.p_tabl = [['button[onclick="jobEdit()"]', 'Dodaj zadanie za stałą kwotę albo licytację, w której dzieci podają swoją cenę.'], ['.ogg', 'Dziecko klika swoją buźkę, żeby wziąć zadanie lub złożyć ofertę. Rodzic akceptuje i płaci.'], ['.ogg + .card', 'Portfele pokazują, ile kto zarobił i ile jest jeszcze do wypłaty.']];
  document.head.insertAdjacentHTML('beforeend', `<style>.ogg{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));grid-gap:12px;margin-bottom:12px}.ogg>.card{margin:0}.ogc{position:relative;border-top:3px solid #f5b064!important}.ogc.bid{border-top-color:#b3a4ff!important}.ogc.taken{border-top-color:#7db8ff!important}.ogc.check{border-top-color:#6fdcb4!important}
.ogt{display:flex;align-items:flex-start;padding-right:26px}.ogn{flex:1;min-width:0}.ogn small{display:block;font-size:12px;font-weight:700;color:#f5b064}.ogn small.bid{color:#b3a4ff}.ogn b{display:block;font-size:19px;line-height:1.2;margin:3px 0}.ogn .mut{display:block;font-size:13.500px}.ogp{text-align:right;font-size:24px;font-weight:800;white-space:nowrap;margin-left:10px;font-variant-numeric:tabular-nums;color:#7be6bf}.ogp small{display:block;font-size:11px;font-weight:400;opacity:.7;color:var(--tx)}:root[data-theme=light] .ogc .ogp{color:#17805c}
.oge{position:absolute;right:8px;top:8px;border:0;background:none;color:var(--mut);font-size:18px;padding:6px}.ogq{margin:12px 0 6px;font-size:13px;color:var(--mut)}.ogfs{display:flex;flex-wrap:wrap}.ogf{border:0;background:none;color:var(--tx);font:inherit;font-size:13px;padding:4px 8px 4px 0;text-align:center}.ogf .av{margin:0 auto 4px}.ogf span{display:block}
.ogb>div,.ogl{display:flex;align-items:center;padding:7px 0;border-top:1px solid var(--ln)}.ogb{margin-top:10px}.ogb b,.ogl b{flex:1;margin-left:10px}.ogl span{margin-left:10px}.ogb strong,.ogl strong{margin:0 10px;font-variant-numeric:tabular-nums}.ogw{display:flex;align-items:center;margin:12px 0 4px}.ogw>div:last-child{margin-left:12px}.ogw span.mut{display:block}
.ogbig{text-align:center;margin-bottom:14px}.ogbig .av{margin:0 auto}.ogbig h2{justify-content:center;margin:10px 0 2px}.ogpay{font-size:44px;font-weight:800;color:#6fdcb4;font-variant-numeric:tabular-nums}.ogbk{display:grid;grid-template-columns:repeat(4,1fr);grid-gap:8px}.ogbk .b{padding:16px 4px;font-size:17px}
#fr .ogg{grid-template-columns:repeat(auto-fill,minmax(400px,1fr))}#fr .ogn b{font-size:26px}#fr .ogp{font-size:34px}#fr .ogq,#fr .ogn .mut{font-size:17px}#fr .ogn small{font-size:15px}#fr .ogf{font-size:17px}#fr .ogl,#fr .ogb>div,#fr .ogw{font-size:20px}html.ramka #fr .ogv .card{background:linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.02) 60%),rgba(62,76,108,.40);border:1px solid rgba(255,255,255,.15);color:#f4f6fb;border-radius:26px;padding:18px}#fr .ogv .b{font-size:19px;padding:12px 18px;color:#f4f6fb;background:rgba(255,255,255,.12)}#fr .ogv .b.pri{background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a}</style>`);
})();
