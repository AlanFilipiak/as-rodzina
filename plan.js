'use strict';
/* AS Rodzina – plan.js: zakupy głosem, przesuwanie na liście zakupów, jadłospis tygodnia, zajęcia dzieci (plan dnia) i podwózki. */

// ---------- zakupy głosem ----------
const NUMW_PL = { jeden: 1, jedna: 1, jedno: 1, dwa: 2, dwie: 2, trzy: 3, cztery: 4, pięć: 5, sześć: 6, siedem: 7, osiem: 8, dziewięć: 9, dziesięć: 10, kilka: '' };
// „mleko, masło i dwa chleby oraz 2 litry soku” → [{name:'Mleko'}, {name:'Masło'}, {name:'Chleby', qty:'2'}, {name:'Soku', qty:'2 litry'}]
function parseShopSpeech(t) {
  const all = shopFind(String(t || '').split(/\s*[,;.]\s*/)[0], 1);   // „Lidl: woda, mleko” – sklep na początku dotyczy wszystkiego
  let gl = all && all.start ? all.shop : '';
  const out = String(t || '').split(/\s*(?:,|;|\.|\bi\b|\boraz\b|\bplus\b|\ba także\b)\s*/i).map(x => x.trim()).filter(Boolean).map(p => {
    const f = shopFind(p); let shop = f ? f.shop : ''; p = f ? f.rest : p;
    let qty = '', name = p, m;
    if ((m = name.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|dag|l|litr\w*|opakowa\w*|op\.?|paczk\w*|sztuk\w*|szt\.?|butelk\w*|puszk\w*)?\s+(.+)$/i))) { qty = (m[1] + (m[2] ? ' ' + m[2] : '')).trim(); name = m[3]; }
    else if ((m = name.match(/^([a-ząćęłńóśźż]+)\s+(.+)$/i)) && NUMW_PL[m[1].toLowerCase()] !== undefined) { qty = String(NUMW_PL[m[1].toLowerCase()]); name = m[2]; }
    else if ((m = name.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(kg|g|dag|l|litr\w*|opakowa\w*|op\.?|sztuk\w*|szt\.?)?$/i))) { name = m[1]; qty = (m[2] + (m[3] ? ' ' + m[3] : '')).trim(); }
    else if ((m = name.match(/^(.+?)\s+([a-ząćęłńóśźż]+)(?:\s+(sztuk\w*|szt\.?|litr\w*|l|kg|opakowa\w*|op\.?|butelk\w*|puszk\w*|paczk\w*))?$/i)) && NUMW_PL[m[2].toLowerCase()] !== undefined) { name = m[1]; qty = (NUMW_PL[m[2].toLowerCase()] + (m[3] ? ' ' + m[3] : '')).trim(); }
    qty = qty.replace(/\s(sztuk\w*|szt)\.?$/i, ' szt.').replace(/\s(litr\w*)$/i, ' l').replace(/\s(opakowa\w*|op)\.?$/i, ' op.').replace(/\s(butelk\w*)$/i, ' but.').replace(/\s(puszk\w*)$/i, ' pusz.').replace(/\s(paczk\w*)$/i, ' pacz.');
    name = name.trim(); return { name: name.charAt(0).toUpperCase() + name.slice(1), qty, shop };
  }).filter(x => x.name.length > 1);
  if (gl) out.forEach(x => x.shop = x.shop || gl);
  return out;
}
// sklep w tekście: „Lidl”, „w Lidlu”, „z Biedronki”, „do Kauflandu” → {shop, rest, start}
function shopFind(t, peek) {
  const nm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  const W = String(t || '').split(/\s+/); if (!W.length) return null;
  for (const sh of shopList().concat(live('shop').map(x => x.shop).filter(Boolean))) {
    const sn = nm(sh), stem = sn.length > 5 ? sn.slice(0, -2) : sn.length === 5 ? sn.slice(0, -1) : sn;
    for (let i = 0; i < W.length; i++) {
      const w = nm(W[i]).replace(/[^a-z0-9]/g, '');
      if (!w || !(w === sn || (w.startsWith(stem) && w.length <= sn.length + 3))) continue;
      let a = i; if (a > 0 && /^(w|we|z|ze|do|na|u)$/i.test(W[a - 1])) a--;
      if (peek) return { shop: sh, start: a === 0 };
      return { shop: sh, rest: W.slice(0, a).concat(W.slice(i + 1)).join(' ').replace(/^[:\-\s]+|[:\-\s]+$/g, ''), start: a === 0 };
    }
  }
  return null;
}
let _spCb = null;
const _prevSpeech = window.speechRes;
window.speechRes = t => { if (_spCb) { const cb = _spCb; _spCb = null; cb(t); } else if (_prevSpeech) _prevSpeech(t); };
function listen(prompt, cb) {
  if (N && N.speech) { _spCb = t => { if (t === null) toast('Brak rozpoznawania mowy – użyj 🎤 na klawiaturze'); else if (t) cb(t); }; N.speech(prompt); return; }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { const e = $('#aName'); if (e) e.focus(); toast('Naciśnij 🎤 na klawiaturze'); return; }
  const r = new R(); r.lang = 'pl-PL'; r.interimResults = false; r.onresult = e => cb(e.results[0][0].transcript); r.onerror = () => toast('Nie usłyszałem – spróbuj jeszcze raz'); r.start(); toast('🎤 Mów, np. „mleko, masło, dwa chleby”');
}
function shopMic() {
  listen('Co dopisać do zakupów?', t => {
    const L = parseShopSpeech(t), pm = prodMap(), sel = (typeof shopAs === 'string' && shopAs) || ($('#aShop') && $('#aShop').value) || (typeof shopF === 'string' && shopF !== '*' ? shopF : ''); let n = 0;
    L.forEach(x => {
      if (live('shop').some(s => !s.done && s.name.toLowerCase() === x.name.toLowerCase())) return;
      const p = pm[x.name.toLowerCase()] || {}; put('shop', { name: p.name || x.name, qty: x.qty, shop: x.shop || sel || p.shop || '', cat: p.cat || 'Inne', done: 0 }); n++;
    });
    if (!$('#aName')) go('shop'); else render();
    toast(n ? 'Dopisano: ' + L.map(x => x.name + (x.shop || sel ? ' → ' + (x.shop || sel) : '')).join(', ') : 'Wszystko już jest na liście');
  });
}
// skrót: adres …/#zakupy-mic otwiera zakupy i od razu mikrofon (np. z ikony na ekranie iPhone'a)
window.addEventListener('load', () => setTimeout(() => { if (/zakupy-mic/.test(location.hash)) { try { go('shop'); } catch (e) { } shopMic(); history.replaceState(null, '', location.pathname); } }, 600));

// ---------- przesuwanie pozycji na liście zakupów ----------
// do kupienia: w prawo = kupione, w lewo = usuń · kupione: w prawo = wraca na listę, w lewo = usuń
(function swipe() {
  let el = null, x0 = 0, y0 = 0, dx = 0, lock = '';
  document.addEventListener('touchstart', e => { const t = e.target.closest && e.target.closest('.sitem[data-id]'); if (!t || e.target.closest('button')) return; el = t; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lock = ''; el.style.transition = 'none'; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!el) return; const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!lock) lock = Math.abs(x) > 12 && Math.abs(x) > Math.abs(y) ? 'x' : Math.abs(y) > 12 ? 'y' : '';
    if (lock !== 'x') return; dx = x; el.style.transform = `translateX(${dx}px)`;
    el.style.background = dx > 0 ? 'color-mix(in srgb, var(--pri) 22%, transparent)' : 'color-mix(in srgb, var(--bad) 22%, transparent)';
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!el) return; const t = el, w = t.offsetWidth; el = null;
    t.style.transition = 'transform .18s'; t.style.background = '';
    if (lock === 'x' && Math.abs(dx) > w * 0.33) {
      const o = byId('shop', t.dataset.id); if (!o) return;
      t.style.transform = `translateX(${dx > 0 ? w : -w}px)`;
      setTimeout(() => {
        if (dx > 0) { o.done = o.done ? 0 : 1; o.doneBy = S.me; put('shop', o); toast(o.done ? '✓ Kupione: ' + o.name : '↩ Wraca na listę: ' + o.name); }
        else { o.del = 1; put('shop', o); toast('🗑 Usunięto: ' + o.name); }
        render();
      }, 170);
    } else t.style.transform = '';
  });
})();

