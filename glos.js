'use strict';
// Apteczka: dodawanie leku głosem, braki w opisach, uzupełnianie przez Gemini; archiwum sklepu.

// ---------- rozpoznanie dyktowanego zdania ----------
const GL_MIES = ['stycz', 'lut', 'mar', 'kwie', 'maj', 'czerw', 'lip', 'sierp', 'wrze', 'paźdz', 'listop', 'grud'];
function glParse(t) {
  let s = ' ' + String(t || '').replace(/\s+/g, ' ').trim() + ' ';
  const out = { name: '', exp: '', n: '', unit: '', where: '', qty: '' };
  const cut = re => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };
  const nr = { 1: 1, 2: 2, 3: 3, jeden: 1, jedynka: 1, pierwsza: 1, pierwszej: 1, dwa: 2, dwójka: 2, druga: 2, drugiej: 2, trzy: 3, trójka: 3, trzecia: 3, trzeciej: 3 };
  let m = cut(/(?:w |we )?szufla\w* (?:numer |nr )?(\d|jeden|jedynka|pierwsz\w+|dwa|dwójka|drug\w+|trzy|trójka|trzec\w+)(?=[ ,.])/i);
  if (m && nr[m[1].toLowerCase()]) out.where = 'Szuflada ' + nr[m[1].toLowerCase()];
  else for (const p of kitPlaces().slice().sort((a, b) => b.length - a.length)) {
    const stem = p.toLowerCase().split(' ').map(w => w.slice(0, Math.max(4, w.length - 2))).join('\\p{L}* ');
    if (cut(new RegExp('(?:w |we |na )?(?<!\\p{L})' + stem.replace(/[()]/g, '') + '\\p{L}*', 'iu'))) { out.where = p; break; }
  }
  if (cut(/(?<!\p{L})(pełn[eyay]\p{L}*|całe?|cała|nowe opakowanie)(?!\p{L})/iu)) out.qty = 'pełne';
  else if (cut(/(?<!\p{L})(połow[ay]|pół opakowania)(?!\p{L})/iu)) out.qty = 'połowa';
  else if (cut(/(?<!\p{L})(mało|końcówk\p{L}*|resztk\p{L}*|prawie pust\p{L}*)(?!\p{L})/iu)) out.qty = 'mało';
  const lead = '(?:(?:data )?(?:ważn\\p{L}*|termin\\p{L}*)(?: ważności)?(?: do)? )?';
  if ((m = cut(new RegExp(lead + '(\\d{1,2})? ?(' + GL_MIES.join('|') + ')\\p{L}* (20\\d\\d)', 'iu')))) {
    const mm = String(GL_MIES.indexOf(m[2].toLowerCase()) + 1).padStart(2, '0');
    out.exp = invParseDate((m[1] ? m[1].padStart(2, '0') + '.' : '') + mm + '.' + m[3]);
  } else if ((m = cut(new RegExp(lead + '((?:\\d{1,2}[./ -])?\\d{1,2}[./ -]20\\d\\d)', 'iu')))) out.exp = invParseDate(m[1].replace(/[ -]/g, '.'));
  if ((m = cut(/(?:zawart\p{L}* |zawiera |zostało |jest )?(\d+(?:[.,]\d+)?) ?(ml|mililitr\p{L}*|tablet\p{L}*|tabl\.?|kapsuł\p{L}*|saszet\p{L}*|ampuł\p{L}*|czopk\p{L}*|sztuk\p{L}*|szt\.?|opakowa\p{L}*|gram\p{L}*)(?![\p{L}\/])/iu))) {
    const u = m[2].toLowerCase(); out.n = +m[1].replace(',', '.');
    out.unit = /^m/.test(u) ? 'ml' : /^tab/.test(u) ? 'tabl.' : /^kap/.test(u) ? 'kaps.' : /^sasz/.test(u) ? 'saszetki' : /^amp/.test(u) ? 'amp.' : /^czop/.test(u) ? 'czopki' : /^op/.test(u) ? 'op.' : /^g/.test(u) ? 'g' : 'szt.';
  }
  s = s.replace(/(?<!\p{L})(zawartość|leży|znajduje się|lek jest|jest|opakowanie)(?!\p{L})/giu, ' ').replace(/[,;]+/g, ' ').replace(/\s+/g, ' ').replace(/[ .]+$/, '').trim();
  out.name = s.charAt(0).toUpperCase() + s.slice(1);
  return out;
}

