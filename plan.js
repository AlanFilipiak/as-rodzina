'use strict';
/* AS Rodzina – plan.js: zakupy głosem, przesuwanie na liście zakupów, jadłospis tygodnia, zajęcia dzieci (plan dnia) i podwózki. */

// ---------- zakupy głosem ----------
const NUMW_PL = { jeden: 1, jedna: 1, jedno: 1, dwa: 2, dwie: 2, trzy: 3, cztery: 4, pięć: 5, sześć: 6, siedem: 7, osiem: 8, dziewięć: 9, dziesięć: 10, kilka: '' };
// „mleko, masło i dwa chleby oraz 2 litry soku” → [{name:'Mleko'}, {name:'Masło'}, {name:'Chleby', qty:'2'}, {name:'Soku', qty:'2 litry'}]
function parseShopSpeech(t) {
  return String(t || '').split(/\s*(?:,|;|\.|\bi\b|\boraz\b|\bplus\b|\ba także\b)\s*/i).map(x => x.trim()).filter(Boolean).map(p => {
    let qty = '', name = p, m;
    if ((m = name.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|dag|l|litr\w*|opakowa\w*|op\.?|paczk\w*|sztuk\w*|szt\.?|butelk\w*|puszk\w*)?\s+(.+)$/i))) { qty = (m[1] + (m[2] ? ' ' + m[2] : '')).trim(); name = m[3]; }
    else if ((m = name.match(/^([a-ząćęłńóśźż]+)\s+(.+)$/i)) && NUMW_PL[m[1].toLowerCase()] !== undefined) { qty = String(NUMW_PL[m[1].toLowerCase()]); name = m[2]; }
    else if ((m = name.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(kg|g|dag|l|litr\w*|opakowa\w*|op\.?|sztuk\w*|szt\.?)?$/i))) { name = m[1]; qty = (m[2] + (m[3] ? ' ' + m[3] : '')).trim(); }
    name = name.trim(); return { name: name.charAt(0).toUpperCase() + name.slice(1), qty };
  }).filter(x => x.name.length > 1);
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
    const L = parseShopSpeech(t), pm = prodMap(), sel = $('#aShop') && $('#aShop').value; let n = 0;
    L.forEach(x => {
      if (live('shop').some(s => !s.done && s.name.toLowerCase() === x.name.toLowerCase())) return;
      const p = pm[x.name.toLowerCase()] || {}; put('shop', { name: p.name || x.name, qty: x.qty, shop: sel || p.shop || '', cat: p.cat || 'Inne', done: 0 }); n++;
    });
    if (!$('#aName')) go('shop'); else render();
    toast(n ? 'Dopisano: ' + L.map(x => x.name).join(', ') : 'Wszystko już jest na liście');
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
  ${ridesOn() ? `<label>Kto wozi / odbiera<input id="aw" list="dlWho" value="${esc(a.who)}" placeholder="np. Alan, dziadek"><datalist id="dlWho">${[...new Set(live('acts').map(x => x.who).filter(Boolean).concat(S.me ? [S.me] : []))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>` : ''}
  <div class="btns" style="margin-top:12px">${id ? '<button class="b danger" id="ax">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="aok">Zapisz</button></div>`);
  $$('#sheet [data-w]').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#aok').onclick = () => {
    const n = $('#an').value.trim(), days = $$('#sheet [data-w].on').map(b => +b.dataset.w);
    if (!n || !days.length) return toast('Podaj nazwę i dni');
    Object.assign(a, { name: n, child: $('#ac').value, days, time: $('#at').value, place: $('#ap').value.trim(), pack: $('#ak').value.trim() });
    if ($('#aw')) a.who = $('#aw').value.trim();
    put('acts', a); closeSheet(); render(); if (typeof reAlarms === 'function') reAlarms();
  };
  if (id) $('#ax').onclick = () => { del('acts', id); closeSheet(); render(); };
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
  const quick = `<div class="btns" style="margin:0 0 12px"><button class="b" style="flex:1" onclick="shopMic()">🎤 Dopisz do zakupów</button></div>`;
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
#pk{position:fixed;inset:0;background:#0009;z-index:60;display:none;align-items:flex-end;justify-content:center}#pk.on{display:flex}
#pk .p{background:var(--card);color:var(--tx);width:100%;max-width:520px;max-height:78vh;display:flex;flex-direction:column;border-radius:18px 18px 0 0;padding:10px 0 calc(8px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px #0006}
#pk h3{margin:2px 16px 8px;font-size:15px;color:var(--mut);font-weight:700}
#pk input{margin:0 12px 8px;width:auto}
#pk .l{overflow:auto;padding:0 6px}
#pk .o{padding:9px 12px;border-radius:10px;font-size:15px;line-height:1.25;cursor:pointer;display:flex;gap:8px;align-items:center;outline:none}
#pk .o:hover,#pk .o:focus{background:var(--chip)}#pk .o.on{background:color-mix(in srgb,var(--pri) 22%,transparent);font-weight:700}
#pk .o.on:after{content:'✓';margin-left:auto;color:var(--pri)}
#pk .g{padding:10px 12px 4px;font-size:12px;font-weight:800;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.list .it{padding:8px 2px}.tag{padding:1px 6px;font-size:11.5px}
</style>`);
  const pk = document.createElement('div'); pk.id = 'pk'; pk.innerHTML = '<div class="p"><h3></h3><input type="search" placeholder="🔍 Szukaj…"><div class="l"></div></div>';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(pk)); if (document.body) document.body.appendChild(pk);
  let cur = null;
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  const draw = () => {
    const q = norm(pk.querySelector('input').value.trim()); let h = '', last = null;
    [...cur.options].forEach(o => {
      if (o.hidden || o.disabled && !o.value) return;
      const g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '';
      if (q && !norm(o.text + ' ' + g).includes(q)) return;
      if (g !== last) { if (g) h += `<div class="g">${esc(g)}</div>`; last = g; }
      h += `<div class="o${o.value === cur.value ? ' on' : ''}" tabindex="0" data-i="${o.index}">${esc(o.text)}</div>`;
    });
    pk.querySelector('.l').innerHTML = h || '<div class="g">Brak wyników</div>';
  };
  const close = () => { pk.classList.remove('on'); if (cur) try { cur.focus({ preventScroll: true }); } catch (e) { } cur = null; };
  window.pickOpen = sel => {
    cur = sel; const lab = sel.closest('label'), t = lab ? [...lab.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim() : '';
    pk.querySelector('h3').textContent = t || (sel.options[0] && !sel.options[0].value ? sel.options[0].text : 'Wybierz');
    const inp = pk.querySelector('input'); inp.value = ''; inp.style.display = sel.options.length > 10 ? '' : 'none';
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
  const ok = s => s && s.tagName === 'SELECT' && !s.multiple && !s.disabled;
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
function aisleRank(shop, cat) { const a = aisles()[shop || ''], r = a && a[cat || 'Inne']; return r ? r[0] : null; }
shopSort = (a, b) => { const ra = aisleRank(a.shop, a.cat), rb = aisleRank(b.shop, b.cat), ca = CAT_ORDER.indexOf(a.cat || 'Inne'), cb = CAT_ORDER.indexOf(b.cat || 'Inne');
  return ((ra == null ? 100 + ca : ra) - (rb == null ? 100 + cb : rb)) || a.name.localeCompare(b.name, 'pl'); };
function aisleLearn(x) {
  if (!x.shop) return; const now = Date.now();
  const pos = live('shop').filter(y => y.done && y.id !== x.id && (y.shop || '') === x.shop && now - (y.u || 0) < 90 * 6e4).length;
  const f = fam(), A = f.aisles = f.aisles || {}, S = A[x.shop] = A[x.shop] || {}, c = x.cat || 'Inne', r = S[c] || [pos, 0];
  if (r[1] >= 99) return;   // ułożone ręcznie – nie ruszaj
  const n = Math.min(r[1], 9); S[c] = [Math.round((r[0] * n + pos) / (n + 1) * 10) / 10, r[1] + 1]; put('family', f);
}
{ const st0 = shopTog; shopTog = function (id) { const o = byId('shop', id), was = o && o.done; st0.apply(this, arguments); if (o && !was) try { aisleLearn(o); } catch (e) { } }; }
function aisleDlg(shop) {
  const cats = [...new Set(CAT_ORDER.concat(live('shop').map(x => x.cat || 'Inne')))].sort((a, b) => { const ra = aisleRank(shop, a), rb = aisleRank(shop, b); return (ra == null ? 100 + CAT_ORDER.indexOf(a) : ra) - (rb == null ? 100 + CAT_ORDER.indexOf(b) : rb); });
  const draw = () => $('#aiL').innerHTML = cats.map((c, i) => `<div class="it" style="padding:6px 2px"><b class="grow">${i + 1}. ${esc(c)}</b><button class="b sm" data-u="${i}">▲</button><button class="b sm" data-d="${i}">▼</button></div>`).join('');
  sheet(`<h2>Kolejność w sklepie: ${esc(shop)}</h2><p class="mut">Ułóż działy tak, jak idziesz po sklepie. Bez tego aplikacja uczy się sama z kolejności odhaczania.</p><div class="list" id="aiL"></div><div class="btns"><button class="b" id="aiR">Wyczyść (ucz się od nowa)</button><span style="flex:1"></span><button class="b pri" id="aiS">Zapisz</button></div>`);
  draw();
  $('#aiL').onclick = e => { const u = e.target.dataset.u, d = e.target.dataset.d; let i = u != null ? +u : d != null ? +d : -1, j = u != null ? i - 1 : i + 1; if (i < 0 || j < 0 || j >= cats.length) return; [cats[i], cats[j]] = [cats[j], cats[i]]; draw(); };
  $('#aiS').onclick = () => { const f = fam(); f.aisles = f.aisles || {}; f.aisles[shop] = Object.fromEntries(cats.map((c, i) => [c, [i, 99]])); put('family', f); closeSheet(); render(); toast('Zapisano kolejność – ' + shop); };
  $('#aiR').onclick = () => { const f = fam(); if (f.aisles) delete f.aisles[shop]; put('family', f); closeSheet(); render(); };
}

// ---------- Karta Dużej Rodziny – numery pod ręką przy zakupach ----------
function kdrDlg() {
  const f = fam();
  sheet(`<h2>💳 Karta Dużej Rodziny</h2><p class="mut">Pokaż przy kasie. Kartę w telefonie masz też w mObywatelu (mKDR).</p><div id="kdrV">${(f.kdr || '').split('\n').filter(Boolean).map(l => `<div style="font-size:22px;font-weight:800;letter-spacing:.04em;margin:6px 0">${esc(l)}</div>`).join('') || '<div class="mut">Brak numerów – wpisz poniżej.</div>'}</div>
  <label>Numery kart (każda w osobnej linii, np. „Alan: 1234…”)<textarea id="kdrT" rows="4">${esc(f.kdr || '')}</textarea></label><div class="btns"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button><button class="b pri" id="kdrS">Zapisz</button></div>`);
  $('#kdrS').onclick = () => { const g = fam(); g.kdr = $('#kdrT').value.trim(); put('family', g); closeSheet(); toast('Zapisano'); };
}
{ const vs0 = vShop; vShop = function () {
  const h = vs0.apply(this, arguments), bar = `<div class="chips" style="margin:-2px 0 8px"><button class="chip" onclick="kdrDlg()">💳 Karta Dużej Rodziny</button>${shopF !== '*' && shopF ? `<button class="chip" onclick="aisleDlg(${esc(JSON.stringify(shopF))})">↕ Kolejność w sklepie</button>` : ''}</div>`;
  const i = h.indexOf('<div class="chips">'); return i < 0 ? h + bar : h.slice(0, i) + bar + h.slice(i);
}; }