// ---------- jadłospis tygodnia ----------
let menuWk = 0;
const isoD = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
function weekDays(off) { const d = new Date(), dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow + off * 7); return [...Array(7)].map((_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return isoD(x); }); }
const DNI = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
const MEALS = ['Śniadanie', 'Obiad', 'Kolacja'];
function menuPage() {
  const W = weekDays(menuWk), M = live('menu'), td = today();
  let h = `<div class="card"><div class="row"><button class="b sm" onclick="menuWk--;render()">‹</button><div class="grow" style="text-align:center"><b>${fmtD(W[0])} – ${fmtD(W[6])}</b>${menuWk === 0 ? '<div class="mut">ten tydzień</div>' : ''}</div><button class="b sm" onclick="menuWk++;render()">›</button></div>
  <div class="btns" style="margin-top:10px"><button class="b pri" onclick="menuShop()">🛒 Zakupy na ten tydzień</button><button class="b" onclick="dishList()">🍲 Dania i składniki</button></div></div>`;
  W.forEach((d, i) => {
    const day = M.filter(m => m.date === d).sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal));
    h += `<div class="card"${d === td ? ' style="outline:2px solid var(--pri)"' : ''}><div class="row"><b class="grow">${DNI[i]} <span class="mut">${fmtD(d).slice(0, 5)}</span></b><button class="b sm" onclick="menuAdd('${d}')">＋</button></div>
    ${day.length ? `<div class="chips" style="margin:8px 0 0">${day.map(m => `<button class="chip" onclick="menuEdit('${m.id}')">${m.meal !== 'Obiad' ? esc(m.meal) + ': ' : ''}🍲 ${esc(m.dish)}</button>`).join('')}</div>` : '<div class="mut" style="margin-top:4px">— nic nie zaplanowano —</div>'}</div>`;
  });
  return h;
}
PAGES.menu = { r: menuPage, title: () => 'Jadłospis' };
function menuAdd(date, rec) {
  const ds = dishes(), m = rec || { date, meal: 'Obiad', dish: '' };
  sheet(`<h2>🍲 ${fmtD(m.date)}</h2><label>Posiłek<select id="mm">${MEALS.map(x => `<option${x === m.meal ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
  <label>Danie</label><div class="chips">${ds.map(d => `<button class="chip${d.name === m.dish ? ' on' : ''}" data-d="${esc(d.name)}">${esc(d.name)}</button>`).join('')}</div>
  <label>albo wpisz<input id="md" value="${esc(m.dish)}" placeholder="np. Placki ziemniaczane"></label>
  <div class="btns" style="margin-top:12px">${rec ? '<button class="b danger" id="mx">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="mok">Zapisz</button></div>`);
  $$('#sheet [data-d]').forEach(b => b.onclick = () => { $('#md').value = b.dataset.d; $$('#sheet [data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#mok').onclick = () => { const d = $('#md').value.trim(); if (!d) return toast('Wybierz albo wpisz danie'); m.dish = d; m.meal = $('#mm').value; put('menu', m); closeSheet(); render(); if (!dishes().some(x => x.name.toLowerCase() === d.toLowerCase())) toast('Nowe danie – dodaj mu składniki w „Dania i składniki”'); };
  if (rec) $('#mx').onclick = () => { del('menu', rec.id); closeSheet(); render(); };
}
function menuEdit(id) { const m = byId('menu', id); if (m) menuAdd(m.date, m); }
function menuShop() {
  const W = weekDays(menuWk), M = live('menu').filter(m => W.includes(m.date)), D = dishes();
  if (!M.length) return toast('Najpierw zaplanuj dania na ten tydzień');
  const pm = prodMap(), added = [], none = [];
  M.forEach(m => {
    const d = D.find(x => x.name.toLowerCase() === m.dish.toLowerCase()); if (!d) { none.push(m.dish); return; }
    d.ing.forEach(line => {
      const [nm, qty] = String(line).split(/\s+[–-]\s+/), k = nm.trim().toLowerCase();
      if (!k || live('shop').some(x => !x.done && x.name.toLowerCase() === k)) return;
      const p = pm[k] || {}; put('shop', { name: p.name || nm.trim(), qty: (qty || '').trim(), shop: p.shop || '', cat: p.cat || 'Inne', done: 0, dish: m.dish }); added.push(nm.trim());
    });
  });
  toast('Dopisano ' + added.length + ' produktów' + (none.length ? ' · bez składników: ' + [...new Set(none)].join(', ') : ''));
  render();
}

// ---------- zajęcia dzieci, co spakować, podwózki ----------
const DOW = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const dowOf = d => (new Date(d + 'T12:00').getDay() + 6) % 7;
const ridesOn = () => !!(fam().rides);
function actsOn(date) { const w = dowOf(date); return live('acts').filter(a => (a.days || []).includes(w) && (!a.from || a.from <= date) && (!a.to || a.to >= date)).sort((a, b) => (a.time || '').localeCompare(b.time || '')); }
function actRow(a, withPack) {
  return `<div class="it" onclick="actEdit('${a.id}')"><span style="font-size:20px">🎯</span><div class="grow"><b>${esc(a.time || '')} ${esc(a.name)}</b><div class="mut">${esc([a.child ? kidName(a.child) : '', a.place, ridesOn() && a.who ? '🚗 ' + a.who : ''].filter(Boolean).join(' · '))}</div>${withPack && a.pack ? `<div style="font-size:13px;margin-top:2px">🎒 ${esc(a.pack)}</div>` : ''}</div></div>`;
}
function actsPage() {
  const ks = kids(), A = live('acts');
  let h = `<div class="card"><div class="row"><div class="grow mut">Stałe zajęcia w tygodniu (basen, WF, rytmika…) – co spakować${ridesOn() ? ' i kto wozi' : ''}. Pokazują się na pulpicie „Dziś” i rano w przypomnieniu.</div></div>
  <div class="btns" style="margin-top:10px"><button class="b pri" onclick="actEdit()">＋ Zajęcia</button><button class="b" onclick="planSet()">⚙ Ustawienia</button></div></div>`;
  [''].concat(ks.map(k => k.id)).forEach(cid => {
    const L = A.filter(a => (a.child || '') === cid); if (!L.length) return;
    h += `<div class="card"><h2>${cid ? esc(kidName(cid)) : 'Wszyscy'}</h2><div class="list">${L.sort((a, b) => Math.min(...(a.days || [7])) - Math.min(...(b.days || [7])) || (a.time || '').localeCompare(b.time || '')).map(a => `<div class="it" onclick="actEdit('${a.id}')"><div class="grow"><b>${esc(a.name)}</b><div class="mut">${esc((a.days || []).map(d => DOW[d]).join(', '))}${a.time ? ' · ' + esc(a.time) : ''}${a.place ? ' · ' + esc(a.place) : ''}${ridesOn() && a.who ? ' · 🚗 ' + esc(a.who) : ''}</div>${a.pack ? `<div style="font-size:13px">🎒 ${esc(a.pack)}</div>` : ''}</div></div>`).join('')}</div></div>`;
  });
  if (!A.length) h += '<div class="card empty">Dodaj pierwsze zajęcia, np. „Basen – czwartek 16:00 – strój, czepek, ręcznik”.</div>';
  return h;
}
PAGES.acts = { r: actsPage, title: () => 'Zajęcia i plan dnia' };
function actEdit(id) {
  const a = id ? byId('acts', id) : { name: '', child: S.person && S.person !== '*' ? S.person : '', days: [], time: '', place: '', pack: '', who: '' };
  const ks = kids();
  sheet(`<h2>${id ? 'Zajęcia' : 'Nowe zajęcia'}</h2><label>Co<input id="an" value="${esc(a.name)}" placeholder="np. Basen, WF, Rytmika"></label>
  <label>Kto<select id="ac"><option value="">— wszyscy / rodzina —</option>${ks.map(k => `<option value="${k.id}"${k.id === a.child ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>
  <label>Dni</label><div class="chips">${DOW.map((d, i) => `<button class="chip${(a.days || []).includes(i) ? ' on' : ''}" data-w="${i}">${d}</button>`).join('')}</div>
  <div class="row" style="gap:8px"><label style="flex:1">Godzina<input id="at" type="time" value="${esc(a.time)}"></label><label style="flex:2">Gdzie<input id="ap" value="${esc(a.place)}" placeholder="np. Pływalnia"></label></div>
  <label>Co spakować<input id="ak" value="${esc(a.pack)}" placeholder="np. strój, czepek, ręcznik"></label>
  ${ridesOn() ? `<label>Kto wozi / odbiera<input id="aw" list="dlWho" value="${esc(a.who)}" placeholder="np. tata, dziadek"><datalist id="dlWho">${[...new Set(live('acts').map(x => x.who).filter(Boolean).concat(S.me ? [S.me] : []))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>` : ''}
  <div class="btns" style="margin-top:12px">${id ? '<button class="b danger" id="ax">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="aok">Zapisz</button></div>`);
  $$('#sheet [data-w]').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#aok').onclick = () => {
    const n = $('#an').value.trim(), days = $$('#sheet [data-w].on').map(b => +b.dataset.w);
    if (!n || !days.length) return toast('Podaj nazwę i dni');
    Object.assign(a, { name: n, child: $('#ac').value, days, time: $('#at').value, place: $('#ap').value.trim(), pack: $('#ak').value.trim() });
    if ($('#aw')) a.who = $('#aw').value.trim();
    put('acts', a); closeSheet(); render(); if (typeof reAlarms === 'function') reAlarms(); if (typeof packSync === 'function') packSync(a.child);
  };
  if (id) $('#ax').onclick = () => { const ch = a.child; del('acts', id); closeSheet(); render(); if (typeof packSync === 'function') packSync(ch); };
}
function planSet() {
  const f = fam();
  sheet(`<h2>⚙ Plan dnia</h2><label class="row" style="color:var(--tx)"><input type="checkbox" id="pr"${f.rides ? ' checked' : ''}> Podwózki – pokazuj „kto wozi / odbiera”</label>
  <label class="row" style="color:var(--tx);margin-top:8px"><input type="checkbox" id="pm"${f.planOff ? '' : ' checked'}> Rano przypomnienie z planem dnia (telefon z Androidem)</label>
  <label>O której<input id="ph" type="time" value="${esc(f.planAt || '07:00')}"></label>
  <div class="btns" style="margin-top:12px"><span style="flex:1"></span><button class="b pri" id="pok">Zapisz</button></div>`);
  $('#pok').onclick = () => { f.rides = $('#pr').checked ? 1 : 0; f.planOff = $('#pm').checked ? 0 : 1; f.planAt = $('#ph').value || '07:00'; put('family', f); closeSheet(); render(); if (typeof reAlarms === 'function') reAlarms(); };
}
// poranne przypomnienia (dołączane do alarmów aplikacji na Androidzie)
window.extraAlarms = now => {
  const f = fam(), L = []; if (f.planOff) return L;
  for (let i = 0; i < 7; i++) {
    const d = isoD(new Date(now + i * 864e5)), t = new Date(d + 'T' + (f.planAt || '07:00')).getTime(); if (t < now) continue;
    const A = actsOn(d), dish = live('menu').filter(m => m.date === d).map(m => m.dish);
    if (!A.length) continue;
    L.push({ id: 'plan' + d, t, ti: '📅 Plan dnia', tx: A.map(a => (a.time ? a.time + ' ' : '') + a.name + (a.child ? ' (' + kidName(a.child) + ')' : '') + (a.pack ? ' – spakuj: ' + a.pack : '')).join(' · ') + (dish.length ? ' · Obiad: ' + dish.join(', ') : '') });
  }
  return L;
};

// ---------- pulpit: karta „Dziś”, kafelki ----------
TILES.push({ k: 'menu', ic: '🍲', c: '#ea580c', t: 'Jadłospis', on: "openP({t:'menu'})" }, { k: 'acts', ic: '📅', c: '#0d9488', t: 'Zajęcia dzieci', on: "openP({t:'acts'})" });
window.dashSub = () => {
  const td = today(), dish = live('menu').filter(m => m.date === td).map(m => m.dish), A = actsOn(td);
  return { menu: [dish.length ? 'dziś: ' + dish.join(', ') : 'nic na dziś'], acts: [A.length ? 'dziś: ' + A.length : 'dziś wolne'] };
};
const _dash0 = TABS.dash.r;
TABS.dash.r = function () {
  let h = _dash0();
  const td = today(), tm = isoD(new Date(Date.now() + 864e5)), A = actsOn(td), B = actsOn(tm).filter(a => a.pack), dish = live('menu').filter(m => m.date === td);
  const quick = '';   // dublowało szybki przycisk „Zakup” (mikrofon jest na liście zakupów)
  let card = '';
  if (A.length || B.length || dish.length) {
    card = `<div class="card"><h2>Dziś</h2><div class="list">${dish.map(m => `<div class="it" onclick="openP({t:'menu'})"><span style="font-size:20px">🍲</span><div class="grow"><b>${esc(m.meal)}: ${esc(m.dish)}</b></div></div>`).join('')}${A.map(a => actRow(a, true)).join('')}</div>
    ${B.length ? `<div class="mut" style="margin-top:8px"><b>Na jutro spakuj:</b> ${B.map(a => esc(a.pack) + (a.child ? ' (' + esc(kidName(a.child)) + ')' : '')).join(' · ')}</div>` : ''}</div>`;
  }
  // wstaw po pasku szybkich akcji (qt), a gdy go nie ma – na początek
  const i = h.indexOf('<div class="qt">');
  if (i >= 0) { const end = h.indexOf('</div>', i) + 6; return h.slice(0, end) + quick + card + h.slice(end); }
  return quick + card + h;
};

// ---------- własna lista wyboru zamiast systemowej (pasuje do motywu, mniejsze odstępy, szukanie, pilot TV) ----------
(function () {
  document.head.insertAdjacentHTML('beforeend', `<style>
#pk{position:fixed;inset:0;top:0;left:0;right:0;bottom:0;background:#0009;z-index:60;display:none;align-items:flex-end;justify-content:center}#pk.on{display:flex}
#pk .p{background:#fff;color:var(--tx);width:100%;max-width:520px;max-height:78vh;display:flex;flex-direction:column;border-radius:18px 18px 0 0;padding:10px 0 calc(8px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px #0006}
#pk h3{margin:2px 16px 8px;font-size:15px;color:var(--mut);font-weight:700}
#pk input{margin:0 12px 8px;width:auto}
#pk .l{overflow:auto;padding:0 6px}
#pk .o{padding:12px 14px;border-radius:10px;font-size:15px;line-height:1.25;cursor:pointer;display:flex;gap:8px;align-items:center;outline:none}
#pk .o:hover,#pk .o:focus{background:var(--chip)}#pk .o.on{background:color-mix(in srgb,var(--pri) 22%,transparent);font-weight:700}
#pk .o.on:after{content:'✓';margin-left:auto;color:var(--pri)}
html.dk #pk .p,:root[data-theme=dark] #pk .p{background:linear-gradient(165deg,#222c48,#141b30 65%);border:1px solid rgba(255,255,255,.16);border-bottom:0}#pk{background:rgba(4,7,16,.78)}#pk input{padding-left:14px}
#pk .g{padding:10px 12px 4px;font-size:12px;font-weight:800;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.list .it{padding:8px 2px}.tag{padding:1px 6px;font-size:11.5px}
</style>`);
  const pk = document.createElement('div'); pk.id = 'pk'; pk.innerHTML = '<div class="p"><h3></h3><input type="search" placeholder="🔍 Szukaj…"><div class="l"></div></div>';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(pk)); if (document.body) document.body.appendChild(pk);
  let cur = null;
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  const draw = () => {
    const q = norm(pk.querySelector('input').value.trim()); let h = '', last = null;
    const hit = q ? new Set(srFind([...cur.options], q, o => o.text, o => o.parentElement.label || '').L) : null;
    [...cur.options].forEach(o => {
      if (o.hidden || o.disabled && !o.value) return;
      const g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '';
      if (q && !hit.has(o)) return;
      if (g !== last) { if (g) h += `<div class="g">${esc(g)}</div>`; last = g; }
      h += `<div class="o${o.value === cur.value ? ' on' : ''}" tabindex="0" data-i="${o.index}">${esc(o.text)}</div>`;
    });
    pk.querySelector('.l').innerHTML = h || '<div class="g">Brak wyników</div>';
  };
  const close = () => { pk.classList.remove('on'); if (cur) try { cur.focus({ preventScroll: true }); } catch (e) { } cur = null; };
  window.pickOpen = sel => {
    cur = sel; const lab = sel.closest('label'), t = lab ? [...lab.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim() : '';
    pk.querySelector('h3').textContent = t || (sel.options[0] && !sel.options[0].value ? sel.options[0].text : 'Wybierz');
    const inp = pk.querySelector('input'); inp.value = ''; inp.style.display = sel.options.length > 10 && !sel.dataset.ns ? '' : 'none';
    draw(); pk.classList.add('on');
    setTimeout(() => { const on = pk.querySelector('.o.on') || pk.querySelector('.o'); if (on) { on.scrollIntoView({ block: 'center' }); if (sel.options.length <= 10 || !matchMedia('(pointer:coarse)').matches) on.focus(); } }, 30);
  };
  const choose = i => { const s = cur; s.selectedIndex = +i; close(); s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
  pk.addEventListener('click', e => { const o = e.target.closest('.o'); if (o) choose(o.dataset.i); else if (e.target === pk) close(); });
  pk.querySelector('input').addEventListener('input', draw);
  pk.addEventListener('keydown', e => {
    const L = [...pk.querySelectorAll('.o')], k = L.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = L[Math.max(0, Math.min(L.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); }
    else if (e.key === 'Enter' && k >= 0) { e.preventDefault(); choose(L[k].dataset.i); }
    else if (e.key === 'Escape') close();
  });
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ok = s => !ios && s && s.tagName === 'SELECT' && !s.multiple && !s.disabled;
  let ts = null;
  document.addEventListener('touchstart', e => { ts = ok(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { capture: true, passive: true });
  document.addEventListener('touchend', e => { if (!ts || !ok(e.target)) return; const t = e.changedTouches[0]; if (Math.abs(t.clientX - ts.x) + Math.abs(t.clientY - ts.y) > 12) return; e.preventDefault(); pickOpen(e.target); ts = null; }, { capture: true, passive: false });
  document.addEventListener('mousedown', e => { if (ok(e.target)) { e.preventDefault(); pickOpen(e.target); } }, true);
  document.addEventListener('keydown', e => { if (ok(e.target) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickOpen(e.target); } }, true);
  if (window.App && App.back) { const b0 = App.back; App.back = function () { if (pk.classList.contains('on')) { close(); return true; } return b0.apply(this, arguments); }; }
})();

// klawiatura: chowaj dolny pasek, gdy wpisujesz (nie zasłania pola)
(function () {
  document.head.insertAdjacentHTML('beforeend', '<style>body.kb #nav{display:none}</style>');
  const ed = e => e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file)$/.test(e.type)) || e.isContentEditable);
  document.addEventListener('focusin', e => { if (ed(e.target)) document.body.classList.add('kb'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!ed(document.activeElement)) document.body.classList.remove('kb'); }, 120));
})();

// ---------- ICE: leki z ostatnich 48 h (osoba i cała rodzina) ----------
function iceDoses(ids, h) {
  const now = Date.now(), from = now - (h || 48) * 36e5;
  return live('doses').filter(d => (!ids || ids.includes(d.child)) && d.dt && !d.skip).filter(d => { const t = toDate(d.dt).getTime(); return t <= now && t >= from; }).sort((a, b) => b.dt.localeCompare(a.dt));
}
function iceTable(L, who) {
  if (!L.length) return '<div class="mut">Brak podanych leków w ostatnich 48 h.</div>';
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${L.map(d => `<tr style="border-top:1px solid var(--ln,#ddd)"><td style="padding:5px 6px 5px 0;white-space:nowrap">${esc(fmtDT(d.dt))}</td>${who ? `<td style="padding:5px 6px;font-weight:700">${esc(kidName(d.child))}</td>` : ''}<td style="padding:5px 0"><b>${esc(d.med || '')}</b> ${d.amt ? esc(fmtN(d.amt) + ' ' + (d.unit || '')) : ''}${d.why ? ' <span class="mut">· ' + esc(d.why) + '</span>' : ''}</td></tr>`).join('')}</table>`;
}
if (typeof sosHtml === 'function') { const sos0 = sosHtml; sosHtml = function (k, print) { return sos0(k, print) + `<h3 style="margin-top:12px">💊 Leki – ostatnie 48 h</h3>` + iceTable(iceDoses([k.id])); }; }
if (typeof pSos === 'function') { const ps0 = pSos; pSos = function (id) { return `<button class="b" style="width:100%;margin-bottom:10px" onclick="openP({t:'icefam'})">👨‍👩‍👧 Cała rodzina – leki z 48 h</button>` + ps0(id); }; PAGES.sos.r = p => pSos(p.id); }
PAGES.icefam = { title: () => '🆘 ICE – cała rodzina', r: () => {
  const ks = live('children');
  let h = `<div class="card"><h3 style="margin-top:0">💊 Leki całej rodziny – ostatnie 48 h</h3>${iceTable(iceDoses(null), true)}</div><div class="card"><h3 style="margin-top:0">Alergie i leki stałe</h3>`;
  h += ks.map(k => `<div class="it" onclick="openP({t:'sos',id:'${k.id}'})"><div class="grow"><b>${esc(k.name)}</b>${k.blood ? ' <span class="tag">' + esc(k.blood) + '</span>' : ''}<div class="mut">Alergie: ${esc(k.allergy || 'brak znanych')}${k.meds ? ' · leki stałe: ' + esc(k.meds) : ''}${k.chronic ? ' · ' + esc(k.chronic) : ''}</div></div><span class="mut">›</span></div>`).join('') + '</div>';
  const f = fam(); if (f.contacts) h += `<div class="card"><h3 style="margin-top:0">📞 Kontakt alarmowy</h3>${f.contacts.split('\n').filter(Boolean).map(l => `<div style="font-size:18px;margin:4px 0"><a href="tel:${l.replace(/[^\d+]/g, '')}" style="color:inherit">${esc(l)}</a></div>`).join('')}</div>`;
  return h;
} };

// ---------- otoskop: osobny rodzaj zgłoszenia (zdjęcia ucha + kontrole przed/po) ----------
if (typeof KINDS === 'object' && !KINDS.ear) KINDS.ear = ['Ucho (otoskop)', '👂', '#0ea5e9'];

// ---------- zakupy: kolejność alejek – uczy się z kolejności odhaczania w danym sklepie ----------
const aisles = () => fam().aisles || {};
const aisleKey = shop => { const b = curBr && brs().find(x => x.id === curBr); return b && b.shop === shop ? 'b:' + b.id : shop; };
function aisleRank(shop, cat) { const A = aisles(), c = cat || 'Inne', k = aisleKey(shop || ''), r = (A[k] && A[k][c]) || (A[shop || ''] && A[shop || ''][c]); return r ? r[0] : null; }
shopSort = (a, b) => { const ra = aisleRank(a.shop, a.cat), rb = aisleRank(b.shop, b.cat), ca = CAT_ORDER.indexOf(a.cat || 'Inne'), cb = CAT_ORDER.indexOf(b.cat || 'Inne');
  return ((ra == null ? 100 + ca : ra) - (rb == null ? 100 + cb : rb)) || a.name.localeCompare(b.name, 'pl'); };
function aisleLearn(x) {
  if (!x.shop) return; const now = Date.now();
  const pos = live('shop').filter(y => y.done && y.id !== x.id && (y.shop || '') === x.shop && now - (y.u || 0) < 90 * 6e4).length;
  brAuto(x);
  const f = fam(), A = f.aisles = f.aisles || {}, c = x.cat || 'Inne';
  [...new Set([x.shop, aisleKey(x.shop)])].forEach(key => { const S = A[key] = A[key] || {}, r = S[c] || [pos, 0];
    if (r[1] >= 99) return;   // ułożone ręcznie – nie ruszaj
    const n = Math.min(r[1], 9); S[c] = [Math.round((r[0] * n + pos) / (n + 1) * 10) / 10, r[1] + 1]; });
  put('family', f);
}
{ const st0 = shopTog; shopTog = function (id) { const o = byId('shop', id), was = o && o.done; st0.apply(this, arguments); if (o && !was) try { aisleLearn(o); } catch (e) { } }; }
function aisleDlg(shop) {
  const cats = [...new Set(CAT_ORDER.concat(live('shop').map(x => x.cat || 'Inne')))].sort((a, b) => { const ra = aisleRank(shop, a), rb = aisleRank(shop, b); return (ra == null ? 100 + CAT_ORDER.indexOf(a) : ra) - (rb == null ? 100 + CAT_ORDER.indexOf(b) : rb); });
  const draw = () => $('#aiL').innerHTML = cats.map((c, i) => `<div class="it" style="padding:6px 2px"><b class="grow">${i + 1}. ${esc(c)}</b><button class="b sm" data-u="${i}">▲</button><button class="b sm" data-d="${i}">▼</button></div>`).join('');
  sheet(`<h2>Kolejność w sklepie: ${esc((curBr && (brs().find(b => b.id === curBr && b.shop === shop) || {}).name) || shop)}</h2><p class="mut">Ułóż działy tak, jak idziesz po sklepie. Bez tego aplikacja uczy się sama z kolejności odhaczania.</p><div class="list" id="aiL"></div><div class="btns"><button class="b" id="aiR">Wyczyść (ucz się od nowa)</button><span style="flex:1"></span><button class="b pri" id="aiS">Zapisz</button></div>`);
  draw();
  $('#aiL').onclick = e => { const u = e.target.dataset.u, d = e.target.dataset.d; let i = u != null ? +u : d != null ? +d : -1, j = u != null ? i - 1 : i + 1; if (i < 0 || j < 0 || j >= cats.length) return; [cats[i], cats[j]] = [cats[j], cats[i]]; draw(); };
  $('#aiS').onclick = () => { const f = fam(); f.aisles = f.aisles || {}; f.aisles[aisleKey(shop)] = Object.fromEntries(cats.map((c, i) => [c, [i, 99]])); put('family', f); closeSheet(); render(); toast('Zapisano kolejność – ' + shop); };
  $('#aiR').onclick = () => { const f = fam(); if (f.aisles) delete f.aisles[aisleKey(shop)]; put('family', f); closeSheet(); render(); };
}

// ---------- Karta Dużej Rodziny – numery pod ręką przy zakupach ----------
function kdrDlg() {
  const f = fam();
  sheet(`<h2>💳 Karta Dużej Rodziny</h2><p class="mut">Pokaż przy kasie. Kartę w telefonie masz też w mObywatelu (mKDR).</p><div id="kdrV">${(f.kdr || '').split('\n').filter(Boolean).map(l => `<div style="font-size:22px;font-weight:800;letter-spacing:.04em;margin:6px 0">${esc(l)}</div>`).join('') || '<div class="mut">Brak numerów – wpisz poniżej.</div>'}</div>
  <label>Numery kart (każda w osobnej linii, np. „Alan: 1234…”)<textarea id="kdrT" rows="4">${esc(f.kdr || '')}</textarea></label><div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button><button class="b pri" id="kdrS">Zapisz</button></div>`);
  $('#kdrS').onclick = () => { const g = fam(); g.kdr = $('#kdrT').value.trim(); put('family', g); closeSheet(); toast('Zapisano'); };
}
{ const vs0 = vShop; vShop = function () {
  const h = vs0.apply(this, arguments), bar = `<div class="chips" style="margin:-2px 0 8px"><button class="chip" onclick="brDlg()">📍 Moje sklepy${curBr ? ': ' + esc((brs().find(b => b.id === curBr) || {}).name || '') : ''}</button><button class="chip" onclick="kdrDlg()">💳 Karta Dużej Rodziny</button>${shopF !== '*' && shopF ? `<button class="chip" onclick="aisleDlg(${esc(JSON.stringify(shopF))})">↕ Kolejność w sklepie</button>` : ''}</div>`;
  const i = h.indexOf('<div class="chips">'); return i < 0 ? h + bar : h.slice(0, i) + bar + h.slice(i);
}; }

// ---------- raport dla lekarza: przebieg po kolei (co, gdzie, o której) ----------
function repTimeline(r) {
  const ev = r.sy.map(e => ({ dt: e.dt, t: (KINDS[e.kind || 'sym'] || KINDS.sym)[1] + ' ' + entryMain(e) + (e.rl && e.rl !== 'Ogólne' ? ' – ' + e.rl : '') + (e.temp !== '' && e.temp != null && (e.kind || 'sym') === 'sym' && !(e.sym || []).includes('Pomiar temperatury') ? ' · ' + fmtN(e.temp) + '°C' : '') + (e.note ? ' (' + e.note + ')' : '') }))
    .concat(r.doses.map(d => ({ dt: d.dt, t: '💊 ' + d.med + (d.amt ? ' ' + fmtN(d.amt) + ' ' + (d.unit || '') : '') + (d.why ? ' – ' + d.why : '') })))
    .sort((a, b) => a.dt.localeCompare(b.dt));
  if (!ev.length) return '';
  let h = '<h3>Przebieg – po kolei</h3><table><tr><th>Kiedy</th><th>Co się działo</th></tr>', day = '';
  ev.forEach(x => { const d = x.dt.slice(0, 10); if (d !== day) { day = d; h += `<tr><td colspan="2" style="font-weight:800;background:#f3f4f6">${esc(fmtD(d))}</td></tr>`; } h += `<tr><td style="white-space:nowrap">${esc(x.dt.slice(11, 16))}</td><td>${esc(x.t)}</td></tr>`; });
  return h + '</table>';
}
{ const rh0 = repHtml; repHtml = function (r) { const h = rh0.apply(this, arguments), tl = repTimeline(r); if (!tl) return h; const i = ['<h3>Urazy', '<h3>Podane leki'].map(s => h.indexOf(s)).filter(i => i >= 0)[0]; return i >= 0 ? h.slice(0, i) + tl + h.slice(i) : h + tl; }; }

// ---------- plakaty do wydruku: RKO (ERC 2025) i „Co robić, gdy…” dla dzieci ----------
const POSTER_CSS = `@page{size:A4;margin:10mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0}h1{margin:0 0 4px;font-size:30px}h2{margin:0 0 6px;font-size:19px}.sub{color:#555;font-size:12px;margin-bottom:10px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.b{border:3px solid #dc2626;border-radius:14px;padding:10px 12px;break-inside:avoid}.b.blue{border-color:#2563eb}.b.green{border-color:#16a34a}.b.or{border-color:#ea580c}.b.vi{border-color:#7c3aed}
ol{margin:4px 0 0 18px;padding:0}li{margin:3px 0;font-size:14px;line-height:1.3}.big{font-size:42px;font-weight:900;color:#dc2626;text-align:center;margin:6px 0}.foot{font-size:10.5px;color:#555;margin-top:8px}
.k{border:4px solid;border-radius:22px;padding:10px;text-align:center;break-inside:avoid}.k .e{font-size:58px;line-height:1.1}.k h2{font-size:22px;margin:4px 0}.k p{font-size:16px;margin:4px 0;line-height:1.3}`;
function posterRKO() {
  printHtml(`<!doctype html><meta charset="utf-8"><title>Plakat RKO</title><style>${POSTER_CSS}</style>
<h1>🆘 Resuscytacja (RKO) – dorośli i dzieci</h1><div class="sub">Na podstawie wytycznych Europejskiej Rady Resuscytacji (ERC) 2025. Plakat przypomina – nie zastępuje kursu pierwszej pomocy.</div>
<div class="big">📞 112 – włącz głośnik</div>
<div class="g">
<div class="b"><h2>🧑 Dorosły nie reaguje</h2><ol><li><b>Bezpiecznie?</b> Podejdź, potrząśnij za ramiona, głośno zapytaj.</li><li><b>Nie reaguje → dzwoń 112</b> (głośnik), poproś kogoś o <b>AED</b>.</li><li><b>Udrożnij drogi oddechowe</b> – odchyl głowę, unieś żuchwę.</li><li><b>Oddech</b> – patrz, słuchaj, czuj do 10 s. Nie oddycha normalnie (albo „łapie powietrze”) → RKO.</li><li><b>30 uciśnięć</b> na środku klatki: głębokość <b>5–6 cm</b>, tempo <b>100–120/min</b>, pozwól klatce wrócić.</li><li>Jeśli umiesz: <b>2 oddechy</b> (tyle, by klatka zaczęła się unosić) → dalej <b>30 : 2</b>. Jeśli nie – same uciśnięcia bez przerw.</li><li><b>AED</b> – włącz i słuchaj poleceń, gdy tylko dotrze.</li></ol></div>
<div class="b blue"><h2>🧒 Dziecko / 👶 niemowlę nie reaguje</h2><ol><li>Zawołaj pomoc, <b>dzwoń 112</b> na głośniku.</li><li><b>Udrożnij drogi oddechowe</b> (niemowlę: głowa w pozycji neutralnej).</li><li><b>Oddech</b> do 10 s. Nie oddycha normalnie → </li><li><b>5 oddechów ratowniczych</b> (niemowlę: usta na usta i nos; dziecko: usta-usta).</li><li><b>Uciśnięcia</b> na dolnej połowie mostka, na <b>1/3 głębokości klatki</b> (niemowlę ok. 4 cm, dziecko ok. 5 cm), <b>100–120/min</b>.<br>Niemowlę: <b>dwa kciuki, dłonie obejmują klatkę</b>. Dziecko: nasada jednej lub dwóch dłoni.</li><li>Dalej <b>30 : 2</b> (osoby przeszkolone w pediatrii: 15 : 2).</li><li><b>AED</b> jak najszybciej.</li></ol></div>
<div class="b or"><h2>🫁 Zadławienie (przytomny)</h2><ol><li>„Czy się dławisz?” – <b>zachęcaj do kaszlu</b>.</li><li>Kaszel nieskuteczny → <b>do 5 uderzeń między łopatki</b> (pochyl do przodu).</li><li>Dalej się dławi → <b>do 5 uciśnięć nadbrzusza</b>.<br><b>Niemowlę:</b> 5 uderzeń w plecy + <b>5 uciśnięć klatki</b> (NIE nadbrzusza).</li><li>Nie pomaga → <b>112</b> i powtarzaj 5 + 5.</li><li>Traci przytomność → <b>zacznij RKO</b>.</li></ol></div>
<div class="b green"><h2>🛌 Nieprzytomny, ale oddycha</h2><ol><li>Ułóż w <b>pozycji bocznej</b>.</li><li>Dzwoń <b>112</b>.</li><li>Sprawdzaj oddech co chwilę – jeśli przestanie oddychać normalnie → <b>RKO</b>.</li></ol><h2 style="margin-top:10px">🩸 Silne krwawienie</h2><ol><li><b>112</b>, mocno <b>uciśnij ranę</b> bezpośrednio.</li><li>Opatrunek uciskowy. Krwawienie z kończyny zagrażające życiu i ucisk nie pomaga → <b>opaska uciskowa</b> 5–7 cm nad raną (nie na stawie), zapisz godzinę.</li></ol></div>
</div>
<div class="foot">Źródło: European Resuscitation Council Guidelines 2025 (Adult BLS, Paediatric Life Support, First Aid). Numer alarmowy w Polsce: 112 (Pogotowie także 999). Adres domu: ______________________________</div>`, 'Plakat RKO');
}
function posterKids() {
  const k = (c, e, t, p) => `<div class="k" style="border-color:${c}"><div class="e">${e}</div><h2>${t}</h2>${p.map(x => `<p>${x}</p>`).join('')}</div>`;
  printHtml(`<!doctype html><meta charset="utf-8"><title>Plakat – co robić, gdy…</title><style>${POSTER_CSS}.g{grid-template-columns:1fr 1fr 1fr}</style>
<h1 style="text-align:center">🦸 Mały ratownik – co robić, gdy…</h1><div class="sub" style="text-align:center">Zawsze najpierw: <b>zawołaj dorosłego!</b> Gdy nikogo nie ma – <b>dzwoń 112</b>.</div>
<div class="g">
${k('#dc2626', '📞', 'Ktoś się nie budzi', ['Zawołaj głośno, lekko potrząśnij za ramię.', 'Nie odpowiada? <b>Dzwoń 112</b>.', 'Powiedz: <b>kto, co się stało, gdzie jesteś</b>.', 'Nie rozłączaj się – pani/pan powie, co robić.'])}
${k('#ea580c', '🔥💧', 'Oparzenie', ['Polewaj <b>chłodną wodą z kranu 20 minut</b>.', 'Bez lodu, masła i kremów!', 'Pokaż dorosłemu.'])}
${k('#b91c1c', '🩸✋', 'Rana i krew', ['Przyciśnij ranę <b>czystym gazikiem</b> albo ręcznikiem.', 'Trzymaj mocno.', 'Leci dużo krwi? <b>Zawołaj dorosłego albo dzwoń 112</b>.'])}
${k('#db2777', '👃', 'Krew z nosa', ['Usiądź i <b>pochyl głowę do przodu</b> (nie do tyłu!).', '<b>Ściśnij miękką część nosa</b> i trzymaj ok. 10 minut.', 'Oddychaj buzią.'])}
${k('#7c3aed', '😮‍💨', 'Ktoś się dławi', ['Mów: <b>„Kaszl mocno!”</b>', 'Nie może kaszleć ani mówić? <b>Szybko zawołaj dorosłego</b> albo <b>112</b>.', 'Nie wkładaj palców do buzi.'])}
${k('#0891b2', '🤕', 'Uderzenie w głowę', ['Usiądź spokojnie, przyłóż <b>coś zimnego w ściereczce</b>.', 'Boli bardzo, wymiotujesz, kręci się w głowie? <b>Powiedz dorosłemu od razu</b>.'])}
${k('#16a34a', '🐝🕷️', 'Ukąszenie, kleszcz', ['Pokaż dorosłemu.', 'Puchnie buzia, trudno oddychać? <b>112</b>.', 'Kleszcza wyjmuje dorosły.'])}
${k('#ca8a04', '🧪💊', 'Coś połknął / wypił', ['Np. leki, chemię, baterię.', '<b>Od razu powiedz dorosłemu</b>.', 'Zabierz opakowanie do pokazania.'])}
${k('#2563eb', '🏠', 'Mój adres', ['Ulica: ________________', 'Miasto: _______________', 'Tel. mamy/taty: ____________'])}
</div><div class="foot" style="text-align:center">Zgodne z wytycznymi Europejskiej Rady Resuscytacji (ERC) 2025 – pierwsza pomoc. Powieś przy lodówce 🙂</div>`, 'Plakat dla dzieci');
}
function posterDlg() { sheet(`<h2>🖨 Plakaty do powieszenia</h2><p class="mut">W nagłej sytuacji trudno czytać z telefonu – wydrukuj i powieś np. na lodówce.</p><div class="list"><div class="it" onclick="closeSheet();posterRKO()"><span style="font-size:26px">🆘</span><div class="grow"><b>RKO dorośli i dzieci + zadławienie</b><div class="mut">wytyczne ERC 2025</div></div></div><div class="it" onclick="closeSheet();posterKids()"><span style="font-size:26px">🦸</span><div class="grow"><b>„Mały ratownik” – dla dzieci</b><div class="mut">rysunkowo: oparzenie, krew z nosa, rana, 112…</div></div></div></div><div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button></div>`); }
{ const ice0 = PAGES.icefam.r; PAGES.icefam.r = () => ice0() + `<button class="b" style="width:100%" onclick="posterDlg()">🖨 Plakaty: RKO i „Mały ratownik”</button>`; }

// ---------- przypisywanie do sklepu stuknięciem + mniejsze wiersze ----------
let shopAs = null;   // null = zwykły tryb; nazwa sklepu = stuknięcie produktu przypisuje go do sklepu
document.head.insertAdjacentHTML('beforeend', `<style>.sitem{padding:9px 12px!important;margin-bottom:6px;border-radius:16px}.sitem .nm{font-size:15px}.sitem .meta{margin-top:2px;font-size:12px}.sitem .ck.rnd{width:26px;height:26px}
.asg .sitem{outline:2px dashed var(--pri);outline-offset:-3px}.asbar{background:color-mix(in srgb,var(--pri) 18%,transparent);border-radius:14px;padding:8px 10px;margin-bottom:8px}</style>`);
{ const vs1 = vShop; vShop = function () {
  let h = vs1.apply(this, arguments);
  const bar = shopAs == null ? `<button class="chip" onclick="shopAs='';render()">🏷 Przypisz do sklepu</button>`
    : `</div><div class="asbar"><div class="rowb" style="margin-bottom:6px"><b>🏷 Wybierz sklep i stukaj produkty</b><button class="b pri sm" onclick="shopAs=null;render()">✓ Zakończ</button></div><div class="chips" style="margin:0">${shopList().map(s => `<button class="chip${s === shopAs ? ' on' : ''}" onclick="shopAs=${esc(JSON.stringify(s))};render()">${esc(s)}</button>`).join('')}<button class="chip" onclick="shopAs=null;render()">✓ Gotowe</button></div>${shopAs ? `<button class="b pri" style="width:100%;margin-top:8px" onclick="shopMic()">🎤 Dyktuj do: ${esc(shopAs)}</button>` : ''}${shopAs ? `<div class="mut" style="font-size:12.5px;margin-top:6px">Stuknięcie: dodaj do <b>${esc(shopAs)}</b> (ponowne – usuń ze sklepu)</div>` : ''}`;
  h = h.replace('<button class="chip" onclick="kdrDlg()">', bar + (shopAs == null ? '' : '<div class="chips" style="display:none">') + '<button class="chip" onclick="kdrDlg()">');
  return shopAs ? h.replace(/class="card list(?=[ "])/, 'class="card list asg') : h;
}; }
document.addEventListener('click', e => {
  if (!shopAs) return; const r = e.target.closest('.asg .sitem[data-id]'); if (!r) return;
  e.preventDefault(); e.stopPropagation();
  const x = byId('shop', r.dataset.id); if (!x) return;
  x.shop = (x.shop || '') === shopAs ? '' : shopAs; put('shop', x); render();
}, true);

// ---------- Moje sklepy: zapamiętane miejsca (np. „Lidl – Wojska Polskiego”), wykrywanie po lokalizacji ----------
let geo = null, geoT = 0, curBr = null, geoAsk = 0, brTick = {};
const brs = () => fam().branches || [];
const gDist = (a, b) => { const R = 6371e3, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng), h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function getPos(cb, force) {
  if (!navigator.geolocation) return cb(null);
  if (!force && geo && Date.now() - geoT < 12e4) return cb(geo);
  navigator.geolocation.getCurrentPosition(p => { geo = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; geoT = Date.now(); cb(geo); }, () => cb(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 });
}
function nearBr(g) { if (!g) return null; let best = null, bd = 1e9; brs().forEach(b => { const d = gDist(g, b); if (d < bd) { bd = d; best = b; } }); return best && bd <= Math.max(150, Math.min(g.acc || 0, 300)) ? best : null; }
function geoCheck(force) {
  if (fam().geoOff) return;
  getPos(g => { const b = nearBr(g), was = curBr; curBr = b ? b.id : null;
    if (b && was !== b.id) { shopF = b.shop; render(); toast('📍 Jesteś w: ' + b.name); } else if (!b && was) render(); }, force);
}
function brName(b) {   // nazwa ulicy z OpenStreetMap (bez klucza); gdy brak sieci – zostaje nazwa sklepu
  fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=17&accept-language=pl&lat=${b.lat}&lon=${b.lng}`).then(r => r.json()).then(j => { const a = j.address || {}, st = a.road || a.pedestrian || a.suburb || a.city || a.town || a.village; if (!st) return; const f = fam(), x = (f.branches || []).find(y => y.id === b.id); if (x && x.name === x.shop) { x.name = x.shop + ' – ' + st; put('family', f); render(); } }).catch(() => { });
}
function brAdd(shop, g) { const f = fam(), b = { id: 'b' + Date.now().toString(36), shop, name: shop, lat: +g.lat.toFixed(6), lng: +g.lng.toFixed(6) }; (f.branches = f.branches || []).push(b); put('family', f); curBr = b.id; brName(b); return b; }
// sam zapamiętuje sklep: 2 odhaczenia z tego samego sklepu w ciągu 15 min, w tym samym miejscu, przy wybranym filtrze tego sklepu
function brAuto(x) {
  if (fam().geoOff || !geo || Date.now() - geoT > 9e5 || shopF !== x.shop || nearBr(geo)) return;
  const k = x.shop, t = brTick[k]; if (t && Date.now() - t.t < 9e5 && gDist(t.g, geo) < 120) { delete brTick[k]; const b = brAdd(k, geo); toast('📍 Zapamiętano sklep: ' + b.name); } else brTick[k] = { t: Date.now(), g: geo };
}
function brDlg() {
  const f = fam(), B = brs(), g = geo;
  const by = {}; B.forEach(b => (by[b.shop] = by[b.shop] || []).push(b));
  sheet(`<h2>📍 Moje sklepy</h2><p class="mut" style="font-size:13px">Aplikacja zapamiętuje konkretne sklepy (np. „Lidl – Wojska Polskiego”). Gdy otworzysz zakupy w pobliżu (do ok. 150 m), sama wybierze sklep i ułoży listę według kolejności działów w tym sklepie. Nowy sklep zapamiętuje się sam po 2 odhaczeniach przy wybranym filtrze sklepu – albo dodaj go przyciskiem.</p>
  <div class="list">${Object.keys(by).sort().map(sh => `<div class="grp">${esc(sh)}</div>` + by[sh].map(b => `<div class="it" style="padding:7px 2px"><div class="grow"><b>${esc(b.name)}</b>${b.id === curBr ? ' <span class="tag">tu jesteś</span>' : ''}<div class="mut" style="font-size:12px">${g ? Math.round(gDist(g, b)) < 1000 ? Math.round(gDist(g, b)) + ' m stąd' : (gDist(g, b) / 1000).toFixed(1).replace('.', ',') + ' km stąd' : ''}${(f.aisles || {})['b:' + b.id] ? ' · ma własną kolejność działów' : ''}</div></div><button class="b sm" onclick="brRen('${b.id}')">✏️</button><button class="b sm" onclick="brDel('${b.id}')">🗑</button></div>`).join('')).join('') || '<div class="mut">Jeszcze brak – zapamiętają się podczas zakupów.</div>'}</div>
  <div class="lab" style="margin-top:10px">Jestem teraz w sklepie:</div><div class="row" style="gap:8px"><select id="brS" style="flex:1">${opt(shopList(), shopF !== '*' ? shopF : '')}</select><button class="b pri" id="brH">📍 Zapamiętaj tutaj</button></div>
  <div class="lab" style="margin-top:10px">Sklepy na liście</div><div class="chips">${shopList().map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div><div class="row" style="gap:8px"><input id="brN" placeholder="Dodaj sklep, np. Action" style="flex:1"><button class="b" id="brNA">＋</button></div>
  <label class="row" style="margin-top:10px"><input type="checkbox" id="brOff"${f.geoOff ? ' checked' : ''}> Nie używaj lokalizacji</label>
  <div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button></div>`);
  $('#brH').onclick = () => { $('#brH').textContent = '⏳'; getPos(p => { if (!p) { toast('Brak lokalizacji – włącz GPS i zezwól aplikacji'); $('#brH').textContent = '📍 Zapamiętaj tutaj'; return; } const n = nearBr(p); if (n && n.shop === $('#brS').value) { toast('Ten sklep już jest: ' + n.name); curBr = n.id; } else { brAdd($('#brS').value, p); shopF = $('#brS').value; toast('Zapamiętano'); } closeSheet(); render(); }, true); };
  $('#brNA').onclick = () => { const n = $('#brN').value.trim(); if (!n) return; const h = live('shops').find(s => s.name === n); if (h) { h.hide = 0; put('shops', h); } else put('shops', { name: n, o: Date.now() }); brDlg(); };
  $('#brOff').onchange = () => { const x = fam(); x.geoOff = $('#brOff').checked ? 1 : 0; put('family', x); if (x.geoOff) curBr = null; render(); };
}
function brRen(id) { const f = fam(), b = (f.branches || []).find(x => x.id === id); if (!b) return; const n = prompt('Nazwa sklepu', b.name); if (n && n.trim()) { b.name = n.trim(); put('family', f); } brDlg(); }
function brDel(id) { if (!confirm('Usunąć ten sklep (i jego kolejność działów)?')) return; const f = fam(); f.branches = (f.branches || []).filter(x => x.id !== id); if (f.aisles) delete f.aisles['b:' + id]; if (curBr === id) curBr = null; put('family', f); brDlg(); }
{ const vs2 = vShop; vShop = function () { if (!fam().geoOff && Date.now() - geoAsk > 12e4) { geoAsk = Date.now(); setTimeout(() => geoCheck(), 300); } return vs2.apply(this, arguments); }; }

// ---------- wyjazdy: nasze walizki (litry lub wymiary) i paliwo ----------
const bags = () => (fam().bags || []).slice().sort((a, b) => a.l - b.l);
const bagL = v => { const m = String(v || '').replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/); return m ? Math.round(m[1] * m[2] * m[3] / 1000) : Math.round(+String(v).replace(',', '.').replace(/[^\d.]/g, '') || 0); };
{ const bf0 = bagFor; bagFor = function (l) { const B = bags(); if (!B.length || l <= 0) return bf0(l); const b = B.find(x => x.l >= l); return b ? esc(b.name) + ' (' + b.l + ' l)' : bf0(l) + ' <span class="mut">(większa niż Twoje)</span>'; }; }
function bagBest(need) {   // najmniejszy zestaw naszych walizek, który pomieści całość
  const B = bags().slice(0, 12); let best = null;
  for (let m = 1; m < 1 << B.length; m++) { let s = 0, n = 0; B.forEach((b, i) => { if (m & 1 << i) { s += b.l; n++; } }); if (s >= need && (!best || s < best.s || (s === best.s && n < best.n))) best = { m, s, n }; }
  return best ? B.filter((b, i) => best.m & 1 << i).map(b => b.id) : B.map(b => b.id);
}
function bagsDlg(tid) {
  const B = bags();
  sheet(`<h2>🧳 Nasze walizki i torby</h2><p class="mut" style="font-size:13px">Wpisz pojemność w litrach (np. 60) albo wymiary w cm (np. 55×40×20 → 44 l). Aplikacja dobierze walizki do listy pakowania.</p>
  <div class="list">${B.map(b => `<div class="it" style="padding:7px 2px"><div class="grow"><b>${esc(b.name)}</b><div class="mut" style="font-size:12px">${b.l} l${b.dim ? ' · ' + esc(b.dim) + ' cm' : ''}</div></div><button class="b sm" onclick="bagDel('${b.id}','${tid || ''}')">🗑</button></div>`).join('') || '<div class="mut">Brak – dodaj poniżej.</div>'}</div>
  <div class="row" style="gap:6px;margin-top:8px"><input id="bgN" placeholder="Nazwa, np. Duża czerwona" style="flex:2"><input id="bgV" placeholder="l lub 55×40×20" style="flex:1.4"><button class="b pri" id="bgA">＋</button></div>
  <div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet();render()">Zamknij</button></div>`);
  $('#bgA').onclick = () => { const n = $('#bgN').value.trim(), v = $('#bgV').value.trim(), l = bagL(v); if (!n || !l) { toast('Podaj nazwę i litry albo wymiary'); return; } const f = fam(); (f.bags = f.bags || []).push({ id: 'g' + Date.now().toString(36), name: n, l, dim: /[x×*]/.test(v) ? v.replace(/\s+/g, '') : '' }); put('family', f); bagsDlg(tid); };
}
function bagDel(id, tid) { const f = fam(); f.bags = (f.bags || []).filter(b => b.id !== id); put('family', f); bagsDlg(tid); }
function bagTog(tid, bid) { const t = byId('trips', tid); t.bags = t.bags || []; t.bags = t.bags.includes(bid) ? t.bags.filter(x => x !== bid) : t.bags.concat(bid); put('trips', t); render(); }
function bagAuto(tid) { const t = byId('trips', tid); t.bags = bagBest(packLiters(t.items || [])); put('trips', t); render(); }
const car = () => Object.assign({ name: 'Auto', l100: 7, price: 6.2 }, fam().car || {});
function fuelDlg(tid) {
  const t = byId('trips', tid), c = car();
  form('⛽ Paliwo – ' + t.name, [{ k: 'km', l: 'Odległość w jedną stronę (km)', t: 'number' }, { k: 'rt', l: 'Tam i z powrotem', t: 'chk' }, { k: 'extra', l: 'Dodatkowe km na miejscu (wycieczki)', t: 'number' },
    { k: 'l100', l: 'Spalanie (l/100 km)' + (fam().car ? '' : ' – zapamiętam dla auta'), t: 'number' }, { k: 'price', l: 'Cena paliwa (zł/l)', t: 'number' }],
    { km: t.km || '', rt: t.rt == null ? 1 : t.rt, extra: t.extra || '', l100: t.l100 || c.l100, price: t.price || c.price },
    v => { Object.assign(t, { km: v.km, rt: v.rt ? 1 : 0, extra: v.extra, l100: v.l100, price: v.price }); put('trips', t); const f = fam(); f.car = Object.assign(car(), { l100: +v.l100 || c.l100, price: +v.price || c.price }); put('family', f); });
}
function fuelCalc(t) { const c = car(), km = (+t.km || 0) * (t.rt == null || t.rt ? 2 : 1) + (+t.extra || 0), l100 = +t.l100 || c.l100, pr = +t.price || c.price, l = km * l100 / 100; return { km, l: Math.round(l * 10) / 10, zl: Math.round(l * pr), l100, pr }; }
{ const pt0 = pTrip; pTrip = function (id) {
  const h = pt0.apply(this, arguments), t = byId('trips', id); if (!t || t.del) return h;
  const need = packLiters(t.items || []), B = bags(), sel = (t.bags || []).filter(x => B.some(b => b.id === x)), cap = B.filter(b => sel.includes(b.id)).reduce((a, b) => a + b.l, 0);
  let c = `<div class="card"><div class="row"><h3 class="grow" style="margin:0">🧳 Bagaże</h3><button class="b sm" onclick="bagsDlg('${id}')">Nasze walizki</button></div>`;
  if (!B.length) c += `<div class="mut" style="margin-top:6px">Dodaj swoje walizki (litry albo wymiary w cm) – dobiorę, które zabrać na ~${need} l rzeczy.</div>`;
  else c += `<div class="chips" style="margin-top:8px">${B.map(b => `<button class="chip${sel.includes(b.id) ? ' on' : ''}" onclick="bagTog('${id}','${b.id}')">${esc(b.name)} ${b.l} l</button>`).join('')}</div>
    <div style="margin-top:4px">Potrzeba ok. <b>${need} l</b> · zabieramy <b>${cap} l</b> ${sel.length ? (cap >= need ? '✅ zmieści się' : `<span style="color:var(--bad)">⚠️ brakuje ok. ${need - cap} l</span>`) : ''}</div>
    <div class="btns"><button class="b" onclick="bagAuto('${id}')">✨ Dobierz walizki</button></div>`;
  c += `</div>`;
  const F = fuelCalc(t);
  c += `<div class="card" onclick="fuelDlg('${id}')" style="cursor:pointer"><div class="row"><h3 class="grow" style="margin:0">⛽ Paliwo</h3><span class="mut">✏️</span></div>${t.km ? `<div style="margin-top:6px"><b>${F.km} km</b> · ${fmtN(F.l)} l (${fmtN(F.l100)} l/100) · <b>ok. ${F.zl} zł</b> <span class="mut">przy ${fmtN(F.pr)} zł/l</span></div>` : '<div class="mut" style="margin-top:6px">Wpisz odległość – policzę litry i koszt paliwa.</div>'}</div>`;
  const i = h.indexOf('<div class="chips">'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
}; }
