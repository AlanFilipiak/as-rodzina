// ---------- Ulotki: zdjęcia → karta dań z cenami → wspólne zamówienie i gotowy tekst do telefonu ----------
// menus: ulotka {name, kind, phone, addr, hours, notes, dt, secs: [{t, z: [rozmiary], x: 1 = dodatki, it: [{n, d, p: [ceny]}]}]}; zdjęcia w files (ref = id ulotki)
// orders: pozycja {k: 'l', menu, n, z, p, q, no: [], add: [], half, note, who}; historia {k: 'h', menu, at, L: [], sum}
(() => {
  const M = () => live('menus').slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pl')), mn = id => byId('menus', id);
  const lines = id => live('orders').filter(o => o.k === 'l' && o.menu === id).sort((a, b) => (a.at || 0) - (b.at || 0));
  const hist = id => live('orders').filter(o => o.k === 'h' && o.menu === id).sort((a, b) => b.at - a.at);
  const FR = () => !!window.FRAME, KINDS = [['food', 'Jedzenie na telefon'], ['usl', 'Usługi / inne']], food = m => (m.kind || 'food') === 'food';
  const nItems = m => (m.secs || []).reduce((a, s) => a + s.it.length, 0), redraw = () => refreshAll(), round = v => Math.round(v * 100) / 100;

  // ================= czytanie tekstu =================
  const SEC = /^(pizz(?!eri)\w*|dodatk\w*|sos\w*|napoj\w*|napój|makaron\w*|past[ay]|sałatk\w*|salatk\w*|burger\w*|hamburger\w*|kebab\w*|zup\w*|deser\w*|dani\w*|przystawk\w*|zestaw\w*|sushi|calzone|zapiekank\w*|ryb\w*|frytki i\w*|piw\w*|kaw\w*|herbat\w*|lod\w*|śniadani\w*|obiad\w*|dla dzieci|menu\w*|cennik|usług\w*|promocj\w*)\b/i;
  const XTRA = /dodatk|dodatek|dopłat|extra|sosy|oliwy/i;
  const PRICE = /(\d{1,4})\s*[.,]\s*(\d{2})(?!\d)(?!\s*(?:cm|ml|l|g|kg|m)\b)\s*(?:z[łlt1]|pln)?|(\d{1,4})\s*(?:z[łlt1](?![a-ząćęłńóśźż])|pln\b|,\s*-|[.,]\s*[-–—])/gi;
  const num = m => m[1] != null ? +(m[1] + '.' + m[2]) : +m[3];
  const tidy = s => s.replace(/[.…·_]{2,}|(?:\s[.·•]){2,}/g, ' ').replace(/^[\s|•*»«\-–—~=©®°"'“”„.,:;]+|[\s|•*»«\-–—~=©®°"'“„,:;(]+$/g, '').replace(/\s+/g, ' ').trim();
  const cap = s => { const L = s.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, ''); return L.length > 2 && L === L.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(\-.\d])([a-ząćęłńóśźż])/, (a, b, c) => b + c.toUpperCase()) : s; };
  const title = s => s === s.toLowerCase() || /^\p{Lu}[^\p{Lu}]*$/u.test(s) ? s.replace(/(^|\s)(\p{Ll})(?=\p{L}{2})/gu, (a, b, c) => b + c.toUpperCase()) : s;
  const sizesOf = l => { let r = [], m, re = /(\d{2})\s*(?:cm|em)\b/gi; while (m = re.exec(l)) r.push(m[1] + ' cm'); if (r.length > 1) return r;
    const w = l.toLowerCase().match(/mał[ay]|średni[ay]?|duż[ay]|mega|gigant|familijna|xxl|xl|\d(?:[.,]\d+)?\s*l\b|\d{3}\s*ml\b/g); return w && w.length > 1 ? w : r; };

  // zwykły tekst z ulotki (OCR albo wklejony) → {phone, addr, hours, notes, secs}
  function parseFree(t) {
    const o = { name: '', phone: '', addr: '', hours: '', notes: '', secs: [] }, ph = [], notes = [], hrs = [];
    let sec = null, pend = null, last = null; const need = () => sec || (o.secs.push(sec = { t: 'Karta', z: [], it: [] }), sec);
    const flush = () => { pend = null; }, lost = () => { if (pend && sec && sec.t !== 'Karta' && !pend.up && pend.n.length < 45 && !/!$/.test(pend.n) && /\p{L}{3}/u.test(pend.n)) sec.it.push({ n: pend.n, d: pend.d, p: [] }); pend = null; };
    String(t || '').split(/\r?\n/).forEach(raw => {
      let l = raw.replace(/\s+/g, ' ').replace(/(\d) ?[I|](?=\s|$)/g, '$1 l').trim(); if (l.replace(/[^\p{L}\d]/gu, '').length < 2) return;
      // telefony
      if (!/nip|regon|krs|konto/i.test(l)) l = l.replace(/(?:tel\.?|telefon|zamówienia|☎|📞)?\s*:?\s*(?:\+?48[\s-]?)?(\(?0?\d{2}\)?[\s-]\d{3}[\s-]\d{2}[\s-]\d{2}|\d{3}[\s-]\d{3}[\s-]\d{3}|\b[4-9]\d{8}\b)(?!\d)/gi, (a, n) => { n = n.replace(/[()]/g, '').trim(); if (!ph.includes(n)) ph.push(n); return ' '; }).trim();
      else return;
      if (l.replace(/[^\p{L}\d]/gu, '').length < 2) return;
      if (/(^|\s)(ul\.|al\.|os\.|pl\.)\s*\S/i.test(l) && !o.addr) { const h = l.search(/(pn|pon\.|poniedz|codziennie|czynne|otwarte|\d{1,2}[:.]\d{2}\s*[-–])/i); o.addr = tidy(h > 0 ? l.slice(0, h) : l); if (h > 0) hrs.push(tidy(l.slice(h))); return; }
      if (/\d{1,2}[:.]\d{2}\s*[-–—]\s*\d{1,2}[:.]\d{2}|(pn|pon\w*|niedz\w*|sob\w*|codziennie)\b.*\d{1,2}\s*[-–—]\s*\d{1,2}/i.test(l)) { hrs.push(tidy(l)); return; }
      if (/dow[oó]z|dostaw|minimaln\w* zam|opakowani\w* \+?\d/i.test(l) && l.length < 160) { notes.push(tidy(l)); return; }
      if (/www\.|facebook|instagram|@|\.pl\b/i.test(l)) return;
      // rozmiary
      const z = sizesOf(l), pr = []; let first = -1, m; PRICE.lastIndex = 0;
      while (m = PRICE.exec(l)) { if (first < 0) first = m.index; pr.push(num(m)); }
      let nm = first < 0 ? l : l.slice(0, first), tail = first < 0 ? '' : l.slice(first).replace(PRICE, ' ');
      if (!pr.length && z.length < 2) {   // same liczby na końcu: „Margherita 22 28 36”
        const e = l.match(/^(.*?\p{L}.*?)[\s.…]+((?:\d{1,3}\s*[/|]?\s*)+)[\s,.\-–—]*$/u), N2 = e ? e[2].match(/\d+/g).map(Number) : [];
        if (e && N2.every(x => x >= 2 && x <= 400) && (N2.length > 1 || (sec && sec.t !== 'Karta')) && !/(cm|ml|szt|nr|str)\.?$/i.test(e[1])) { nm = e[1]; pr.push(...N2); }
        else if (/^[\d\s/|]+$/.test(l) && pend) { const Q = l.match(/\d+/g).map(Number); if (Q.every(x => x >= 2 && x <= 400)) { nm = ''; pr.push(...Q); } }
      }
      if (z.length > 1 && (!pr.length || pr.length !== z.length)) { const h = tidy(l.replace(/\(?\s*(ø|fi)?\s*\d{2}\s*(cm|em)\)?|mał[ay]|średni[ay]?|duż[ay]/gi, ' ').replace(/[/|]/g, ' ')); if (h && SEC.test(h)) o.secs.push(sec = { t: cap(h), z, it: [] }); else if (pend && !need().it.length) { sec.t = pend.n; sec.z = z; } else need().z = z; flush(); last = null; return; }
      nm = tidy(nm); tail = tidy(tail);
      if (!pr.length) {
        const words = nm.split(' ').length, up = nm === nm.toUpperCase() && /\p{L}{3}/u.test(nm);
        const desc = /^[(a-ząćęłńóśźż]/.test(nm) || (nm.match(/,/g) || []).length > 1;
        if (desc && last && !pend) { last.d = tidy((last.d ? last.d + ' ' : '') + nm.replace(/^\(|\)$/g, '')); return; }
        if (desc && pend) { pend.d = tidy((pend.d ? pend.d + ' ' : '') + nm.replace(/^\(|\)$/g, '')); return; }
        if (words <= 5 && SEC.test(nm) && !(sec && /^sos/i.test(nm) && words > 1 && !up)) { lost(); o.secs.push(sec = { t: cap(nm), z: [], it: [] }); flush(); last = null; return; }
        if (!o.name && !o.secs.length && words <= 6) o.name = cap(nm);
        lost(); pend = { n: cap(nm), d: '', up }; last = null; return;
      }
      if (pr.some(x => !(x > 0)) || (/\p{L}/u.test(nm) && !/\p{L}{3}/u.test(nm))) return;
      let d = '', n = nm;
      if (!n.replace(/[^\p{L}]/gu, '').length) { if (!pend) return; n = pend.n; d = pend.d; }
      else {
        const q = n.match(/^(.*?\p{L}.*?)\s*\(([^)]+)\)?\s*(.*)$/u) || n.match(/^(.*?\p{L}.*?)\s+[-–—]\s+(.+)$/u); if (q && q[1].trim().length > 2 && !/^\d/.test(q[2])) { n = tidy(q[1]); d = tidy(q[2] + (q[3] ? ' ' + q[3] : '')); }
        else { const c = n.match(/^(\d{0,3}[.)]?\s*[\p{Lu}\d][\p{Lu}\d\s'’.-]{2,}?)\s+(\p{Ll}.*,.*)$/u); if (c) { n = tidy(c[1]); d = tidy(c[2]); } }
        if (pend && !/^[(a-ząćęłńóśźż]/.test(nm)) lost();
        if (pend && !d && /^[(a-ząćęłńóśźż]/.test(nm)) { d = tidy((pend.d ? pend.d + ' ' : '') + nm.replace(/^\(|\)$/g, '')); n = pend.n; }
        else if (pend && pend.up && pend.n !== o.name && !need().it.length && !sec.z.length && sec.t === 'Karta') sec.t = pend.n;
        else if (pend && pend.up && !pend.d && pend.n !== o.name) o.secs.push(sec = { t: pend.n, z: [], it: [] });
      }
      if (tail && /\p{L}{3}/u.test(tail) && !/^z[łlt]$/i.test(tail)) d = tidy(d ? d + ' ' + tail : tail);
      n = n.replace(/\s+(od|cena|po)$/i, ''); last = { n: cap(n), d, p: pr }; need().it.push(last); flush();
    });
    lost(); if (!o.name && o.secs[0] && !o.secs[0].it.length) o.name = o.secs[0].t;
    o.name = title(o.name); o.phone = ph.slice(0, 4).join(', '); o.hours = hrs.slice(0, 5).join('\n'); o.notes = notes.slice(0, 5).join('\n');
    return clean(o);
  }
  const clean = o => {
    o.secs.forEach(s => { const m = !s.z.length && s.t.match(/\s*[(,–-]?\s*(?:ø|fi)?\s*(\d{2})\s*cm\)?\s*$/i); if (m && m.index > 2) { s.z = [m[1] + ' cm']; s.t = s.t.slice(0, m.index); } s.t = cap(s.t); s.it.forEach(i => { i.n = i.n.replace(/^[^(]+/, x => cap(x)); }); });
    o.secs = [].concat(...o.secs.map(s => { const L = [s], X = XTRA.test(s.t); s.it = s.it.filter(i => { const a = String(i.d || '').split(/\s*,\s*/).filter(Boolean); if (a.length < 3 || i.p.length !== 1 || !(X || /^(dodat|sosy|oliwy|składnik|warzyw|mięs|sery|ryby|owoce)/i.test(i.n))) return true; L.push({ t: XTRA.test(i.n) ? i.n : 'Dodatki: ' + cap(i.n), z: [], it: a.map(n => ({ n: (!/^\p{Ll}+[yia]( \p{Ll}+)*$/u.test(n) ? '' : /^sosy/i.test(i.n) && /^\S+y\b/.test(n) && !/^sos/.test(n) ? 'sos ' : /^oliwy/i.test(i.n) && !/^oliwa/.test(n) ? 'oliwa ' : '') + n, d: '', p: i.p.slice() })) }); return false; }); return L; }));
    o.secs = o.secs.filter(s => s.it.length); o.secs.forEach(s => { s.x = XTRA.test(s.t) ? 1 : 0; const k = Math.max.apply(null, s.it.map(i => i.p.length)); s.it = s.it.slice(0, 150); if (s.z.length && s.z.length < k) s.z = []; }); return o; };

  // prosty zapis do edycji i dla Gemini
  const toText = m => `NAZWA: ${m.name || ''}\nTELEFON: ${m.phone || ''}\nADRES: ${m.addr || ''}\nGODZINY: ${(m.hours || '').replace(/\n/g, '; ')}\nUWAGI: ${(m.notes || '').replace(/\n/g, '; ')}\n` + (m.secs || []).map(s => `\n## ${s.t}${s.z.length ? '\nROZMIARY: ' + s.z.join(' ; ') : ''}\n` + s.it.map(i => `- ${i.n} | ${i.d || ''} | ${i.p.map(p => p == null ? '-' : String(p).replace('.', ',')).join(' ; ')}`).join('\n')).join('\n');
  function parseText(t) {
    const o = { name: '', phone: '', addr: '', hours: '', notes: '', secs: [] }; let s = null;
    vis(t).replace(/\*\*|`|\\(?=[-#*|.])/g, '').split(/\r?\n/).forEach(l => { l = l.trim(); let m; if (/^\|/.test(l)) l = l.replace(/^\|\s*|\s*\|$/g, ''); if (/^[-:|\s]*$/.test(l)) return;
      if (m = l.match(/^#+\s*(.+)/)) return o.secs.push(s = { t: m[1].trim(), z: [], it: [] });
      if (m = l.match(/^(NAZWA|TELEFON|ADRES|GODZINY|UWAGI|ROZMIARY)\s*:\s*(.*)$/i)) { const k = m[1].toUpperCase(), v = m[2].trim().replace(/^([-–—]|brak.*)$/i, ''); if (k === 'ROZMIARY') { if (s) s.z = v.split(/\s*;\s*/).filter(Boolean); } else o[{ NAZWA: 'name', TELEFON: 'phone', ADRES: 'addr', GODZINY: 'hours', UWAGI: 'notes' }[k]] = v.replace(/\s*;\s*/g, '\n'); return; }
      // po skopiowaniu z Gemini znikają „##” i „-”: linia z kreską „|” to pozycja, bez kreski to nagłówek działu
      if (!/^[-–•·*]\s+/.test(l) && !l.includes('|')) { if (l.length < 60 && !/[.!?:]$/.test(l)) o.secs.push(s = { t: l, z: [], it: [] }); return; }
      const c = l.replace(/^[-–•·*]\s+/, '').split('|').map(x => x.trim()); if (!c[0] || (/^(nazwa|pozycja|danie)$/i.test(c[0]) && !/\d/.test(l))) return; if (!s) o.secs.push(s = { t: 'Karta', z: [], it: [] });
      const p = (c.length > 2 ? c[2] : c.length === 2 && /\d/.test(c[1]) && !/\p{L}{4}/u.test(c[1]) ? c[1] : '').split(/\s*[;/]\s*/).filter(Boolean).map(x => { const y = x.replace(/\s/g, '').match(/\d+(?:[.,]\d{1,2})?/); return y ? +y[0].replace(',', '.') : null; });
      s.it.push({ n: c[0], d: c.length > 2 ? c[1] : '', p }); });
    return clean(o);
  }
  // Gemini wstawia niewidoczne znaki na początku linii
  const vis = t => String(t || '').replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, '').replace(/\u00A0/g, ' ');
  const parseAny = t0 => { const t = vis(t0); return (String(t).match(/^.*\p{L}.*\|.*$/gmu) || []).length > 1 || /^\s*[-•*]\s+.+\|/m.test(t) ? parseText(t) : parseFree(t); };
  window.ulParse = parseAny; window.ulText = toText;
  const GEM = `Przepisz załączoną ulotkę (wszystkie zdjęcia, obie strony) dokładnie w tym układzie, bez żadnych komentarzy, całość w jednym bloku kodu (żeby po skopiowaniu zostały myślniki i znaki #):\nNAZWA: nazwa lokalu\nTELEFON: numer (kilka po przecinku)\nADRES: adres\nGODZINY: godziny otwarcia\nUWAGI: dowóz, minimalne zamówienie, opakowania\n\n## Nazwa działu, np. Pizza\nROZMIARY: 30 cm ; 40 cm\n- 1. Margherita | sos pomidorowy, ser | 24 ; 32\n\nZasady: każda pozycja w osobnej linii: nazwa z numerem | składniki po przecinku | ceny po średniku w kolejności rozmiarów (sama liczba). Gdy rozmiar jest jeden, pomiń linię ROZMIARY. Dodatki i sosy daj w działach, których nazwa zaczyna się od „Dodatki”. Symbole przy nazwie dopisz w nawiasie: (wege), a papryczki jako (ostra 1), (ostra 2) albo (ostra 3). Niczego nie wymyślaj: jeśli ceny nie widać, wpisz -.`;

  // ================= zdjęcia i OCR =================
  const loadImg = u => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = u; });
  const canv = (im, max) => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; };
  // wyrównanie światła (cienie, zagięcia); ciemne paski z jasnym napisem idą osobno, w negatywie. Zwraca [zwykły, paski albo null]
  function flat(im) {
    const c = canv(im, 2800), W = c.width, H = c.height, g = c.getContext('2d'), I = g.getImageData(0, 0, W, H), d = I.data, lum = (a, i) => .3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2];
    const mk = (w, h) => { const x = document.createElement('canvas'); x.width = w; x.height = h; return x; }, half = (src, w, h) => { const x = mk(w, h), q = x.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, w, h); return x; };
    const w = Math.ceil(W / 16), h = Math.ceil(H / 16), S = half(half(half(half(c, w * 8, h * 8), w * 4, h * 4), w * 2, h * 2), w, h).getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = lum(S, i * 4);
    // cała ulotka ciemna: odwracamy ją na jasną
    const inv = L.slice().sort()[L.length >> 1] < 110; if (inv) { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } for (let i = 0; i < L.length; i++) L[i] = 255 - L[i]; }
    // tło: najjaśniejsze miejsce w okolicy
    const bc = mk(w, h), bi = bc.getContext('2d').createImageData(w, h), BG = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let j = Math.max(0, y - 3); j <= Math.min(h - 1, y + 3); j++) for (let i = Math.max(0, x - 3); i <= Math.min(w - 1, x + 3); i++) m = Math.max(m, L[j * w + i]); BG[y * w + x] = m; }
    // ciemny pasek: co najmniej 7 ciemnych pól obok siebie
    const dk = new Uint8Array(w * h); let nd = 0; const sm = (y, x) => { let m = 0, n = 0; for (let i = Math.max(0, x - 4); i <= Math.min(w - 1, x + 4); i++) { m += L[y * w + i]; n++; } return m / n; };
    for (let y = 0; y < h; y++) for (let x = 0, r = 0; x <= w; x++) { if (x < w && sm(y, x) < 235 * .56 && sm(y, x) < BG[y * w + x] * .66) r++; else { if (r > 11) { for (let i = x - r; i < x; i++) dk[y * w + i] = 1; nd += r; } r = 0; } }
    for (let i = 0; i < w * h; i++) { bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = BG[i]; bi.data[i * 4 + 3] = 255; } bc.getContext('2d').putImageData(bi, 0, 0);
    const B = half(bc, W, H).getContext('2d').getImageData(0, 0, W, H).data, neg = nd > 12 && !inv ? new ImageData(W, H) : null, e = neg && neg.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = lum(d, i), dark = dk[(y * h / H | 0) * w + (x * w / W | 0)]; if (e) { const v = dark ? 255 - Math.min(255, l * 1.05) : 255; e[i] = e[i + 1] = e[i + 2] = v; e[i + 3] = 255; } const v = Math.min(255, l * 235 / Math.max(40, B[i])); d[i] = d[i + 1] = d[i + 2] = v; }
    g.putImageData(I, 0, 0); if (!neg) return [c, null]; const n = mk(W, H); n.getContext('2d').putImageData(neg, 0, 0); return [c, n];
  }
  // słowa z położeniem → wiersze, z podziałem na szpalty
  function rows(W, depth, cols) {
    W = W.filter(w => w.text.trim()); if (!W.length) return [];
    if (!depth) { const A = []; W.forEach((w, i) => { const n = W[i + 1]; if (n && n.x0 > w.x0 && Math.abs(n.y1 - w.y1) < (w.y1 - w.y0) * .6 && /^\p{L}+$/u.test(w.text + n.text)) A.push(((n.y0 + n.y1) - (w.y0 + w.y1)) / ((n.x0 + n.x1) - (w.x0 + w.x1))); }); A.sort((a, b) => a - b); const k = A.length > 8 ? A[A.length >> 1] : 0; W = W.map(w => { const d = k * (w.x0 + w.x1) / 2; return { text: w.text, x0: w.x0, x1: w.x1, y0: w.y0 - d, y1: w.y1 - d, o: w }; }); }
    const x0 = Math.min.apply(null, W.map(w => w.x0)), x1 = Math.max.apply(null, W.map(w => w.x1)), hs = W.map(w => w.y1 - w.y0).sort((a, b) => a - b), H = hs[hs.length >> 1] || 20, isP = t => /^[\d.,/\-–—]+(z[łlt1])?$|^z[łlt1]$/i.test(t);
    const mk = L => { const R = []; L.slice().sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)).forEach(w => { const c = (w.y0 + w.y1) / 2, r = R.slice(-6).reverse().find(r => Math.abs(r.c - c) < H * .55); if (r) { r.w.push(w); r.c = r.w.reduce((a, q) => a + (q.y0 + q.y1) / 2, 0) / r.w.length; } else R.push({ c, w: [w] }); }); R.sort((a, b) => a.c - b.c).forEach(r => r.w.sort((a, b) => a.x0 - b.x0)); return R; };
    const R = mk(W);
    if ((depth || 0) < 3 && R.length > 7) {   // szukamy pionowej przerwy, za którą zaczynają się nazwy (nie ceny)
      let best = null; const y0 = R[0].c, yM = (y0 + R[R.length - 1].c) / 2;
      for (let k = -.06; k < .061; k += .02) for (let x = x0 + (x1 - x0) * .2; x < x0 + (x1 - x0) * .8; x += H / 2) {
        const at = r => x + k * (r.c - yM), cut = r => r.w.some(w => w.x0 < at(r) && w.x1 > at(r)); let hd = -1, cross = 0, names = 0, right = 0, left = 0, gap = 1e9;
        R.forEach((r, i) => { if (i < R.length * .35 && cut(r)) hd = i; });   // tytuł i adres na całą szerokość
        R.slice(hd + 1).forEach(r => { if (cut(r)) { cross++; return; } const X = at(r), a = r.w.filter(w => w.x1 <= X), b = r.w.filter(w => w.x0 >= X); if (a.length) { left++; gap = Math.min(gap, X - a[a.length - 1].x1 + H); } if (b.length) { right++; if (/\p{L}{3}/u.test(b.map(w => w.text).join(' ')) && !isP(b[0].text)) names++; } });
        const n = R.length - hd - 1; if (n < 7 || cross > n * .06 || right < 4 || left < 4 || right - names > right * .25) continue;
        const sc = Math.min(gap, 6 * H) - cross * H * 2 - (hd + 1) * H * .3 - Math.abs(k) * H; if (!best || sc > best.sc) best = { at, hd, sc };
      }
      if (best) { const Lw = [], Rw = []; R.slice(best.hd + 1).forEach(r => r.w.forEach(w => ((w.x0 + w.x1) / 2 < best.at(r) ? Lw : Rw).push(w))); return R.slice(0, best.hd + 1).map(r => r.w.map(w => w.text).join(' ')).concat(rows(Lw, (depth || 0) + 1, cols), rows(Rw, (depth || 0) + 1, cols)); }
    }
    if (cols) cols.push(W.map(w => w.o || w)); return R.map(r => r.w.map(w => w.text).join(' '));
  }
  const score = o => o.secs.reduce((a, s) => a + s.it.filter(i => i.p.length && /\p{L}{3}/u.test(i.n)).length, 0) + (o.phone ? 1 : 0);
  async function ocrLeaf(c, prog) {
    await ocrText(document.createElement('canvas').toDataURL && blank(), prog).catch(() => { });   // uruchamia silnik
    if (!OCRW) throw new Error('Silnik czytania nie wystartował');
    const words = async (img, mode, min) => { await OCRW.setParameters({ tessedit_pageseg_mode: mode }); const d = (await OCRW.recognize(img, {}, { text: true, blocks: true })).data; let W = d.words || []; if (!W.length && d.blocks) d.blocks.forEach(b => (b.paragraphs || []).forEach(p => p.lines.forEach(l => W.push(...l.words)))); return [W.filter(w => w.confidence > min && w.text.trim() && w.bbox.y1 - w.bbox.y0 < img.height * .2).map(w => ({ text: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1 })), d.text || '']; };
    const bars = c[1] ? (await words(c[1], '11', 55).catch(() => [[]]))[0].filter(w => /[\p{L}\d]{2}/u.test(w.text)) : [];
    const add = (W, X) => W.concat(X.filter(b => !W.some(w => w.x0 < b.x1 && w.x1 > b.x0 && w.y0 < b.y1 && w.y1 > b.y0)));
    const run = async mode => { let [W, t] = await words(c[0], mode, 25), r = rows(W = add(W, bars)).join('\n');
      const miss = L => parseFree(L).secs.some(s => s.it.some(i => !i.p.length)), C = [];
      if (mode === '3' && miss(r)) {   // brakuje cen: każdą szpaltę bez cen czytamy jeszcze raz, osobno
        rows(W, 0, C); const cw = c[0].width, B = C.map(L => ({ L, x0: Math.min(...L.map(w => w.x0)), x1: Math.max(...L.map(w => w.x1)), y0: Math.min(...L.map(w => w.y0)), y1: Math.max(...L.map(w => w.y1)) }));
        for (const b of B) { if (!miss('Dodatki\n' + rows(b.L, 9).join('\n'))) continue;
          const H = 20, nx = B.filter(q => q !== b && q.x0 > b.x0 + (b.x1 - b.x0) * .5 && q.y0 < b.y1 && q.y1 > b.y0).map(q => q.x0), X0 = Math.max(0, b.x0 - H), X1 = Math.min(cw, nx.length ? Math.max(b.x1, Math.min(...nx) - 8) : cw), Y0 = Math.max(0, b.y0 - H), Y1 = Math.min(c[0].height, b.y1 + H);
          const k = document.createElement('canvas'); k.width = X1 - X0 + 40; k.height = Y1 - Y0 + 40; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); g.drawImage(c[0], X0, Y0, X1 - X0, Y1 - Y0, 20, 20, X1 - X0, Y1 - Y0);
          const X = (await words(k, '6', 30))[0].map(w => ({ text: w.text, x0: w.x0 + X0 - 20, x1: w.x1 + X0 - 20, y0: w.y0 + Y0 - 20, y1: w.y1 + Y0 - 20 })).filter(w => /\d/.test(w.text) || /^z[łlt]$/i.test(w.text)); W = add(W, X); }
        r = rows(W).join('\n');
      }
      return [r, t]; };
    let T = [];
    try { T = await run('3'); if (Math.max.apply(null, T.map(t => score(parseFree(t)))) < 6) T = T.concat(await run('11')); }
    finally { await OCRW.setParameters({ tessedit_pageseg_mode: '6' }).catch(() => { }); }
    return T.sort((a, b) => score(parseFree(b)) - score(parseFree(a)))[0] || '';
  }
  const blank = () => { const c = document.createElement('canvas'); c.width = 60; c.height = 30; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 60, 30); return c; };
  window.ulOcr = async url => ocrLeaf(flat(await loadImg(url)));

  let DR = null, busy = false;   // robocza ulotka {id?, pages: [{full, th}], txt, o}
  window.ulNew = id => { const m = id && mn(id); DR = { id: id || '', pages: [], txt: '', kind: m ? m.kind : 'food' }; addSheet(); };
  function addSheet() {
    const n = DR.pages.length;
    sheet(`<h2>${DR.id ? 'Nowe zdjęcia ulotki' : 'Dodaj ulotkę'}</h2><p class="mut">Zrób zdjęcie każdej strony: prosto z góry, w dobrym świetle, żeby kartka wypełniła kadr. Dużą ulotkę lepiej sfotografować w częściach.</p>
      <div class="ulpg">${DR.pages.map((p, i) => `<div><img src="${p.th}" alt=""><span>Strona ${i + 1}</span><button class="b sm" onclick="ulPgX(${i})">Usuń</button></div>`).join('')}</div>
      <div class="btns"><button class="b${n ? '' : ' pri'}" onclick="ulPick(1)">📷 ${n ? 'Następna strona' : 'Zrób zdjęcie'}</button><button class="b" onclick="ulPick(0)">Z galerii</button></div>
      ${n ? '<button class="b pri" id="ulGo" style="width:100%;margin-top:14px" onclick="ulRead()">Odczytaj ulotkę</button><button class="b" style="width:100%;margin-top:8px" onclick="ulGem()">Dokładniej: przez Gemini</button>' : ''}
      <div class="btns" style="margin-top:12px"><button class="b" onclick="ulManual()">Bez zdjęcia, wpiszę sam</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button></div>`);
  }
  window.ulPgX = i => { DR.pages.splice(i, 1); addSheet(); };
  window.ulPick = async cam => { for (const f of await pickFiles('image/*', !cam, !!cam)) try { const im = await loadImg(await readURL(f)); DR.pages.push({ src: canv(im, 2800).toDataURL('image/jpeg', .9), full: canv(im, 2000).toDataURL('image/jpeg', .8), th: canv(im, 200).toDataURL('image/jpeg', .6) }); } catch (e) { toast('Nie udało się wczytać zdjęcia'); } addSheet(); };
  window.ulManual = () => { DR.txt = ''; check({ name: '', phone: '', addr: '', hours: '', notes: '', secs: [] }); };
  const merge = L => { const o = { name: '', phone: '', addr: '', hours: '', notes: '', secs: [] }; L.forEach(x => { ['name', 'addr', 'hours', 'notes'].forEach(k => { if (!o[k]) o[k] = x[k]; }); x.phone.split(', ').filter(Boolean).forEach(p => { if (!o.phone.includes(p)) o.phone += (o.phone ? ', ' : '') + p; }); x.secs.forEach(s => { const q = o.secs.find(y => y.t.toLowerCase() === s.t.toLowerCase() && y.z.join() === s.z.join()); if (q) q.it.push(...s.it); else o.secs.push(s); }); }); return o; };
  window.ulRead = async () => {
    if (busy) return; busy = true; const b = $('#ulGo'), say = t => { if (b) b.textContent = t; }; if (b) b.disabled = true; const dr = DR, T = [];
    try { for (let i = 0; i < dr.pages.length; i++) { say(`Czytam stronę ${i + 1} z ${dr.pages.length}…`); T.push(await ocrLeaf(flat(await loadImg(dr.pages[i].src)), m => { if (m.status === 'recognizing text') say(`Czytam stronę ${i + 1} z ${dr.pages.length}: ${Math.round(m.progress * 100)}%`); })); } }
    catch (e) { toast('Nie udało się odczytać: ' + (e.message || e), 5000); busy = false; if (b) { b.disabled = false; say('Spróbuj jeszcze raz'); } return; }
    busy = false; if (DR !== dr || !$('#ulGo')) return; dr.raw = T.join('\n\n'); check(merge(T.map(parseFree)));
  };
  window.ulGem = () => {
    sheet(`<h2>Przez Gemini</h2><p>Gemini czyta kolorowe ulotki dużo dokładniej niż telefon.</p><p>1. Skopiuj polecenie.<br>2. W Gemini wklej je i dodaj te same zdjęcia.<br>3. Skopiuj odpowiedź i wklej ją tutaj.</p><button class="b pri" onclick="ulGemC()">📋 Kopiuj polecenie</button><label style="margin-top:12px">Odpowiedź Gemini<textarea id="ulTx" rows="8" placeholder="NAZWA: …"></textarea></label><div class="btns"><button class="b" onclick="ulBack()">Wstecz</button><span style="flex:1"></span><button class="b pri" onclick="ulTxGo()">Dalej</button></div>`);
  };
  window.ulGemC = () => { const no = () => prompt('Skopiuj:', GEM); navigator.clipboard ? navigator.clipboard.writeText(GEM).then(() => toast('Skopiowane')).catch(no) : no(); };
  window.ulBack = () => addSheet();
  window.ulTxGo = () => { const o = parseAny($('#ulTx').value); if (!nItems(o)) return toast('Nie widzę tu żadnej pozycji z ceną'); check(o); };

  // sprawdzenie i zapis
  function check(o) {
    const old = DR.id && mn(DR.id), n = nItems(o); if (old) ['name', 'phone', 'addr', 'hours', 'notes'].forEach(k => { if (old[k]) o[k] = old[k]; });
    const few = DR.pages.length && n < 5;
    sheet(`<h2>Sprawdź ulotkę</h2><p class="${few ? 'warnt' : 'mut'}">${n ? `Odczytane pozycje: <b>${n}</b>. Porównaj ceny z ulotką, telefon potrafi się pomylić.${o.secs.some(s => s.it.some(i => !i.p.length)) ? ` <b>Bez ceny: ${o.secs.reduce((a, s) => a + s.it.filter(i => !i.p.length).length, 0)}</b>, dopisz po ostatniej kresce.` : ''}` : DR.pages.length ? 'Nie udało się odczytać pozycji.' : 'Wpisz nazwę i telefon.'}${few ? ' Spróbuj „Dokładniej: przez Gemini”.' : ''}</p>
      ${DR.pages.length ? `<button class="b" style="width:100%;margin-bottom:10px" onclick="ulGem()">Dokładniej: przez Gemini</button>` : ''}
      <label>Nazwa<input id="ulN" value="${esc(o.name)}" placeholder="np. Pizzeria Roma"></label><label>Telefon<input id="ulP" value="${esc(o.phone)}" inputmode="tel" placeholder="kilka numerów po przecinku"></label>
      <label>Rodzaj<select id="ulK">${KINDS.map(k => `<option value="${k[0]}"${DR.kind === k[0] ? ' selected' : ''}>${k[1]}</option>`).join('')}</select></label>
      <label>Karta: „- nazwa | składniki | ceny”<textarea id="ulC" rows="12" class="ulmono">${esc(toText(o).split('\n').slice(5).join('\n').trim())}</textarea></label>
      <details><summary>Adres, godziny, dowóz</summary><label>Adres<input id="ulA" value="${esc(o.addr)}"></label><label>Godziny<textarea id="ulH" rows="2">${esc(o.hours)}</textarea></label><label>Dowóz i uwagi<textarea id="ulU" rows="2">${esc(o.notes)}</textarea></label></details>
      <div class="btns"><button class="b" onclick="closeSheet()">Anuluj</button><span style="flex:1"></span><button class="b pri" id="ulS">Zapisz</button></div>`);
    $('#ulS').onclick = () => {
      const name = $('#ulN').value.trim(); if (!name) return toast('Wpisz nazwę');
      const p = parseText($('#ulC').value), m = Object.assign({ st: 1 }, old || {}, { name, phone: $('#ulP').value.trim(), kind: $('#ulK').value, addr: $('#ulA').value.trim(), hours: $('#ulH').value.trim(), notes: $('#ulU').value.trim(), secs: p.secs });
      if (JSON.stringify(m).length > 45000) return toast('Karta jest za długa – podziel ją na dwie ulotki', 5000);
      if (DR.pages.length || !old) m.dt = today();
      const x = put('menus', m);
      if (DR.pages.length) { live('files').filter(f => f.ref === x.id).forEach(f => dropFile(f.id)); DR.pages.forEach((g, i) => { const f = put('files', { ref: x.id, child: '', mime: 'image/jpeg', name: 'ulotka ' + (i + 1) + '.jpg', th: g.th, dt: nowLocal(), fid: '', pg: i + 1 }); blobSet(f.id, g.full); FQ.add(f.id); }); saveQ(); uploadFiles(); }
      DR = null; closeSheet(); toast('Zapisane. Na ramce pojawi się do pół minuty'); if (!FR()) openP({ t: 'ulot', id: x.id }); else redraw();
    };
  }
  window.ulEdit = id => { const m = mn(id); DR = { id: '', pages: [], kind: m.kind || 'food' }; const o = JSON.parse(JSON.stringify(Object.assign({ name: '', phone: '', addr: '', hours: '', notes: '', secs: [] }, m))); DR.id = id; check(o); };
  window.ulDel = id => { if (!confirm('Usunąć tę ulotkę razem ze zdjęciami?')) return; live('files').filter(f => f.ref === id).forEach(f => dropFile(f.id)); live('orders').filter(o => o.menu === id).forEach(o => del('orders', o.id)); del('menus', id); if (FR()) { cur = ''; frRender(); } else { pages.pop(); render(); } };

  // podgląd zdjęć ulotki, z powiększaniem
  window.ulPhoto = async (id, i) => {
    const F = live('files').filter(f => f.ref === id).sort((a, b) => (a.pg || 0) - (b.pg || 0)); if (!F.length) return toast('Ta ulotka nie ma zdjęć'); i = ((i || 0) + F.length) % F.length;
    let v = $('#ulV'); if (!v) { v = document.createElement('div'); v.id = 'ulV'; document.body.appendChild(v); }
    v.innerHTML = `<div class="ulvb"><button class="b" onclick="$('#ulV').remove()">✕ Zamknij</button><span style="flex:1;text-align:center">Strona ${i + 1} z ${F.length}</span><button class="b" id="ulZ">Powiększ</button>${F.length > 1 ? `<button class="b" onclick="ulPhoto('${id}',${i + 1})">Druga strona</button>` : ''}</div><div class="ulvi"><p>Wczytuję zdjęcie…</p></div>`;
    if (F.length > 2) v.querySelector('.ulvb .b:last-child').textContent = 'Następna';
    const d = await fileData(F[i]), box = v.querySelector('.ulvi'); if (!v.isConnected || !box.isConnected) return; if (!d) { box.innerHTML = '<p>Zdjęcie jeszcze nie dotarło z telefonu. Spróbuj za chwilę.</p>'; return; }
    box.innerHTML = `<img src="${d}" alt="">`; let z = 0; const im = box.firstChild; const zz = () => { z = (z + 1) % 3; im.style.maxWidth = z ? 'none' : ''; im.style.maxHeight = z ? 'none' : ''; im.style.width = z ? z * 100 + 50 + '%' : ''; $('#ulZ').textContent = z === 2 ? 'Cała strona' : 'Powiększ'; }; $('#ulZ').onclick = zz; im.onclick = zz;
  };

  // ================= zamawianie =================
  const ingr = d => String(d || '').split(/\s*[,;+]\s*|\s+i\s+/).map(x => x.replace(/[().]/g, '').trim()).filter(x => x.length > 1 && x.length < 40);
  const priceAt = (it, i) => it.p.length ? (it.p[i] != null ? it.p[i] : it.p.length === 1 ? it.p[0] : null) : null;
  // dodatki: działy „Dodatki / Sosy” oraz składniki innych pozycji (te bez znanej ceny)
  function extras(m, zi) { const o = new Map(); m.secs.filter(s => s.x).forEach(s => s.it.forEach(i => { if (!o.has(i.n.toLowerCase())) o.set(i.n.toLowerCase(), { n: i.n, p: priceAt(i, zi), g: s.t.replace(/^dodatki:\s*/i, '') }); })); return [...o.values()]; }
  function others(m, sec, it) { const o = new Map(), own = new Set(ingr(it.d).map(x => x.toLowerCase())); sec.it.forEach(i => ingr(i.d).forEach(x => { const k = x.toLowerCase(); if (!own.has(k)) o.set(k, { n: x, c: ((o.get(k) || {}).c || 0) + 1 }); })); return [...o.values()].sort((a, b) => b.c - a.c).slice(0, 24).map(x => x.n); }
  const lineSum = l => l.p == null ? null : round((l.p + (l.add || []).reduce((a, x) => a + (+x.p || 0), 0)) * (l.q || 1));
  const unsure = l => l.p == null || !!l.half || (l.add || []).some(x => x.p == null || x.z);
  const total = L => round(L.reduce((a, l) => a + (lineSum(l) || 0), 0));
  const swaps = l => (l.add || []).filter(a => a.z), bezL = l => (l.no || []).filter(x => !swaps(l).some(a => a.z === x));
  const mods = l => [l.half ? 'pół na pół z: ' + plain(l.half) : '', ...swaps(l).map(a => 'wymienić: ' + a.z + ' na: ' + low(a.n)), bezL(l).length ? 'bez: ' + bezL(l).join(', ') : '', (l.add || []).some(a => !a.z) ? 'dołożyć: ' + l.add.filter(a => !a.z).map(x => low(x.n)).join(', ') : '', l.note || ''].filter(Boolean);
  const TAG = /\s*\(?\b(wege|ostr[ay](?:\s*\d)?)(?![\p{L}])\)?/giu, bare = n => n.replace(TAG, '').trim() || n, tags = n => [/\bwege\b/i.test(n) ? 'wege' : '', ...(n.match(/ostr[ay](?!\p{L})\s*(\d)?/iu) ? ['🌶'.repeat(+(n.match(/ostr[ay]\s*(\d)/i) || [0, 1])[1] || 1)] : [])].filter(Boolean);
  const plain = n => bare(n).replace(/^(\d{1,3})[.)]\s*/, 'numer $1, '), up1 = t => t.charAt(0).toUpperCase() + t.slice(1), low = t => /^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;

  let P0 = null;   // otwarta pozycja
  window.ulItem = (mid, si, ii, lid) => {
    const m = mn(mid), s = m && m.secs[si], it = s && s.it[ii]; if (!it) return;
    const ed = lid && byId('orders', lid); P0 = ed ? Object.assign({ si, ii, mid, lid }, JSON.parse(JSON.stringify(ed))) : { si, ii, mid, zi: Math.max(0, it.p.findIndex(x => x != null)), q: 1, no: [], add: [], half: '', note: '', who: '' };
    itemDlg();
  };
  function itemDlg() {
    const m = mn(P0.mid), s = m.secs[P0.si], it = s.it[P0.ii], I = ingr(it.d), F = food(m), X = s.x ? [] : extras(m, P0.zi), nk = x => x.toLowerCase().replace(/[^\p{L}\d]/gu, ''), O = s.x || !F ? [] : others(m, s, it).filter(x => !X.some(e => nk(e.n) === nk(x))), y = $('#sheet').scrollTop, has = n => P0.add.some(a => a.n === n && !a.z);
    const keep = $('#ulNo'); if (keep) P0.note = keep.value.trim();
    const k = Math.max(it.p.length, 1), line = { p: price0(), add: P0.add, q: P0.q };
    sheet(`<div class="uld"><h2>${esc(bare(it.n))}</h2>${it.d ? `<p class="mut">${esc(it.d)}</p>` : ''}
      ${k > 1 ? `<div class="ulz">${it.p.map((p, i) => `<button class="b${i === P0.zi ? ' pri' : ''}" data-z="${i}"${p == null ? ' disabled' : ''}>${esc(s.z[i] || 'Rozmiar ' + (i + 1))}<b>${p == null ? '–' : zl(p)}</b></button>`).join('')}</div>` : ''}
      ${F && I.length > 1 ? `<h3>Składniki <small>stuknij składnik, który chcecie wyrzucić albo wymienić</small></h3><div class="ulch">${I.map((x, i) => `<button class="${P0.no.includes(x) ? 'no' : ''}" data-no="${i}">${esc(x)}</button>`).join('')}</div>${P0.no.map((x, i) => { const a = P0.add.find(a => a.z === x), G = [...new Set(X.map(e => e.g))]; return `<label class="ulsw">Zamiast „${esc(x)}”<select data-sw="${i}"><option value="">nic, tylko wyrzucić</option>${G.map(g => `<optgroup label="${esc(g || 'Dodatki')}">${X.map((e, j) => e.g === g ? `<option value="x${j}"${a && a.n === e.n ? ' selected' : ''}>${esc(e.n)}${e.p != null ? ' (' + zl(e.p) + ')' : ''}</option>` : '').join('')}</optgroup>`).join('')}${O.length ? `<optgroup label="Z innych dań">${O.map((e, j) => `<option value="o${j}"${a && a.n === e ? ' selected' : ''}>${esc(e)}</option>`).join('')}</optgroup>` : ''}</select></label>`; }).join('')}` : ''}
      ${X.length ? `<h3>Dodatki</h3><div class="ulch">${X.map((x, i) => `${i && X[i - 1].g === x.g ? '' : `<small>${esc(x.g)}</small>`}<button class="${has(x.n) ? 'on' : ''}" data-x="${i}">+ ${esc(x.n)}${x.p != null ? ' <b>' + zl(x.p) + '</b>' : ''}</button>`).join('')}</div>` : ''}
      ${O.length ? `<details${P0.add.some(a => !a.z && O.includes(a.n)) ? ' open' : ''} id="ulOt"><summary>Dołóż inny składnik</summary><div class="ulch">${O.map((x, i) => `<button class="${has(x) ? 'on' : ''}" data-o="${i}">+ ${esc(x)}</button>`).join('')}</div><p class="mut">Dopłaty za te składniki nie ma w ulotce, spytajcie przy zamawianiu.</p></details>` : ''}
      ${F && /pizz/i.test(s.t + m.name) && !s.x ? `<label>Pół na pół z<select id="ulHf"><option value="">– cała taka sama –</option>${halves(m, s).filter(x => x !== it).map(x => `<option${P0.half === x.n ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>` : ''}
      <h3>Dla kogo <small>można pominąć</small></h3><div class="ulwho">${kids().map(c => `<button class="${P0.who === c.id ? 'on' : ''}" data-w="${c.id}">${avatar(c, 46)}<span>${esc(c.name)}</span></button>`).join('')}</div>
      <label>Uwagi<input id="ulNo" value="${esc(P0.note)}" placeholder="${F ? 'np. dobrze wypieczona, pokroić' : 'np. termin, pytanie'}"></label>
      <div class="ulq"><button class="b" data-q="-1">−</button><b>${P0.q}</b><button class="b" data-q="1">+</button><span></span><strong>${line.p == null ? 'cena?' : (unsure(Object.assign({ half: P0.half }, line)) ? 'ok. ' : '') + zl(lineSum(line))}</strong></div>
      <div class="btns">${P0.lid ? '<button class="b danger" id="ulX">Usuń</button>' : ''}<button class="b" onclick="closeSheet()">Anuluj</button><span style="flex:1"></span><button class="b pri" id="ulOk">${P0.lid ? 'Zmień' : 'Dodaj'}</button></div></div>`);
    $('#sheet').scrollTop = y; const on = (q, f) => $$('#sheet ' + q).forEach(b => b.onclick = () => { f(b); itemDlg(); });
    const tog = (n, p) => { const i = P0.add.findIndex(a => a.n === n && !a.z); if (i < 0) P0.add.push({ n, p }); else P0.add.splice(i, 1); };
    on('[data-z]', b => { P0.zi = +b.dataset.z; const E = extras(m, P0.zi); P0.add.forEach(a => { const e = E.find(x => x.n === a.n); if (e) a.p = e.p; }); });
    on('[data-no]', b => { const x = I[+b.dataset.no]; P0.add = P0.add.filter(a => a.z !== x); P0.no = P0.no.includes(x) ? P0.no.filter(y => y !== x) : P0.no.concat(x); });
    on('[data-x]', b => { const x = X[+b.dataset.x]; tog(x.n, x.p); }); on('[data-o]', b => tog(O[+b.dataset.o], null));
    on('[data-w]', b => { P0.who = P0.who === b.dataset.w ? '' : b.dataset.w; }); on('[data-q]', b => { P0.q = Math.max(1, Math.min(50, P0.q + +b.dataset.q)); });
    $$('#sheet [data-sw]').forEach(e => e.onchange = () => { const x = P0.no[+e.dataset.sw], v = e.value, k2 = +v.slice(1), q = v[0] === 'x' ? { n: X[k2].n, p: X[k2].p } : v ? { n: O[k2], p: null } : null; P0.add = P0.add.filter(a => a.z !== x); if (q) P0.add.push(Object.assign(q, { z: x })); itemDlg(); });
    if ($('#ulHf')) $('#ulHf').onchange = e => { P0.half = e.target.value; itemDlg(); };
    if ($('#ulX')) $('#ulX').onclick = () => { del('orders', P0.lid); closeSheet(); redraw(); };
    $('#ulOk').onclick = () => { const l = { k: 'l', menu: P0.mid, n: it.n, sec: s.t, z: k > 1 ? s.z[P0.zi] || 'rozmiar ' + (P0.zi + 1) : s.z[0] || '', zi: P0.zi, p: price0(), q: P0.q, no: P0.no, add: P0.add, half: P0.half, note: $('#ulNo').value.trim(), who: P0.who };
      if (P0.lid) put('orders', Object.assign({}, byId('orders', P0.lid), l)); else put('orders', Object.assign(l, { at: Date.now() })); closeSheet(); toast(P0.lid ? 'Zmienione' : 'Dodane do zamówienia'); redraw(); };
  }
  // pół na pół: liczymy droższą połowę (tak robi większość lokali), cena oznaczona jako przybliżona
  const halves = (m, s) => [].concat(...m.secs.filter(q => q === s || (!q.x && /pizz/i.test(q.t) && q.z.join() === s.z.join())).map(q => q.it));   // druga połowa także z innego działu pizz
  const price0 = () => { const s = mn(P0.mid).secs[P0.si], a = priceAt(s.it[P0.ii], P0.zi), h = P0.half && halves(mn(P0.mid), s).find(x => x.n === P0.half), b = h ? priceAt(h, P0.zi) : null; const d = h && String(mn(P0.mid).notes || '').match(/pół na pół[^\d\n]*(\d+(?:[.,]\d+)?)/i); return a == null ? null : round((b != null ? Math.max(a, b) : a) + (d ? +d[1].replace(',', '.') : 0)); };
  window.ulTick = (ev, mid, si, ii) => { ev.stopPropagation(); const m = mn(mid), s = m && m.secs[si], it = s && s.it[ii]; if (!it) return;
    const el = ev.currentTarget.parentNode, y = el.getBoundingClientRect().top, L = lines(mid).filter(l => l.sec === s.t && l.n === it.n), zi = Math.max(0, it.p.findIndex(x => x != null));
    if (!L.length) put('orders', { k: 'l', menu: mid, n: it.n, sec: s.t, z: it.p.length > 1 ? s.z[zi] || 'rozmiar ' + (zi + 1) : s.z[0] || '', zi, p: priceAt(it, zi), q: 1, no: [], add: [], half: '', note: '', who: '', at: Date.now() });
    else if (L.length === 1 && !mods(L[0]).length && (L[0].q || 1) === 1) { L[0].del = 1; put('orders', L[0]); } else return L.length === 1 ? ulLine(L[0].id) : toast('Ta pozycja jest kilka razy – zmień ją w zamówieniu');
    redraw(); if (!FR()) { const e = document.querySelector(`.uli[data-r="${si}_${ii}"]`); if (e) window.scrollBy(0, e.getBoundingClientRect().top - y); } };
  window.ulLine = lid => { const l = byId('orders', lid), m = l && mn(l.menu); if (!m) return; let si = m.secs.findIndex(s => s.t === l.sec && s.it.some(i => i.n === l.n)); if (si < 0) si = m.secs.findIndex(s => s.it.some(i => i.n === l.n)); if (si < 0) { if (confirm('Tej pozycji nie ma już w ulotce. Usunąć ją z zamówienia?')) { del('orders', lid); redraw(); } return; } ulItem(l.menu, si, m.secs[si].it.findIndex(i => i.n === l.n), lid); };
  window.ulClear = id => { if (!confirm('Wyczyścić całe zamówienie?')) return; lines(id).forEach(l => del('orders', l.id)); redraw(); };
  window.ulAgain = (id, hid) => { const h = byId('orders', hid), m = mn(id); if (!h || !m) return; let ch = 0; h.L.forEach((l, i) => { const s = m.secs.find(s => s.t === l.sec) || {}, it = (s.it || []).find(x => x.n === l.n), p = it && !l.half ? priceAt(it, l.zi || 0) : l.p; if (it && p !== l.p) ch++; put('orders', Object.assign({}, l, { k: 'l', menu: id, p, at: Date.now() + i })); }); toast(ch ? 'Dodane. Ceny są z obecnej ulotki' : 'Dodane do zamówienia'); redraw(); };

  // ---- co powiedzieć ----
  const phones = m => String(m.phone || '').split(/[,\n]/).map(x => x.trim()).filter(x => x.replace(/\D/g, '').length >= 7);
  const age = m => m.dt ? Math.round((Date.now() - new Date(m.dt + 'T12:00')) / 864e5) : 0;
  const opt = () => Object.assign({ way: 'dow', pay: 'karta', addr: '' }, fam().ord || {});
  function speech(m, L) {
    const o = opt(), sum = total(L), un = L.some(unsure);
    if (!food(m)) return ['Dzień dobry, dzwonię w sprawie oferty z ulotki.', ...L.map(l => `${l.n}${l.z ? ', ' + l.z : ''}${l.q > 1 ? ', ' + l.q + ' szt.' : ''}${l.note ? '. ' + l.note : ''}`), 'Czy to jest dostępne i jaka jest cena?'];
    return [`Dzień dobry, chcę złożyć zamówienie ${o.way === 'dow' ? 'z dowozem' : 'z odbiorem na miejscu'}.`,
      ...L.map(l => `${l.q || 1} × ${plain(l.n)}${l.z ? ', ' + l.z : ''}${mods(l).length ? '. ' + mods(l).map(up1).join('. ') : ''}`),
      o.way === 'dow' ? 'Adres: ' + (o.addr || '…') : '', o.way === 'dow' ? `Płatność ${o.pay === 'karta' ? 'kartą' : 'gotówką'} przy odbiorze.` : '',
      L.reduce((a, l) => a + (l.q || 1), 0) > 1 ? `To wszystko, razem sztuk: ${L.reduce((a, l) => a + (l.q || 1), 0)}.` : '', L.some(l => swaps(l).length) ? 'Czy za wymianę składników jest dopłata?' : '',
      `Ile to razem wyjdzie${o.way === 'dow' ? ' z dowozem' : ''} i na kiedy będzie?${sum ? ` (z ulotki: ${un ? 'około ' : ''}${zl(sum)})` : ''}`].filter(Boolean);
  }
  window.ulSay = id => {
    const m = mn(id), L = lines(id), o = opt(), T = phones(m); if (!L.length) return toast('Najpierw wybierzcie coś z karty'); const S1 = speech(m, L), F = food(m);
    const q = T[0] && FR() && typeof qrcode === 'function' ? (() => { const r = qrcode(0, 'M'); r.addData('tel:' + T[0].replace(/[^\d+]/g, '')); r.make(); return r.createSvgTag({ cellSize: 4, margin: 2 }); })() : '';
    sheet(`<div class="uls"><h2>Co powiedzieć</h2>
      ${F ? `<div class="ulz"><button class="b${o.way === 'dow' ? ' pri' : ''}" data-s="way:dow">Dowóz</button><button class="b${o.way === 'odb' ? ' pri' : ''}" data-s="way:odb">Odbiór</button>${o.way === 'dow' ? `<button class="b${o.pay === 'karta' ? ' pri' : ''}" data-s="pay:karta">Karta</button><button class="b${o.pay === 'got' ? ' pri' : ''}" data-s="pay:got">Gotówka</button>` : ''}</div>` : ''}
      <div class="ulbd"><div><ol class="ulsp">${S1.map(x => `<li onclick="this.classList.toggle('ok')">${esc(x)}</li>`).join('')}</ol><p class="mut">Stuknij zdanie, gdy już je powiesz.</p></div><div>
      ${F && o.way === 'dow' && !o.addr ? '<button class="b" onclick="ulAddr()">Wpisz adres dostawy</button>' : ''}
      ${age(m) > 180 ? `<p class="warnt">Ulotka jest z ${esc(fmtD(m.dt))}, ceny mogły się zmienić.</p>` : ''}${m.notes ? `<p class="mut" style="white-space:pre-line">${esc(m.notes)}</p>` : ''}
      ${T.length ? `<div class="ultel"><div>${T.map(t => FR() ? `<b>${esc(t)}</b>` : `<button class="b pri" onclick="aptCall('${t.replace(/[^\d+]/g, '')}')">📞 Zadzwoń ${esc(t)}</button>`).join('')}${m.hours ? `<span class="mut">${esc(m.hours)}</span>` : ''}</div>${q ? `<div class="ulqr">${q}<span>Zeskanuj telefonem,<br>żeby zadzwonić</span></div>` : ''}</div>` : `<p class="warnt">Ta ulotka nie ma numeru telefonu.</p><button class="b" onclick="ulTel('${id}')">Wpisz telefon</button>`}
      </div></div><div class="btns"><button class="b" onclick="closeSheet()">Wróć</button>${FR() ? '' : `<button class="b" onclick="ulShare('${id}')">Wyślij tekst</button>`}${F && o.addr ? '<button class="b" onclick="ulAddr()">Adres</button>' : ''}<span style="flex:1"></span><button class="b pri" onclick="ulChk('${id}')">Zamówione!</button></div></div>`);
    $$('#sheet [data-s]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.s.split(':'), f = fam(); f.ord = Object.assign(opt(), { [k]: v }); put('family', f); ulSay(id); }); S1id = id;
  };
  let S1id = '';
  window.ulAddr = () => { const id = S1id; form('Adres dostawy', [{ k: 'addr', l: 'Ulica, numer, piętro, domofon', ph: 'np. ul. Polna 5/3, domofon 3' }], { addr: opt().addr }, v => { const f = fam(); f.ord = Object.assign(opt(), { addr: v.addr.trim() }); put('family', f); setTimeout(() => ulSay(id), 50); }); };
  window.ulTel = id => form('Telefon', [{ k: 'phone', l: 'Numer (kilka po przecinku)', ph: 'np. 87 428 11 22' }], {}, v => { put('menus', Object.assign({}, mn(id), { phone: v.phone.trim() })); setTimeout(() => ulSay(id), 50); });
  window.ulShare = id => { const m = mn(id), t = speech(m, lines(id)).join('\n'); if (window.N && N.share) N.share(m.name, t); else if (navigator.share) navigator.share({ title: m.name, text: t }).catch(() => { }); else navigator.clipboard.writeText(t).then(() => toast('Skopiowane')); };
  // nic nie zostało pominięte? (gdy ktoś odhacza zdania)
  window.ulChk = id => { const A = $$('#sheet .ulsp li'), n = A.filter(x => !x.classList.contains('ok')); if (n.length && n.length < A.length && !confirm('Nie odhaczone:\n• ' + n.map(x => x.textContent).join('\n• ') + '\n\nCzy to też już powiedziane?')) return; ulDone(id); };
  window.ulDone = id => {
    const m = mn(id), F = food(m);
    sheet(`<h2>Zamówione</h2><p>${F ? 'Za ile minut będzie? Ramka pokaże odliczanie.' : 'Zapisać w historii i wyczyścić listę?'}</p><div class="ulz">${F ? [20, 30, 45, 60, 75, 90].map(x => `<button class="b" data-m="${x}">${x} min</button>`).join('') : ''}</div><div class="btns" style="margin-top:14px"><button class="b" onclick="closeSheet()">Jeszcze nie</button><span style="flex:1"></span><button class="b${F ? '' : ' pri'}" data-m="0">${F ? 'Bez odliczania' : 'Zapisz'}</button></div>`);
    $$('#sheet [data-m]').forEach(b => b.onclick = () => { const L = lines(id), n = +b.dataset.m; closeSheet(); if (!L.length) return redraw();
      put('orders', { k: 'h', menu: id, at: Date.now(), sum: total(L), L: L.map(l => { const { n, sec, z, zi, p, q, no, add, half, note, who } = l; return { n, sec, z, zi, p, q, no, add, half, note, who }; }) }); L.forEach(l => del('orders', l.id)); hist(id).slice(12).forEach(h => del('orders', h.id));
      if (n && typeof cdPut === 'function') cdPut(Date.now() + n * 6e4, m.name); toast('Smacznego!'); redraw(); });
    if (!F) toast('Gotowe do zapisania');
  };

  // ================= widoki =================
  let cur = '', secF = {}, qry = '';
  const often = id => { const c = {}; hist(id).forEach(h => h.L.forEach(l => c[l.n] = (c[l.n] || 0) + (l.q || 1))); return c; };
  const thumb = m => { const f = live('files').filter(f => f.ref === m.id && f.th).sort((a, b) => (a.pg || 0) - (b.pg || 0))[0]; return f ? `<img src="${f.th}" alt="">` : `<span>${food(m) ? '🍕' : '📄'}</span>`; };
  const list = () => { const L = M(); return L.length ? `<div class="ulg">${L.map(m => { const n = lines(m.id).length; return `<button class="card ulc" data-id="${m.id}" onclick="ulOpen('${m.id}')"><div class="ulth">${thumb(m)}</div><div class="ult"><b>${esc(m.name)}</b><span>${esc(phones(m)[0] || 'brak telefonu')}</span><span>${nItems(m) ? nItems(m) + ' ' + plural(nItems(m), 'pozycja', 'pozycje', 'pozycji') : 'tylko zdjęcie'}</span>${n ? `<em>w zamówieniu: ${n}</em>` : ''}</div></button>`; }).join('')}</div>` : `<div class="card"><p>Nie ma jeszcze żadnej ulotki.</p><p class="mut">${FR() ? 'Dodaj ją w telefonie: AS Rodzina → Ulotki → Dodaj ulotkę.' : 'Zrób zdjęcie obu stron, a aplikacja przepisze menu z cenami. Potem wybieracie dania tutaj albo na ramce.'}</p></div>`; };
  const cart = m => { const L = lines(m.id), H = hist(m.id)[0], F = food(m);
    return `<div class="card ulcart"><h2>${F ? 'Zamówienie' : 'Wybrane'}</h2>${L.map(l => `<button class="ull" onclick="ulLine('${l.id}')">${l.who && byId('children', l.who) ? avatar(byId('children', l.who), 34) : ''}<div><b>${l.q > 1 ? l.q + ' × ' : ''}${esc(bare(l.n))}</b><span>${esc([l.z].concat(mods(l)).filter(Boolean).join(' · '))}</span></div><strong>${lineSum(l) == null ? '?' : zl(lineSum(l))}</strong></button>`).join('') || '<p class="mut">Zaznacz kratką, co bierzecie. Stuknij nazwę, żeby od razu zmienić składniki.</p>'}
      ${L.length && F ? '<p class="mut">Stuknij pozycję, żeby wymienić składnik.</p>' : ''}${L.length ? `<div class="ulsum"><span>Razem z ulotki</span><b>${L.some(unsure) ? 'ok. ' : ''}${zl(total(L))}</b></div><button class="b pri" style="width:100%" onclick="ulSay('${m.id}')">Co powiedzieć i zadzwoń</button><button class="b" style="width:100%;margin-top:8px" onclick="ulClear('${m.id}')">Wyczyść</button>` : H ? `<button class="b" style="width:100%" onclick="ulAgain('${m.id}','${H.id}')">To samo co ostatnio</button><p class="mut">${esc(H.L.map(l => (l.q > 1 ? l.q + ' × ' : '') + l.n).join(', '))}</p>` : ''}</div>`; };
  const items = m => { const O = often(m.id), C = {}, sel = secF[m.id] || 0, q = qry.toLowerCase(); lines(m.id).forEach(l => C[l.sec + l.n] = (C[l.sec + l.n] || 0) + (l.q || 1));
    const S2 = m.secs || []; if (!nItems(m)) return `<div class="card"><p>Ta ulotka nie ma przepisanej karty.</p><p class="mut">Obejrzyj zdjęcie albo wpisz pozycje przez „Popraw”.</p></div>`;
    const row = (s, si) => s.it.map((it, ii) => q && !(it.n + ' ' + it.d).toLowerCase().includes(q) ? '' : `<button class="uli${C[s.t + it.n] ? ' on' : ''}" data-r="${si}_${ii}" onclick="ulItem('${m.id}',${si},${ii})"><i onclick="ulTick(event,'${m.id}',${si},${ii})">${C[s.t + it.n] || ''}</i><div><b>${esc(bare(it.n))}</b>${tags(it.n).length ? `<em class="ultg">${tags(it.n).join(' ')}</em>` : ''}${O[it.n] > 1 ? '<em>często bierzecie</em>' : ''}${it.d ? `<span>${esc(it.d)}</span>` : ''}</div><strong>${it.p.length ? it.p.map(p => p == null ? '–' : zl(p).replace(' zł', '')).join(' / ') + ' zł' : '?'}</strong></button>`).join('');
    return `<div class="ulsc">${S2.length > 1 ? `<button class="${sel === 0 ? 'on' : ''}" onclick="ulSec('${m.id}',0)">Wszystko</button>` + S2.map((s, i) => `<button class="${sel === i + 1 ? 'on' : ''}" onclick="ulSec('${m.id}',${i + 1})">${esc(s.t)}</button>`).join('') : ''}</div>${S2.map((s, si) => { if (sel && sel !== si + 1 && !q) return ''; const r = row(s, si); return r ? `<div class="card uls2"><h2>${esc(s.t)}${s.z.length ? `<small>${esc(s.z.join(' / '))}</small>` : ''}</h2>${r}</div>` : ''; }).join('') || '<p class="mut">Nic nie pasuje.</p>'}`; };
  window.ulSec = (id, i) => { secF[id] = i; qry = ''; if (FR() && $('#fr .ulL')) $('#fr .ulL').scrollTop = 0; redraw(); };
  window.ulOpen = id => { if (FR()) { cur = id; frRender(); const v = $('#fr .ulL'); if (v) v.scrollTop = 0; } else openP({ t: 'ulot', id }); };
  window.ulFind = e => { qry = e.value; const id = e.dataset.id; $('#ulIt').innerHTML = items(mn(id)); };
  PAGES.ulot = { title: a => { const m = a && a.id && mn(a.id); return m ? m.name : 'Ulotki'; }, r: a => { const m = a && a.id && mn(a.id);
    if (!m) { cur = ''; return `<button class="b pri" style="width:100%;margin-bottom:12px" onclick="ulNew()">＋ Dodaj ulotkę</button>${list()}`; }
    if (cur !== m.id) { cur = m.id; qry = ''; }
    return `<div class="btns ultop"><button class="b" onclick="ulPhoto('${m.id}')">Zdjęcia</button><button class="b" onclick="ulEdit('${m.id}')">Popraw</button><button class="b" onclick="ulNew('${m.id}')">Nowa wersja</button><button class="b danger" onclick="ulDel('${m.id}')">Usuń</button></div>${cart(m)}${nItems(m) > 12 ? `<input class="ulf" data-id="${m.id}" value="${esc(qry)}" placeholder="Szukaj, np. szynka" oninput="ulFind(this)">` : ''}<div id="ulIt">${items(m)}</div>${lines(m.id).length ? `<button class="b pri ulbar" onclick="window.scrollTo(0,0)">Zamówienie: ${lines(m.id).reduce((a, l) => a + (l.q || 1), 0)} szt. · ${lines(m.id).some(unsure) ? 'ok. ' : ''}${zl(total(lines(m.id)))}</button>` : ''}`; } };
  window.ulSum = () => { const A = new Set(live('orders').filter(o => o.k === 'l').map(o => o.menu)); const L = [...A].map(mn).filter(m => m && !m.del); return { n: M().length, open: L }; };

  if (FR()) {
    const r0 = window.frRender; window.frRender = function () { const a = $('#fr .ulL'), sc = $('#fr .ulsc'), y0 = a && a.dataset.m === cur ? a.scrollTop : 0, sx = sc ? sc.scrollLeft : 0, x = r0.apply(this, arguments); if (frView !== 'ulot') { if (frView === 'home') cur = ''; return x; }
      const y = y0, m = cur && mn(cur);
      $('#fr').innerHTML = m ? `<div class="vbar"><button class="hb" onclick="ulOpen('')">‹</button><h1 style="flex:1">${esc(m.name)}</h1><button class="hb" onclick="ulPhoto('${m.id}')">Zdjęcie ulotki</button></div><div class="ulF"><div class="ulL" data-m="${m.id}">${items(m)}</div><div class="ulR">${cart(m)}</div></div>` : `<div class="vbar"><button class="hb" onclick="frGo('home')">⌂</button><h1 style="flex:1">Ulotki</h1></div><div class="vw ulA">${list()}</div>`;
      if (m) { const v = $('#fr .ulL'); v.scrollTop = y; if ($('#fr .ulsc')) $('#fr .ulsc').scrollLeft = sx; } return x; };
  } else {
    if (typeof TILES !== 'undefined') TILES.push({ k: 'ulot', ic: '🍕', c: '#ff8a5c', t: 'Ulotki', on: "openP({t:'ulot'})" });
    if (window.dashSub) { const s0 = window.dashSub; window.dashSub = () => { const o = s0() || {}, s = ulSum(); o.ulot = [s.open.length ? 'zamówienie: ' + s.open[0].name : s.n ? 'menu i zamawianie' : 'zeskanuj menu', s.open.length ? 1 : 0]; return o; }; }
    const d0 = TABS.dash.r; TABS.dash.r = function () { const h = d0.apply(this, arguments), L = ulSum().open; if (!L.length) return h;
      const c = L.map(m => { const l = lines(m.id); return `<div class="card warm ulD" onclick="openP({t:'ulot',id:'${m.id}'})"><h2>🍕 ${esc(m.name)}</h2><div>${esc(l.map(x => (x.q > 1 ? x.q + ' × ' : '') + x.n).join(', '))}</div><div class="btns"><button class="b pri" onclick="event.stopPropagation();ulSay('${m.id}')">Co powiedzieć i zadzwoń</button></div></div>`; }).join('');
      const i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i); };
  }
  if (typeof TUTS !== 'undefined') TUTS.p_ulot = [['button[onclick="ulNew()"]', 'Zrób zdjęcie obu stron ulotki. Telefon przepisze dania i ceny, a Ty je sprawdzisz przed zapisaniem.'], ['.ulg', 'Tu są zapisane ulotki. Stuknij jedną, żeby zobaczyć kartę i zacząć zamówienie. Te same ulotki są na ramce.'], ['.ulcart', 'Tu zbiera się zamówienie z telefonów i ramki. „Co powiedzieć i zadzwoń” pokazuje gotowe zdania i numer.'], ['.uls2', 'Kratką zaznaczasz, co bierzecie. Stuknięcie w nazwę pozwala wybrać rozmiar, wymienić składnik, dołożyć dodatek i wskazać, dla kogo jest danie.'], ['.ultop', 'Tu obejrzysz zdjęcia ulotki, poprawisz ceny albo wgrasz nowszą wersję.']];

  document.head.insertAdjacentHTML('beforeend', `<style>.ulg{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));grid-gap:12px}.ulc{display:flex;align-items:center;margin:0;text-align:left;font:inherit;color:var(--tx);width:100%}.ulth{width:74px;height:92px;border-radius:12px;overflow:hidden;flex:none;display:flex;align-items:center;justify-content:center;font-size:34px;background:rgba(127,140,170,.16)}.ulth img{width:100%;height:100%;object-fit:cover}.ult{margin-left:14px;min-width:0}.ult b{display:block;font-size:19px}.ult span{display:block;color:var(--mut);font-size:14px;margin-top:2px}.ult em,.uli em{font-style:normal;font-size:12px;font-weight:700;color:#f5b064}
.uli,.ull{display:flex;align-items:center;width:100%;border:0;border-top:1px solid var(--ln);background:none;color:var(--tx);font:inherit;text-align:left;padding:11px 0}.uli>div,.ull>div:not(.av){flex:1;min-width:0;overflow-wrap:anywhere}.uli b,.ull b{font-size:16px}.ull b{display:block}.uli span,.ull span{display:block;color:var(--mut);font-size:13.500px;line-height:1.35}.uli strong,.ull strong{margin-left:10px;font-variant-numeric:tabular-nums;text-align:right;max-width:42%}.uli i{flex:none;width:26px;height:26px;border-radius:8px;border:2px solid var(--mut);margin-right:12px;font-style:normal;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center}.uli.on i{background:#6fdcb4;border-color:#6fdcb4;color:#06231a}.ull .av{margin-right:10px;flex:none}
.uli i{position:relative}.uli i:after{content:'';position:absolute;left:-16px;top:-16px;right:-14px;bottom:-16px}.uli b{display:inline;margin-right:8px}.uli em{white-space:nowrap}.uli em.ultg{color:#6fdcb4;margin-right:8px}.ulsw{margin:4px 0 10px}.ulbar{position:sticky;bottom:96px;width:100%;margin-top:12px;z-index:5}.uls2 h2{display:flex;justify-content:space-between}.uls2 h2 small{font-size:13px;font-weight:400;color:var(--mut)}.ulsum{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid var(--ln);padding:12px 0}.ulsum b{font-size:24px;font-variant-numeric:tabular-nums}.ulsc{display:flex;overflow-x:auto;margin:10px 0;-webkit-overflow-scrolling:touch}.ulsc button,.ulch button{border:1px solid var(--ln);background:rgba(127,140,170,.14);color:var(--tx);font:inherit;font-size:14px;border-radius:99px;padding:9px 15px;margin:0 8px 0 0;white-space:nowrap}.ulsc button.on{background:#6fdcb4;color:#06231a;border-color:#6fdcb4;font-weight:700}.ulf{width:100%;margin-top:10px}.ultop{margin-bottom:12px}
.ulch{display:flex;flex-wrap:wrap}.ulch button{margin:0 8px 8px 0;white-space:normal;text-align:left}.ulch .no{text-decoration:line-through;background:rgba(255,107,107,.22);border-color:#ff7b7b}.ulch .on{background:#6fdcb4;color:#06231a;border-color:#6fdcb4}.ulch small{width:100%;color:var(--mut);margin:4px 0 7px}.uld h3{margin:14px 0 8px}.uld h3 small{font-weight:400;color:var(--mut)}.ulz{display:flex;flex-wrap:wrap}.ulz .b{margin:0 8px 8px 0}.ulz .b b{display:block}.ulwho{display:flex;overflow-x:auto}.ulwho button{border:0;background:none;color:var(--tx);font:inherit;font-size:12.500px;padding:4px 6px;opacity:.6}.ulwho button.on{opacity:1;font-weight:800}.ulwho .on .av{box-shadow:0 0 0 3px #6fdcb4}.ulwho .av{margin:0 auto 4px}.ulwho span{display:block}
.ulq{display:flex;align-items:center;margin:14px 0}.ulq>b{font-size:22px;min-width:46px;text-align:center}.ulq span{flex:1}.ulq strong{font-size:26px;font-variant-numeric:tabular-nums}.ulq .b{min-width:50px;font-size:20px}.ulsp{padding-left:26px;font-size:18px;line-height:1.4}.ulsp li{padding:7px 0}.ulsp li.ok{opacity:.4;text-decoration:line-through}.ultel{display:flex;align-items:center;justify-content:space-between;margin:12px 0}.ultel b{display:block;font-size:34px;font-variant-numeric:tabular-nums}.ultel .b{display:block;margin-bottom:8px}.ultel .mut{white-space:pre-line}.ulqr{text-align:center;font-size:14px}.ulqr svg{background:#fff;border-radius:12px;display:block;margin:0 auto 6px;width:150px;height:150px}.warnt{color:#f5b064}
.ulpg{display:flex;flex-wrap:wrap}.ulpg>div{width:92px;margin:0 10px 10px 0;text-align:center;font-size:13px}.ulpg img{width:92px;height:116px;object-fit:cover;border-radius:10px;display:block}.ulpg span{display:block;margin:4px 0}.ulmono{font-size:14px;line-height:1.45}
#ulV{position:fixed;left:0;top:0;right:0;bottom:0;z-index:100000;background:#0b0f18;color:#f4f6fb;display:flex;flex-direction:column}.ulvb{display:flex;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 12px 10px}.ulvb .b{margin-left:6px;color:#f4f6fb;background:rgba(255,255,255,.14)}.ulvi{flex:1;overflow:auto;text-align:center;min-height:0;-webkit-overflow-scrolling:touch}.ulvi img{max-width:100%;max-height:100%}
#fr .ulA{padding:10px 20px;overflow:auto}#fr .ulg{grid-template-columns:repeat(auto-fill,minmax(360px,1fr))}#fr .ulth{width:120px;height:150px}#fr .ult b{font-size:26px}#fr .ult span{font-size:18px}#fr .ulF{padding:0 20px;display:flex;flex:1;min-height:0;height:calc(100vh - 110px)}#fr .ulL{flex:1;overflow:auto;padding-right:14px;min-width:0}#fr .ulR{width:400px;flex:none;overflow:auto}#fr .uli b,#fr .ull b{font-size:21px}#fr .uli span,#fr .ull span{font-size:16px}#fr .uli strong,#fr .ull strong{font-size:20px}#fr .uli{padding:14px 0}#fr .uli i{width:36px;height:36px;font-size:19px}#fr .ulsc{margin-top:0}#fr .ulsc button{font-size:18px;padding:12px 20px}
html.ramka #fr .ulA .card,html.ramka #fr .ulF .card{background:linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.02) 60%),rgba(62,76,108,.40);border:1px solid rgba(255,255,255,.15);color:#f4f6fb;border-radius:26px;padding:18px;margin-top:0}#fr .ulF .b{font-size:19px;padding:13px 18px;color:#f4f6fb;background:rgba(255,255,255,.12)}#fr .ulF .b.pri{background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a}html.ramka .ulsp{font-size:24px}html.ramka .ulbd{display:flex}html.ramka .ulbd>div:first-child{flex:1;min-width:0;padding-right:24px}html.ramka .ulbd>div:last-child{width:290px;flex:none}html.ramka .ultel{display:block;margin-top:0}html.ramka .ultel b{font-size:32px}html.ramka .ulqr{margin-top:14px}html.ramka .ulqr svg{width:200px;height:200px}html.ramka .uls .mut{font-size:16px}html.ramka .ulch button{font-size:18px;padding:11px 18px}</style>`);
})();
