// AS Rodzina – porządek: grupy w „Więcej”, cofanie usunięć, margines pod paskiem
if (!window.FRAME) {
  // 1) Więcej w 4 grupach
  const MG = [
    ['rodz', '👨‍👩‍👧 Rodzina i codzienność', /Obowiązki|Urodziny|Sklepy|Moje produkty|^Ja$/],
    ['conn', '🔗 Połączenia i synchronizacja', /Arkusz rodziny|Synchronizacja|Kalendarz Google|Przewodnik|Połącz ramkę|Skrypt|GS|wersja skryptu/i],
    ['look', '🎨 Wygląd i pomoc', /Wygląd|Samouczek|Co nowego|Raport błędów|Ułatwienia/],
    ['upd', '🛠 Aktualizacje i kopia', /Aktualizacje|Kopia zapasowa/]];
  const vmG = vMore;
  vMore = function () {
    const EL = errLog(), ver = (typeof WEB_VER !== 'undefined' ? WEB_VER : '');
    const extra = `<div class="card"><h2>🐞 Raport błędów</h2><p class="mut">${EL.length ? 'Zapisane błędy: ' + EL.length + ' (ostatni: ' + esc(EL[EL.length - 1].t) + '). Skopiuj i wklej Claude w czacie.' : 'Brak zapisanych błędów 👍'}</p>${EL.length ? `<div class="btns"><button class="b pri" onclick="errCopy()">📋 Kopiuj raport</button><button class="b" onclick="errClear();render();toast('Wyczyszczono')">Wyczyść</button></div>` : ''}</div>
      <div class="card"><h2>🔠 Ułatwienia</h2><label class="row" style="color:var(--tx)"><input type="checkbox" ${S.bigText ? 'checked' : ''} onchange="S.bigText=this.checked?1:0;saveAll();bigApply()"> Duża czcionka (+12%)</label>
      <label class="row" style="color:var(--tx);margin-top:8px"><input type="checkbox" ${S.rewards ? 'checked' : ''} onchange="S.rewards=this.checked?1:0;saveAll();render()"> Kieszonkowe i nagrody dla dzieci</label></div>`;
    const t = document.createElement('div'); t.innerHTML = vmG.apply(this, arguments) + extra;
    const out = { rodz: [], conn: [], look: [], upd: [], other: [] };
    [...t.children].forEach(c => {
      const h = ((c.querySelector('h2') || {}).textContent || '').trim(), all = c.textContent;
      if (!S.url && /Sprawdź/.test(all) && !h) return;                     // status GS tylko gdy połączone
      const g = MG.find(m => m[2].test(h)) || MG.find(m => m[2].test(all.slice(0, 80)));
      out[g ? g[0] : 'other'].push(c.outerHTML);
    });
    const open = k => k === 'rodz' || (k === 'conn' && !S.url) ? ' open' : '';
    return MG.map(m => out[m[0]].length ? `<details class="mgrp"${open(m[0])}><summary>${m[1]}<span class="mut">▾</span></summary>${out[m[0]].join('')}</details>` : '').join('') + out.other.join('');
  };
  document.head.insertAdjacentHTML('beforeend', `<style>.mgrp{margin:0 0 12px}.mgrp>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-radius:16px;background:var(--card);font-weight:700;font-size:16px;margin-bottom:8px}.mgrp>summary::-webkit-details-marker{display:none}.mgrp[open]>summary span{transform:rotate(180deg)}
  .hero.alert{background:var(--card);color:var(--tx);box-shadow:none;border:1px solid rgba(217,72,95,.35);border-left:5px solid #e5484d;padding:10px 14px 12px;border-radius:18px}
  .hero.alert small{display:none}.hero.alert h3{color:#e5484d;font-size:16px;margin:0 0 2px;letter-spacing:0}
  .hero.alert .sick{background:transparent;padding:6px 0;margin-top:4px;gap:10px;border-radius:0;border-top:1px solid var(--chip)}.hero.alert .sick:first-of-type{border-top:0}
  .hero.alert .sick img,.hero.alert .sick .av{width:32px!important;height:32px!important}.hero.alert .sick b{font-size:15px}.hero.alert .sick div div{font-size:12.5px!important;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hero.alert .sick>div:not(.t):not(.av){min-width:0;flex:1}.hero.alert .sick .av{flex:none;font-size:14px!important}
  .hero.alert .sick .t{font-size:20px!important;font-weight:800;color:#e5484d;flex:none}
  .b.sm{min-height:36px;min-width:36px}html.bigtxt #main,html.bigtxt #sheet{zoom:1.12}
  #main{padding-bottom:calc(170px + env(safe-area-inset-bottom))!important}
  #undoBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom));z-index:99;background:#1f2937;color:#fff;border-radius:14px;padding:10px 12px 10px 16px;display:none;align-items:center;gap:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:92vw;font-size:14px}#undoBar button{background:#facc15;color:#111;border:0;border-radius:10px;padding:8px 12px;font-weight:700}</style>`);

  window.errCopy = () => { const ver = typeof WEB_VER !== 'undefined' ? WEB_VER : '?', txt = 'AS Rodzina ' + ver + ' · ' + navigator.userAgent.replace(/^Mozilla\/5.0 /, '').slice(0, 90) + '\n' + errLog().map(e => e.t + ' ' + e.w + ' – ' + e.m).join('\n');
    if (N && N.share) N.share('AS Rodzina – raport błędów', txt); else if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast('Skopiowano – wklej w czacie'); } };
  window.bigApply = () => document.documentElement.classList.toggle('bigtxt', !!S.bigText); bigApply();
  // 2) ↶ Cofnij po każdym usunięciu
  const NAMES = { children: 'osobę', stock: 'pozycję apteczki', doses: 'podanie leku', symptoms: 'wpis zdrowia', shop: 'zakup', acts: 'zajęcia', terms: 'termin', trips: 'wyjazd', notes: 'notatkę' };
  let undoQ = [], undoT = 0;
  const del0 = del;
  del = function (c, id) {
    const o = byId(c, id); del0(c, id); if (!o) return;
    undoQ.push([c, id]); clearTimeout(undoT);
    let b = document.getElementById('undoBar');
    if (!b) { document.body.insertAdjacentHTML('beforeend', '<div id="undoBar"><span></span><button>↶ Cofnij</button></div>'); b = document.getElementById('undoBar');
      b.querySelector('button').onclick = () => { undoQ.forEach(([c2, id2]) => { const x = byId(c2, id2); if (x) { x.del = 0; put(c2, x); } }); undoQ = []; b.style.display = 'none'; render(); toast('Przywrócono'); }; }
    b.querySelector('span').textContent = undoQ.length > 1 ? `Usunięto ${undoQ.length} pozycje` : 'Usunięto ' + (NAMES[c] || 'wpis') + ((o.name || o.med || o.title) ? ': ' + String(o.name || o.med || o.title).slice(0, 24) : '');
    b.style.display = 'flex';
    undoT = setTimeout(() => { b.style.display = 'none'; undoQ = []; }, 7000);
  };
}

