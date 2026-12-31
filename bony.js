// ---------- Bony ze sklepów (np. Kaufland za Kartę Dużej Rodziny): skan, przypomnienie przy kasie, odhaczanie ----------
(() => {
  if (window.FRAME) return;
  const zl = n => n.toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' zł';
  const val = b => { const m = String(b.val || '').replace(',', '.').match(/^\s*(\d+(?:\.\d+)?)\s*(zł|zl|pln)?\s*$/i); return m ? +m[1] : null; };
  const vTxt = b => { const v = val(b); return v != null ? zl(v) : b.val || 'bon'; };
  const old = b => b.exp && b.exp < today();
  const pend = shop => live('bony').filter(b => !b.used && !old(b) && (!shop || b.shop === shop)).sort((a, b) => (a.exp || '9').localeCompare(b.exp || '9') || (a.dt || '').localeCompare(b.dt || ''));
  const plB = n => n === 1 ? '1 bon' : n + (n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? ' bony' : ' bonów');
  const sum = L => { const s = L.reduce((a, b) => a + (val(b) || 0), 0); return s ? ', razem ' + zl(s) : ''; };
  const idOf = c => 'bon_' + String(c).replace(/[^0-9A-Za-z]/g, '').slice(0, 60);
  window.bonPend = pend;

  // --- odczyt dowolnego kodu ze zdjęcia ---
  // znaki Code 128 aż do STOP (106); suma kontrolna musi się zgadzać, inaczej kodu nie rysujemy
  const c128ok = a => { const e = a.indexOf(106); if (e < 3) return null; const r = a.slice(0, e + 1); let s = r[0]; for (let i = 1; i < e - 1; i++) s += r[i] * i; return s % 103 === r[e - 1] ? r : null; };
  // narysowany kod musi dać się odczytać z powrotem tak samo; gdy nie – przy kasie pokażemy zdjęcie bonu
  const same = async o => { if (o.fmt === 'QR_CODE') return true; const b = bonBits(o); if (!b) return false; const k = document.createElement('canvas'); k.width = (b.length + 40) * 3; k.height = 240; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, 240); x.fillStyle = '#000'; for (let i = 0; i < b.length; i++) if (b[i] === '1') x.fillRect((i + 20) * 3, 30, 3, 180); const r = await bonRead(k.toDataURL(), true); return !!r && r.code === o.code && JSON.stringify(r.raw) === JSON.stringify(o.raw); };
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  window.bonRead = async (src, bare) => {
    if (!window.ZXing) await loadScript('zxing.min.js');
    const Z = window.ZXing, H = new Map([[Z.DecodeHintType.TRY_HARDER, true]]), im = await img(src);
    for (const crop of [1, .6]) for (const size of [1600, 1000, 640]) for (const rot of [0, 90]) {
      const w = im.width * crop, h = im.height * crop, s = Math.min(2, size / Math.max(w, h)), W = Math.round(w * s), Q = Math.round(h * s), c = document.createElement('canvas'); c.width = rot ? Q : W; c.height = rot ? W : Q;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, -W / 2, -Q / 2, W, Q);
      for (const B of [Z.HybridBinarizer, Z.GlobalHistogramBinarizer]) try { const r = new Z.MultiFormatReader(); r.setHints(H); const g = r.decode(new Z.BinaryBitmap(new B(new Z.HTMLCanvasElementLuminanceSource(c)))), f = Z.BarcodeFormat[g.getBarcodeFormat()], t = g.getText(); if (!t) continue;
        const raw = f === 'CODE_128' && g.getRawBytes() ? c128ok([...g.getRawBytes()]) : null, o = { code: t, fmt: f, raw }; if (bare) return o; if (!await same(o)) o.fmt = o.raw = ''; return o; } catch (e) { }
      await new Promise(r => setTimeout(r, 0));
    }
    return null; };

  // --- rysowanie kodu od nowa, ostro i duże (Code 128 dokładnie z tych samych znaków co na bonie) ---
  const C128 = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g).concat('2331112');
  const EA = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' '), PAR = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' '), ITF = '11331 31113 13113 33111 11313 31311 13311 11133 31131 13131'.split(' ');
  const inv = s => s.replace(/./g, c => c === '1' ? '0' : '1'), R = d => inv(EA[d]), G = d => [...R(d)].reverse().join('');
  window.bonBits = b => { const t = b.code; let w = '';
    if (b.fmt === 'CODE_128' && b.raw) w = b.raw.map(v => C128[v]).join('');
    else if ((b.fmt === 'EAN_13' || b.fmt === 'UPC_A') && eanOk(t)) { const s = t.padStart(13, '0'); return '101' + [...s.slice(1, 7)].map((d, i) => PAR[s[0]][i] === 'L' ? EA[d] : G(d)).join('') + '01010' + [...s.slice(7)].map(R).join('') + '101'; }
    else if (b.fmt === 'EAN_8' && eanOk(t)) return '101' + [...t.slice(0, 4)].map(d => EA[d]).join('') + '01010' + [...t.slice(4)].map(R).join('') + '101';
    else if (b.fmt === 'ITF' && /^(\d\d)+$/.test(t)) { w = '1111'; for (let i = 0; i < t.length; i += 2) for (let k = 0; k < 5; k++) w += ITF[t[i]][k] + ITF[t[i + 1]][k]; w += '311'; }
    if (!w) return ''; let o = '', on = 1; for (const c of w) { o += (on ? '1' : '0').repeat(+c); on ^= 1; } return o; };
  const draw = b => { if (b.fmt === 'QR_CODE' && typeof qrcode === 'function') try { const q = qrcode(0, 'M'); q.addData(b.code); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg class="bo-bqr" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path d="${p}"/></svg>`; } catch (e) { }
    const s = bonBits(b); if (!s) return ''; let p = ''; for (let i = 0; i < s.length; i++) if (s[i] === '1') { let j = i; while (s[j] === '1') j++; p += `M${i + 10} 0h${j - i}v60h-${j - i}z`; i = j; }
    return `<svg class="bo-bbr" viewBox="0 0 ${s.length + 20} 60" preserveAspectRatio="none" shape-rendering="crispEdges"><path d="${p}"/></svg>`; };

  // --- skanowanie ---
  let shot = null;
  window.bonScan = async many => {
    const fs = await pickFiles('image/*', !!many, !many); if (!fs || !fs.length) return;
    for (let i = 0; i < fs.length; i++) { sheet(`<h2>🎟️ Czytam kod…</h2><p class="mut">${fs.length > 1 ? 'Zdjęcie ' + (i + 1) + ' z ' + fs.length : 'Kod powinien być ostry i cały w kadrze.'}</p>`);
      let g = null, p = null; try { p = await imgPrep(fs[i]); g = await bonRead(await readURL(fs[i])); } catch (e) { } shot = p; await step(g); } };
  // jeden bon od początku do końca; kończy się, gdy użytkownik zamknie okno
  function step(g) { return new Promise(done => {
    const end = () => { shot = null; closeSheet(); render(); done(); };
    if (!g) { sheet(`<h2>Nie odczytałem kodu</h2><p class="mut">Zrób zdjęcie bliżej, bez cienia, albo przepisz numer spod kodu.</p><input id="bnC" inputmode="numeric" placeholder="numer z bonu"><div class="btns" style="margin-top:12px"><button class="b" id="bnR">📷 Jeszcze raz</button><span style="flex:1"></span><button class="b" id="bnX">Anuluj</button><button class="b pri" id="bnO">Dalej</button></div>`);
      $('#bnR').onclick = () => { end(); bonScan(); }; $('#bnX').onclick = end; $('#bnO').onclick = () => { const c = $('#bnC').value.replace(/\s/g, ''); if (c.length < 4) return toast('Wpisz numer z bonu'); step({ code: c, fmt: eanOk(c) ? c.length === 8 ? 'EAN_8' : 'EAN_13' : '', raw: null }).then(done); }; return; }
    const h = live('bony').find(b => b.code === g.code);
    if (h && h.used) { sheet(`<h2>Ten bon jest już stary</h2><p>${esc(vTxt(h))} · ${esc(h.shop)}<br><span class="mut">Wykorzystany ${esc(fmtD(h.used.slice(0, 10)))}. Nie dodaję go drugi raz.</span></p><div class="btns"><button class="b" id="bnU">Jednak niewykorzystany</button><span style="flex:1"></span><button class="b pri" id="bnX">OK</button></div>`);
      $('#bnX').onclick = end; $('#bnU').onclick = () => { bonUse(h.id, false); end(); }; return; }
    if (h) { sheet(`<h2>Ten bon masz na liście</h2><p>${esc(vTxt(h))} · ${esc(h.shop)}${h.exp ? ' · ważny do ' + esc(fmtD(h.exp)) : ''}</p><button class="b pri" style="width:100%" id="bnU">✓ Wykorzystany, odhacz jako stary</button><div class="btns"><span style="flex:1"></span><button class="b" id="bnX">Zostaw na później</button></div>`);
      $('#bnX').onclick = end; $('#bnU').onclick = () => { bonUse(h.id, true); end(); }; return; }
    edit({ code: g.code, fmt: g.fmt || '', raw: g.raw, shop: 'Kaufland' }, end); }); }
  function edit(b, end) { const neu = !b.id;
    sheet(`<h2>🎟️ ${neu ? 'Nowy bon' : 'Bon'}</h2><p class="mut" style="word-break:break-all">Kod: ${esc(b.code)}</p><label>Wartość<input id="bnV" value="${esc(b.val || '')}" placeholder="np. 5 zł albo 10%"></label><label>Ważny do<input id="bnE" type="date" value="${esc(b.exp || '')}"></label><label>Sklep<select id="bnS">${opt([...new Set([b.shop, ...shopList()])], b.shop)}</select></label><p class="mut" id="bnI">${neu && shot ? 'Czytam wartość i datę ze zdjęcia…' : ''}</p>
      ${neu ? '<button class="b" style="width:100%" id="bnN">Zapisz i skanuj następny</button>' : ''}<div class="btns">${neu ? '' : `<button class="b" id="bnD">🗑 Usuń</button>`}<span style="flex:1"></span><button class="b" id="bnX">Anuluj</button><button class="b pri" id="bnO">Zapisz</button></div>`);
    const save = () => { const o = Object.assign({}, b, { val: $('#bnV').value.trim(), exp: $('#bnE').value, shop: $('#bnS').value }); if (neu) { o.id = idOf(b.code); o.dt = nowLocal(); o.used = ''; if (!o.raw) delete o.raw; if (shot) { const m = put('files', { ref: o.id, child: '', mime: 'image/jpeg', name: 'bon.jpg', th: shot.th, dt: nowLocal(), fid: '' }); blobSet(m.id, shot.full); FQ.add(m.id); saveQ(); uploadFiles(); } } delete o.del; put('bony', o); toast('Zapisano. Przypomnę przy zakupach w sklepie ' + o.shop + '.'); };
    $('#bnX').onclick = end; $('#bnO').onclick = () => { save(); end(); }; if (neu) $('#bnN').onclick = () => { save(); end(); bonScan(); }; else $('#bnD').onclick = () => { if (confirm('Usunąć ten bon?')) { del('bony', b.id); end(); } };
    if (neu && shot) { const me = $('#bnI'); ocrBon(shot.full).then(t => { if (!document.contains(me)) return; const f = bonText(t); if (f.val && !$('#bnV').value) $('#bnV').value = f.val; if (f.exp && !$('#bnE').value) $('#bnE').value = f.exp; me.textContent = f.val || f.exp ? 'Odczytałem ze zdjęcia: ' + [f.val, f.exp && 'ważny do ' + fmtD(f.exp)].filter(Boolean).join(', ') + '. Sprawdź, czy się zgadza.' : 'Wartości i daty nie odczytałem. Wpisz je, jeśli są na bonie.'; }).catch(() => { if (document.contains(me)) me.textContent = 'Wpisz wartość i datę, jeśli są na bonie.'; }); } }
  async function ocrBon(src) { let t = await ocrText(src), f = bonText(t); if (f.val && f.exp) return t; const im = await img(src);
    for (const [y, h] of [[0, .5], [.5, .5], [.2, .4]]) { const c = document.createElement('canvas'); c.width = im.width; c.height = Math.round(im.height * h); c.getContext('2d').drawImage(im, 0, -im.height * y); t += '\n' + await ocrText(c.toDataURL('image/jpeg', .9)); f = bonText(t); if (f.val && f.exp) break; } return t; }
  window.bonText = t => { const s = String(t || '').replace(/\s+/g, ' '), m = s.match(/(\d{1,3})(?:[.,](\d\d))?\s*(?:z[łlt]|PLN)(?![a-ząćęłńóśźż])/i), p = s.match(/(\d{1,2})\s*%/); return { val: m ? m[1] + (m[2] && m[2] !== '00' ? ',' + m[2] : '') + ' zł' : p ? p[1] + '%' : '', exp: expFind(s) }; };
  window.bonEdit = id => { const b = byId('bony', id); if (b) edit(b, () => { closeSheet(); render(); }); };
  window.bonUse = (id, on) => { const b = byId('bony', id); if (!b) return; b.used = on ? nowLocal() : ''; put('bony', b); };

  // --- ekran przy kasie ---
  let K = null; const light = on => { try { if (N && N.bright) N.bright(on); if (N && N.keepOn) N.keepOn(on); } catch (e) { } };
  window.bonKasa = shop => { const L = pend(shop); if (!L.length) return toast('Nie masz czekających bonów'); closeSheet(); K = { shop, i: 0 }; let o = $('#bonO'); if (!o) { o = document.createElement('div'); o.id = 'bonO'; document.body.appendChild(o); } light(true); kasa(); };
  window.bonZam = () => { const o = $('#bonO'); if (o) o.remove(); K = null; light(false); render(); };
  window.bonMov = d => { K.i += d; kasa(); };
  window.bonOk = id => { bonUse(id, true); if (!pend(K.shop).length) { bonZam(); return toast('To był ostatni bon. Wszystkie są odhaczone.'); } toast('Odhaczony'); kasa(); };
  function kasa() { const L = pend(K.shop); K.i = Math.max(0, Math.min(K.i, L.length - 1)); const b = L[K.i], g = draw(b), f = live('files').find(x => x.ref === b.id), ph = f && !g ? `<div class="bo-bph"><img src="${blobGet(f.id) || f.th}" alt="zdjęcie bonu"></div>` : '';
    $('#bonO').innerHTML = `<div class="bo-bh"><b>${esc(b.shop)}</b><span>${L.length > 1 ? K.i + 1 + ' z ' + L.length : ''}</span><button onclick="bonZam()" aria-label="Zamknij">✕</button></div><div class="bo-bv">${esc(vTxt(b))}</div><div class="bo-be">${b.exp ? 'ważny do ' + esc(fmtD(b.exp)) : ''}</div><div class="bo-bc">${g || ph || '<p>Tego kodu nie umiem narysować. Pokaż papierowy bon albo podaj numer.</p>'}<div class="bo-bn">${esc(b.code)}</div></div><button class="bo-bk" onclick="bonOk('${b.id}')">✓ Wykorzystany</button>${L.length > 1 ? `<div class="bo-bm"><button onclick="bonMov(-1)"${K.i ? '' : ' disabled'}>‹ Poprzedni</button><button onclick="bonMov(1)"${K.i < L.length - 1 ? '' : ' disabled'}>Następny ›</button></div>` : ''}`; }

  // --- strona z listą ---
  const row = b => `<div class="it" style="padding:9px 2px"><div class="grow" onclick="bonEdit('${b.id}')"><b>${esc(vTxt(b))}</b> <span class="mut">${esc(b.shop)}</span><div class="mut" style="font-size:12.5px">${b.used ? 'wykorzystany ' + esc(fmtD(b.used.slice(0, 10))) : b.exp ? (old(b) ? 'po terminie od ' : 'ważny do ') + esc(fmtD(b.exp)) : 'bez terminu'} · …${esc(b.code.slice(-6))}</div></div>${b.used ? `<button class="b sm" onclick="bonUse('${b.id}',false);render()">Przywróć</button>` : `<button class="b sm" onclick="bonUse('${b.id}',true);render()">✓ Stary</button>`}</div>`;
  PAGES.bony = { title: () => '🎟️ Bony ze sklepów', r: () => { const L = pend(), O = live('bony').filter(b => b.used || old(b)).sort((a, b) => (b.used || b.exp).localeCompare(a.used || a.exp)), S1 = [...new Set(L.map(b => b.shop))];
    return `<div class="card"><h2>${L.length ? 'Czeka ' + plB(L.length) + sum(L) : 'Nie masz czekających bonów'}</h2>${S1.map(s => `<button class="b pri" style="width:100%;margin-bottom:8px" onclick="bonKasa(${esc(JSON.stringify(s))})">Pokaż przy kasie: ${esc(s)}</button>`).join('')}<div class="btns" style="margin-top:0"><button class="b" id="bnScan" style="flex:1" onclick="bonScan()">📷 Zeskanuj bon</button><button class="b" onclick="bonScan(true)">Z galerii</button></div></div>
      ${L.length ? `<div class="card list">${L.map(row).join('')}</div>` : ''}${O.length ? `<details class="card"><summary><b>Stare bony (${O.length})</b></summary><div class="list">${O.slice(0, 60).map(row).join('')}</div></details>` : ''}`; } };
  TILES.push({ k: 'bony', ic: '🎟️', c: '#dc2626', t: 'Bony', on: "openP({t:'bony'})" });

  // --- przypomnienia: karta na zakupach, okno po odhaczeniu ostatniej rzeczy, powiadomienie z widżetu ---
  const here = () => { const b = curBr && brs().find(x => x.id === curBr); return b ? b.shop : ''; };
  { const v0 = vShop; vShop = function () { let h = v0.apply(this, arguments); const L = pend(), s = [here(), shopF].find(x => x && x !== '*' && pend(x).length), M = s ? pend(s) : [];
    const card = s ? `<div class="card warm" id="bonC"><h2>🎟️ Przy kasie pokaż ${plB(M.length)}</h2><p style="margin:0 0 10px">${esc(s)}${sum(M)}${M[0].exp ? '. Najbliższy termin: ' + esc(fmtD(M[0].exp)) : ''}</p><div class="btns" style="margin:0"><button class="b pri" style="flex:1" onclick="bonKasa(${esc(JSON.stringify(s))})">Pokaż bony</button><button class="b" onclick="bonScan()">📷 Nowy</button></div></div>` : '', i = h.indexOf('<div class="chips"');
    h = i < 0 ? card + h : h.slice(0, i) + card + h.slice(i); return h.replace('<button class="chip" onclick="kdrDlg()">', `<button class="chip" onclick="openP({t:'bony'})">🎟️ Bony${L.length ? ' (' + L.length + ')' : ''}</button><button class="chip" onclick="kdrDlg()">`); }; }
  let ask = 0;
  { const a0 = aisleLearn; aisleLearn = function (x) { const r = a0.apply(this, arguments); setTimeout(() => { const s = x.shop, M = s ? pend(s) : []; if (!M.length || Date.now() - ask < 6e5 || live('shop').some(y => !y.done && y.shop === s) || $('#ov').classList.contains('on')) return; ask = Date.now();
    sheet(`<h2>🎟️ Idziesz do kasy?</h2><p>Masz jeszcze ${plB(M.length)} do sklepu ${esc(s)}${sum(M)}.</p><div class="btns"><button class="b" onclick="closeSheet()">Nie teraz</button><span style="flex:1"></span><button class="b pri" onclick="bonKasa(${esc(JSON.stringify(s))})">Pokaż bony</button></div>`); }, 500); return r; }; }
  { const p0 = pushWidget; let last = ''; const give = () => { if (!N || !N.bony) return; const o = {}; pend().forEach(b => { o[b.shop] = o[b.shop] || []; o[b.shop].push(b); }); Object.keys(o).forEach(s => { o[s] = 'Masz ' + plB(o[s].length) + sum(o[s]) + '. Stuknij, żeby pokazać przy kasie.'; }); const j = JSON.stringify(o); if (j !== last) { last = j; try { N.bony(j); } catch (e) { } } };
    pushWidget = function () { const r = p0.apply(this, arguments); give(); return r; }; const u0 = put; put = function (c) { const r = u0.apply(this, arguments); if (c === 'bony') give(); return r; }; setTimeout(give, 2500); }
  { const x0 = window.extraAlarms; window.extraAlarms = now => { const L = x0 ? x0(now) : []; pend().filter(b => b.exp).forEach(b => { const t = toDate(b.exp + 'T10:00').getTime() - 2 * 864e5; if (t > now && t < now + 30 * 864e5) L.push({ id: 'bon' + b.id, t, ti: '🎟️ Bon kończy się za 2 dni', tx: vTxt(b) + ' · ' + b.shop + ', ważny do ' + fmtD(b.exp) }); }); return L; }; }
  { const k0 = kdrDlg; kdrDlg = function () { k0.apply(this, arguments); const e = $('#kdrV'); if (e) e.insertAdjacentHTML('afterend', `<button class="b" style="width:100%;margin:8px 0" onclick="closeSheet();openP({t:'bony'})">🎟️ Bony ze sklepów${pend().length ? ' (' + pend().length + ')' : ''}</button>`); }; }
  if (typeof TUTS !== 'undefined') TUTS.p_bony = [['#bnScan', 'Zrób zdjęcie bonu dostanego w kasie. Aplikacja odczyta kod, wartość i datę.'], ['.card .b.pri', 'Przy kasie otwórz to: kod jest duży, a „Wykorzystany” odkłada bon do starych.'], ['details summary', 'Stare bony. Zeskanowany drugi raz stary bon nie wejdzie na listę.']];
  document.head.insertAdjacentHTML('beforeend', `<style>#bonO{position:fixed;left:0;top:0;right:0;bottom:0;z-index:300;background:#fff;color:#111;display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;text-align:center}#bonO button{font:inherit;border:0;border-radius:16px;color:#111;background:#eceef2;padding:14px}#bonO button:disabled{opacity:.35}#bonO .bo-bh{display:flex;align-items:center;font-size:18px}#bonO .bo-bh span{flex:1;color:#555}#bonO .bo-bh button{padding:10px 16px}#bonO .bo-bv{font-size:46px;font-weight:800;margin-top:12px;line-height:1.1;overflow-wrap:anywhere}#bonO .bo-be{color:#555;font-size:16px;min-height:22px}#bonO .bo-bc{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}#bonO .bo-bbr{width:100%;height:min(34vh,210px);display:block}#bonO .bo-bqr{width:min(76vw,46vh);margin:0 auto;display:block}#bonO .bo-bph img{max-width:100%;max-height:46vh;width:auto;height:auto}#bonO .bo-bn{font-size:18px;letter-spacing:.06em;margin-top:10px;word-break:break-all;font-variant-numeric:tabular-nums}#bonO .bo-bk{background:#0f8a5f;color:#fff;font-weight:700;font-size:19px;padding:18px}#bonO .bo-bm{display:flex;margin-top:10px}#bonO .bo-bm button{flex:1}#bonO .bo-bm button+button{margin-left:10px}</style>`);
})();