// ---------- 🎤 dodaj lek: zdjęcie → dyktowanie → zapis ----------
async function glAdd() {
  let im = null, big = '';
  try {
    const fs = await pickFiles('image/*', false, true);
    if (fs.length) {
      im = await imgPrep(fs[0]);
      const i = new Image(); await new Promise(r => { i.onload = r; i.src = im.full; });
      const c = document.createElement('canvas'), k = Math.min(1, 900 / Math.max(i.width, i.height)); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); big = c.toDataURL('image/jpeg', 0.7);
    }
  } catch (e) { toast('Nie udało się wczytać zdjęcia'); }
  const sel = (id, L, v) => `<select id="${id}">${L.map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x || '—')}</option>`).join('')}</select>`;
  const place = kitWhereF || S.lastDrawer || kitPlaces()[0];
  sheet(`<h2>🎤 Nowy lek</h2>${big ? `<img src="${big}" alt="" style="width:100%;max-height:170px;object-fit:contain;border-radius:12px">` : ''}
  <p class="mut" style="margin:8px 0 4px">Powiedz np. „Apap dla dzieci 100 ml, ważny do maja 2027, szuflada 2, pełny”.</p>
  <div class="row"><textarea id="glT" rows="2" class="grow"></textarea><button class="b pri" id="glM" style="font-size:24px;padding:12px 16px">🎤</button></div>
  <label>Nazwa<input id="glN"></label>
  <div class="grid2"><label>Ważny do<input id="glE" type="date"></label><label>Gdzie leży${sel('glW', kitPlaces(), place)}</label>
  <label>Zawartość<input id="glQ" type="number" inputmode="decimal" step="any"></label><label>Jednostka${sel('glU', KIT_UNITS, 'op.')}</label></div>
  <label>Ile zostało${sel('glF', [''].concat(STQ), '')}</label>
  <div class="btns" style="margin-top:12px"><button class="b" onclick="closeSheet()">Anuluj</button><span style="flex:1"></span><button class="b" id="glOk">Zapisz</button><button class="b pri" id="glNext">Zapisz i kolejne 📷</button></div>`);
  const fill = () => {
    const p = glParse($('#glT').value); if (!$('#glT').value.trim()) return;
    $('#glN').value = p.name; if (p.exp) $('#glE').value = p.exp; if (p.where) $('#glW').value = p.where;
    if (p.n !== '') { $('#glQ').value = p.n; $('#glU').value = p.unit; } if (p.qty) $('#glF').value = p.qty;
  };
  $('#glT').oninput = fill;
  let last = ''; const tm = setInterval(() => { const e = $('#glT'); if (!e) return clearInterval(tm); if (e.value !== last) { last = e.value; fill(); } }, 500);
  $('#glM').onclick = () => dictate($('#glT'));
  const save = () => {
    const name = $('#glN').value.trim(); if (!name) { toast('Podaj nazwę (powiedz albo wpisz)'); return false; }
    const q = $('#glQ').value, where = $('#glW').value;
    const r = put('stock', { cat: 'Leki', name, where, exp: $('#glE').value, n: q === '' ? '' : +q, unit: $('#glU').value, qty: $('#glF').value, min: 0 });
    if (im) { const x = { id: uid(), where, txt: $('#glT').value.trim() || name, th: im.th, t: Date.now(), sid: r.id }; blobSet('inv' + x.id, big); invLoad().push(x); invSave(); }
    S.lastDrawer = where; saveAll(); closeSheet(); render(); toast('💊 W apteczce: ' + name); return true;
  };
  $('#glOk').onclick = save;
  $('#glNext').onclick = () => { if (save()) glAdd(); };
  setTimeout(() => $('#glM') && $('#glM').click(), 300);
}

// ---------- braki w opisach ----------
function glLack(s) {
  const L = [];
  if (!(s.where || '').trim()) L.push('miejsce');
  if (!s.exp && !s.expOk) L.push('data ważności');
  if ((s.n === '' || s.n == null) && !s.qty) L.push('ilość');
  if (kitCat(s) === 'Leki' && !s.use) L.push('na co');
  return L;
}
const glLacking = () => live('stock').filter(s => glLack(s).length).sort((a, b) => a.name.localeCompare(b.name, 'pl'));
function glList() {
  const L = glLacking();
  sheet(`<h2>📝 Do uzupełnienia opisy (${L.length})</h2>
  <button class="b pri" style="width:100%" id="glG">✨ Uzupełnij „na co” z Gemini</button>
  <p class="mut" style="font-size:12px">Datę ważności, ilość i miejsce znasz tylko Ty – stuknij lek i uzupełnij.</p>
  <div class="list">${L.map(s => `<div class="it" onclick="closeSheet();stockEdit('${s.id}')"><div class="grow"><b>${esc(s.name)}</b><div class="mut">brakuje: ${esc(glLack(s).join(', '))}</div></div>›</div>`).join('') || '<div class="empty">Wszystko opisane 🎉</div>'}</div>`);
  $('#glG').onclick = glGemini;
}
function glPrompt(L) {
  return 'Jesteś pomocnikiem farmaceutycznym. Dla każdej pozycji z apteczki podaj krótko, na co się ją stosuje. Jeśli nie masz pewności, co to za produkt, pomiń go – nie zgaduj. Nie podawaj dawkowania.\n'
    + 'Odpowiedz TYLKO liniami w formacie:\nkod;na co (jedno zdanie, bez średników);grupa;dostępność\nGrupa – jedna z: ' + KIT_GRP.join(', ') + '. Dostępność – Rx, OTC albo supl.\n\nPozycje (kod;nazwa):\n'
    + L.map(s => s.id + ';' + s.name).join('\n');
}
function glGemini() {
  const L = glLacking().filter(s => glLack(s).includes('na co'));
  if (!L.length) { toast('Wszystkie leki mają już opis „na co”'); return; }
  const P = glPrompt(L.slice(0, 60));
  sheet(`<h2>✨ Gemini (${Math.min(60, L.length)} z ${L.length})</h2>
  <p class="mut">1. Skopiuj i wklej w Gemini. 2. Jego odpowiedź wklej niżej i stuknij „Wczytaj”.</p>
  <textarea id="glP" rows="4" readonly>${esc(P)}</textarea><div class="btns"><button class="b pri" id="glC">📋 Kopiuj</button><button class="b" id="glS">📤 Wyślij do…</button></div>
  <textarea id="glA" rows="6" placeholder="Tu wklej odpowiedź Gemini"></textarea><div class="btns"><button class="b" onclick="closeSheet()">Zamknij</button><span style="flex:1"></span><button class="b pri" id="glI">Wczytaj</button></div>`);
  $('#glC').onclick = () => { const e = $('#glP'); e.focus(); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } if (!ok && navigator.clipboard) navigator.clipboard.writeText(P).catch(() => { }); toast('Skopiowano'); };
  $('#glS').onclick = () => shareText('Apteczka – uzupełnij', P);
  $('#glI').onclick = () => { const n = glImport($('#glA').value); if (!n) { toast('Nie znalazłem pasujących linii'); return; } closeSheet(); render(); toast('✨ Uzupełniono: ' + n + '. Sprawdź z ulotką.'); };
}
function glImport(text) {
  let n = 0;
  String(text || '').split('\n').forEach(line => {
    const c = line.replace(/^[\s|*`\-]+/, '').split(';').map(x => x.replace(/[*`]/g, '').trim());
    const s = c[0] && live('stock').find(x => x.id === c[0]); if (!s || !c[1] || s.use) return;
    s.use = c[1];
    if (!s.grp && KIT_GRP.includes(c[2])) s.grp = c[2];
    if (!s.rx && ['Rx', 'OTC', 'supl.'].includes(c[3])) s.rx = c[3];
    s.note = [s.note, 'Opis z Gemini – sprawdź w ulotce.'].filter(Boolean).join(' ');
    put('stock', s); n++;
  });
  return n;
}
{ const p0 = pStock; pStock = function () {
  let h = p0.apply(this, arguments);
  const k = glLacking().length;
  h = h.replace('<button class="b pri" onclick="openP({t:\'inv\'})">', '<button class="b pri" onclick="glAdd()">🎤 Dodaj głosem</button><button class="b pri" onclick="openP({t:\'inv\'})">');
  if (k) h = h.replace('<div class="chips" style="margin-bottom:10px">', `<button class="b" style="width:100%;margin-bottom:10px;text-align:left" onclick="glList()">📝 Bez pełnego opisu: <b>${k}</b> – uzupełnij ›</button><div class="chips" style="margin-bottom:10px">`);
  return h;
}; if (typeof PAGES !== 'undefined' && PAGES.stock) PAGES.stock.r = function () { return pStock.apply(this, arguments); }; }

// ---------- ostatni produkt ze sklepu: płynnie znika do archiwum ----------
{ const t0 = shopTog; shopTog = function (id) {
  const o = byId('shop', id), self = this, args = arguments;
  const last = o && !o.done && !live('shop').some(x => !x.done && x.id !== id && (x.shop || '') === (o.shop || ''));
  if (!last) return t0.apply(self, args);
  const row = document.querySelector('.sitem[data-id="' + id + '"]'); if (!row) return t0.apply(self, args);
  const els = [row], g = row.previousElementSibling; if (g && g.classList.contains('grp')) els.push(g);
  const ck = row.querySelector('.ck'); if (ck) { ck.classList.add('on'); ck.textContent = '✓'; ck.onclick = null; ck.removeAttribute('onclick'); }
  els.forEach(e => { e.style.transition = 'opacity .5s ease,transform .5s ease'; });
  setTimeout(() => els.forEach(e => { e.style.opacity = '0'; e.style.transform = 'translateX(60px)'; }), 120);
  setTimeout(() => { t0.apply(self, args); toast('📦 ' + (o.shop || 'Bez sklepu') + ' → archiwum'); }, 650);
}; }

// ---------- ramka: sprawdź zasoby urządzenia ----------
const HW_AU = { 1: 'słuchawka', 2: 'wbudowany głośnik', 3: 'jack – słuchawki z mikrofonem', 4: 'jack – same słuchawki', 7: 'Bluetooth (rozmowy)', 8: 'Bluetooth (muzyka)', 9: 'HDMI', 11: 'USB audio', 13: 'stacja dokująca', 15: 'wbudowany mikrofon', 22: 'słuchawki USB' };
function hwRows(i) {
  const t = v => v ? '✅ tak' : '❌ nie', au = L => [...new Set(L || [])].map(x => HW_AU[x]).filter(Boolean).join(', ') || 'brak';
  return [['Urządzenie', i.sys], ['Ekran', i.screen], ['RAM', i.ram + ' GB'], ['Pamięć', 'wolne ' + i.free + ' z ' + i.total + ' GB'],
    ['Nośniki', (i.vol || []).join(' · ')], ['Mikrofon zgłoszony przez system', t(i.fMic)], ['Wejścia dźwięku teraz', au(i.in)], ['Wyjścia dźwięku teraz', au(i.out)],
    ['USB: obsługa urządzeń (host)', t(i.fHost)], ['Podłączone po USB', (i.usb || []).join(', ') || 'nic nie widać'], ['Bluetooth', t(i.fBt)], ['Kamera', t(i.fCam)], ['Czujnik światła', t(i.fLight)]];
}
function hwDlg() {
  if (!N || !N.hwInfo) { toast('Dostępne tylko w aplikacji na ramce'); return; }
  let i = {}; try { i = JSON.parse(N.hwInfo()); } catch (e) { }
  const txt = hwRows(i).map(r => r[0] + ': ' + r[1]).join('\n') + (i.err ? '\nBłąd: ' + i.err : '');
  sheet(`<h2>🔍 Zasoby urządzenia</h2>${hwRows(i).map(r => `<div style="display:flex;gap:10px;padding:5px 0;border-bottom:1px solid var(--chip)"><span class="mut" style="flex:0 0 45%">${esc(r[0])}</span><b style="flex:1">${esc(r[1])}</b></div>`).join('')}
  <p class="mut">Podłącz słuchawki albo pendrive i stuknij „Odśwież”.</p><p id="hwM" style="font-weight:700"></p>
  <div class="btns"><button class="b pri" id="hwT">🎤 Test mikrofonu (3 s)</button><button class="b" id="hwR">↻ Odśwież</button><button class="b" id="hwC">📋 Kopiuj</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Zamknij</button></div>`);
  $('#hwR').onclick = hwDlg;
  $('#hwC').onclick = () => shareText('Zasoby urządzenia', txt);
  $('#hwT').onclick = () => {
    $('#hwM').textContent = '🔴 Mów teraz głośno…';
    setTimeout(() => {
      const v = N.micTest(), m = $('#hwM'); if (!m) return;
      m.textContent = v === -1 ? 'Zezwól na mikrofon w okienku i stuknij test jeszcze raz.' : v === -2 ? '❌ System nie pozwala nagrywać – brak działającego mikrofonu.'
        : v > 1500 ? '✅ Mikrofon słyszy (poziom ' + v + ').' : '⚠️ Nagrywa ciszę (poziom ' + v + ') – mikrofon nie działa albo nic nie mówiono.';
    }, 250);
  };
}