// 3) Pulpit: foldery, kartka, „Powiedz”, zwinięta karta chorych
if (!window.FRAME && typeof TILES !== 'undefined') {
  const FOLD = {
    f_zdr: { ic: '🩺', c: '#e5484d', t: 'Zdrowie', it: ['dok', 'health', 'stock', 'vacc'] },
    f_edu: { ic: '🎒', c: '#7c3aed', t: 'Dzieci', it: ['school', 'acts', 'chores', 'pick', 'bus', 'wardrobe', 'gifts', 'contacts'] },
    f_dom: { ic: '🏠', c: '#d97706', t: 'Dom', it: ['menu', 'recipes', 'spiz', 'ulot', 'smieci', 'bony', 'house', 'terms', 'exp'] },
    f_ram: { ic: '🖼️', c: '#4f7cff', t: 'Ramka', it: ['wiad', 'note', 'odl', 'tabl', 'ramka'] }
  };
  TILES.push({ k: 'chores', ic: '⭐', c: '#eab308', t: 'Obowiązki i nagrody', on: "openP({t:'chores'})" },
    { k: 'note', ic: '📝', c: '#f59e0b', t: 'Kartka na ramkę', on: 'noteDlg()' });
  Object.keys(FOLD).forEach(k => TILES.push({ k, ic: FOLD[k].ic, c: FOLD[k].c, t: FOLD[k].t, on: `foldOpen('${k}')` }));
  window.FOLDS = FOLD;
  const INF = Object.values(FOLD).flatMap(f => f.it);
  const ord0 = ['f_zdr', 'f_edu', 'f_dom', 'f_ram'];
  tilesAll = function () { const o = (S.tiles && S.tiles.order) || ord0; return TILES.slice().sort((a, b) => { const r = x => { const i = o.indexOf(x); return i >= 0 ? i : ord0.includes(x) ? 90 + ord0.indexOf(x) : 99; }; return r(a.k) - r(b.k); }); };
  tilesOn = function () { const hd = (S.tiles && S.tiles.hide) || []; return tilesAll().filter(t => !INF.includes(t.k) && !['shop', 'pack'].includes(t.k) && !hd.includes(t.k)); };
  const sub0 = window.dashSub;
  window.dashSub = function () {
    const o = sub0 ? sub0() : {};
    Object.keys(FOLD).forEach(k => { const its = foldItems(k), al = its.find(t => o[t.k] && o[t.k][1]);
      o[k] = al ? [al.t + ': ' + o[al.k][0], 1] : [its.slice(0, 3).map(t => t.t.split(' ')[0]).join(' · '), 0]; });
    o.note = ['napisz lub podyktuj', 0]; o.chores = o.chores || ['punkty dzieci', 0];
    TILES.forEach(t => { if (!o[t.k]) o[t.k] = ['', 0]; });
    return o;
  };
  window.foldItems = (k, all) => { const o = (S.fold && S.fold[k]) || FOLD[k].it; return FOLD[k].it.slice().sort((a, b) => (o.indexOf(a) < 0 ? 99 : o.indexOf(a)) - (o.indexOf(b) < 0 ? 99 : o.indexOf(b))).filter(x => (x !== 'pick' || (window.odbOn && odbOn())) && (all || !(S.foldHide || []).includes(x))).map(x => TILES.find(t => t.k === x)).filter(Boolean); };
  // okno „Kafelki”: foldery i pojedyncze kafle, a zawartość folderu wcięta pod nim (bez dubli)
  tilesDlg = function () {
    const hd = (S.tiles && S.tiles.hide) || [], fh = S.foldHide || [], main = tilesAll().filter(t => !INF.includes(t.k) && !['shop', 'pack'].includes(t.k));
    const lab = (t, on, cls) => `<label class="row grow" style="margin:0;color:var(--tx);font-size:15px"><input type="checkbox" class="${cls}" data-t="${t.k}"${on ? ' checked' : ''}> <span class="tic">${t.ic} ${esc(t.t)}</span></label>`;
    sheet(`<h2>⚙ Kafelki na pulpicie</h2><p class="mut">Zaznacz, co ma być widać. Pod folderem jest jego zawartość. Strzałkami zmienisz kolejność. Zakupy i Wyjazdy są w dolnym pasku.</p><div id="tlL">${main.map(t => `<div class="tlg" data-k="${t.k}"><div class="it">${lab(t, !hd.includes(t.k), 'tlm')}<button class="b" data-m="-1" aria-label="W górę">↑</button><button class="b" data-m="1" aria-label="W dół">↓</button></div>${FOLD[t.k] ? `<div class="tlf">${foldItems(t.k, true).map(x => `<div class="it">${lab(x, !fh.includes(x.k), 'tls')}</div>`).join('')}</div>` : ''}</div>`).join('')}</div>
      <div class="btns" style="margin-top:14px"><button class="b" id="tlR">Domyślne</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="tlOk">Zapisz</button></div>`);
    $('#tlL').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const r = b.closest('.tlg'), m = +b.dataset.m; if (m < 0 && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling); if (m > 0 && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r); };
    $('#tlR').onclick = () => { S.tiles = null; S.foldHide = []; saveAll(); closeSheet(); render(); };
    $('#tlOk').onclick = () => { const off = c => $$('#tlL .' + c).filter(i => !i.checked).map(i => i.dataset.t); if (!$$('#tlL .tlm').some(i => i.checked)) return toast('Zostaw choć jeden kafelek'); S.foldHide = off('tls'); tilesSave($$('#tlL .tlg').map(r => r.dataset.k), off('tlm')); closeSheet(); render(); };
  };
  { const on0 = tilesOn; tilesOn = function () { return on0().filter(t => !FOLD[t.k] || foldItems(t.k).length); }; }
  window.foldOpen = k => {
    const sub = window.dashSub();
    sheet(`<h2>${FOLD[k].ic} ${FOLD[k].t}</h2><div class="secs" id="fsecs">${foldItems(k).map(t => `<button class="sec-t" data-k="${t.k}" style="--c:${t.c}" onclick="if(!window.__fdrag){closeSheet();${t.on.replace(/"/g, '&quot;')}}"><span class="si">${t.ic}</span><b>${t.t}</b><span class="${sub[t.k] && sub[t.k][1] ? 'al' : ''}">${(sub[t.k] || [''])[0]}</span></button>`).join('')}</div><p class="mut" style="text-align:center;font-size:12px">Przytrzymaj kafelek i przeciągnij, żeby zmienić kolejność</p>`);
    let st = null, tm = 0;
    const box = $('#fsecs');
    box.addEventListener('pointerdown', e => { const el = e.target.closest('.sec-t'); if (!el) return; st = { el, x: e.clientX, y: e.clientY, on: false }; tm = setTimeout(() => { if (!st) return; st.on = true; window.__fdrag = 1; el.classList.add('drag'); if (navigator.vibrate) navigator.vibrate(25); }, 380); });
    box.addEventListener('pointermove', e => { if (!st) return; if (!st.on) { if (Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) > 10) { clearTimeout(tm); st = null; } return; }
      e.preventDefault(); const t = document.elementFromPoint(e.clientX, e.clientY), o = t && t.closest('#fsecs .sec-t');
      if (o && o !== st.el) { const ts = $$('#fsecs .sec-t'); box.insertBefore(st.el, ts.indexOf(o) > ts.indexOf(st.el) ? o.nextSibling : o); } });
    const end = () => { clearTimeout(tm); if (st && st.on) { st.el.classList.remove('drag'); S.fold = S.fold || {}; S.fold[k] = $$('#fsecs .sec-t').map(x => x.dataset.k); saveAll(); setTimeout(() => window.__fdrag = 0, 300); } st = null; };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.style.touchAction = 'none';
  };
  window.noteDlg = (pre) => {
    const C = ['#fde68a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa'];
    sheet(`<h2>📝 Kartka na ramkę</h2><textarea id="ntT" rows="3" style="font-family:Caveat,cursive;font-size:24px" placeholder="np. Obiad o 14! 🍝">${esc(pre || '')}</textarea>
      <div class="row" style="gap:8px;margin:8px 0">${C.map((c, i) => `<button type="button" class="nc${i ? '' : ' on'}" data-c="${c}" style="width:34px;height:34px;border-radius:50%;border:3px solid ${i ? 'transparent' : 'var(--tx)'};background:${c}" onclick="$$('.nc').forEach(x=>{x.classList.remove('on');x.style.borderColor='transparent'});this.classList.add('on');this.style.borderColor='var(--tx)'"></button>`).join('')}</div>
      <div class="btns"><button class="b" onclick="listen('Co napisać na kartce?',t=>{$('#ntT').value=($('#ntT').value+' '+t).trim()})">🎤 Podyktuj</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" onclick="if($('#ntT').value.trim()){noteSend();closeSheet()}else toast('Wpisz treść')">Przyklej</button></div>`);
    setTimeout(() => { const t = $('#ntT'); if (t && !pre) t.focus(); }, 120);
  };
  // 🎤 Powiedz – jedno polecenie głosowe do wszystkiego
  const who = t => { const w = t.toLowerCase(); return live('children').find(k => { const n = (k.name || '').toLowerCase(); return n.length > 1 && w.split(/[\s,.]+/).some(x => x.startsWith(n.slice(0, Math.max(3, n.length - 2)))); }); };
  window.sayCmd = () => listen('Powiedz, np. „Noemi 38,3”, „Jeremi Nebbud”, „kup mleko”, „kartka obiad o 14”', t => {
    const w = t.toLowerCase().trim();
    if (/^(kartk|karteczk|na ramk|notatk)/.test(w)) return noteDlg(t.replace(/^\S+(\s+na ramkę)?[:,]?\s*/i, ''));
    if (/^(kup|kupić|dopisz|zakup)/.test(w)) { const rest = t.replace(/^\S+\s*(do zakupów)?\s*/i, ''); const L = parseShopSpeech(rest); L.forEach(x => { if (!live('shop').some(s => !s.done && s.name.toLowerCase() === x.name.toLowerCase())) put('shop', { name: x.name, qty: x.qty, shop: x.shop || '', cat: 'Inne', done: 0 }); }); render(); return toast('Dopisano: ' + L.map(x => x.name).join(', ')); }
    const k = who(w), m = w.replace(/przecinek|i\s(?=\d)/g, ',').match(/\b(3[4-9]|4[0-2])\s*[,.]?\s*(\d)?\b/);
    if (k && m) { tempDlg(k.id); setTimeout(() => { $('#t_v').value = m[1] + (m[2] ? ',' + m[2] : ''); }, 60); return; }
    const med = live('stock').filter(s => s.name && (s.cat || '') !== 'Opatrunki').find(s => { const f = s.name.toLowerCase().split(/[\s(]/)[0]; return f.length > 3 && w.includes(f.slice(0, f.length - 1)); });
    if (med || /lek|podaj|dawk/.test(w)) return doseDlg({ child: k ? k.id : undefined, med: med ? med.name : '' });
    sheet(`<h2>🎤 „${esc(t)}”</h2><p class="mut">Gdzie to zapisać?</p><div class="btns" style="flex-wrap:wrap"><button class="b" onclick="closeSheet();noteDlg(${esc(JSON.stringify(t))})">📝 Kartka na ramkę</button><button class="b" onclick="closeSheet();parseShopSpeech(${esc(JSON.stringify(t))}).forEach(x=>put('shop',{name:x.name,qty:x.qty,shop:x.shop||'',cat:'Inne',done:0}));render();toast('Dopisano do zakupów')">🛒 Do zakupów</button>${k ? `<button class="b" onclick="closeSheet();tempDlg('${k.id}')">🌡 Temperatura – ${esc(k.name)}</button>` : ''}</div>`);
  });
  document.head.insertAdjacentHTML('beforeend', `<style>.sickmini{display:flex;gap:12px;margin-top:6px;overflow-x:auto}.sickmini .sm{position:relative;flex:none;cursor:pointer}.sickmini .sm i{position:absolute;right:-6px;bottom:-4px;background:#e5484d;color:#fff;font-style:normal;font-weight:800;font-size:11px;border-radius:9px;padding:1px 5px}.sec-t.drag{opacity:.85;transform:scale(1.05)}</style>`);
}
