// ---------- Spiżarnia: kod kreskowy ze zdjęcia, nazwa z Open Food Facts, data ważności z opakowania ----------
(() => {
  const okEan = c => { if (!/^(\d{8}|\d{12,13})$/.test(c)) return false; const d = c.split('').map(Number), k = d.pop(); return (10 - d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === k; };
  window.eanOk = okEan;
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  // próbuje całe zdjęcie i środek, w kilku rozmiarach i obrotach – telefon często zapisuje kod bokiem
  window.eanRead = async src => {
    if (!window.ZXing) await loadScript('zxing.min.js');
    const im = await loadImg(src), Z = window.ZXing, H = new Map([[Z.DecodeHintType.TRY_HARDER, true], [Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]]]);
    for (const crop of [1, .6]) for (const size of [1000, 1600, 640]) for (const rot of [0, 90]) {
      const w = im.width * crop, h = im.height * crop, s = Math.min(2, size / Math.max(w, h)), c = document.createElement('canvas'), W = Math.round(w * s), HH = Math.round(h * s);
      c.width = rot ? HH : W; c.height = rot ? W : HH; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180);
      x.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, -W / 2, -HH / 2, W, HH);
      for (const B of [Z.HybridBinarizer, Z.GlobalHistogramBinarizer]) try { const r = new Z.MultiFormatReader(); r.setHints(H); const t = r.decode(new Z.BinaryBitmap(new B(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); if (okEan(t)) return t; } catch (e) { }
      await new Promise(r => setTimeout(r, 0));
    }
    return '';
  };
  const net = async url => { try { if (N && N.get) return JSON.parse(await wzGet(url)); const r = await fetch(url); return await r.json(); } catch (e) { return null; } };
  const qtyOf = s => { const m = String(s || '').toLowerCase().replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/); if (!m) return {}; return m[2] === 'cl' ? { qty: +m[1] * 10, unit: 'ml' } : { qty: +m[1], unit: m[2] }; };
  // najpierw własna pamięć (co raz nazwiesz, apka zna), potem internet
  window.eanFind = async ean => {
    const own = (D.pantry || []).filter(p => p.ean === ean && p.name).sort((a, b) => (b.u || 0) - (a.u || 0))[0];
    if (own) return { src: 'own', name: own.name, unit: own.unit || '', qty: own.pack || '', place: own.place || '' };
    const j = await net('https://world.openfoodfacts.org/api/v2/product/' + ean + '.json?fields=product_name_pl,product_name,brands,quantity');
    if (!j) return { src: 'off' };
    const p = j.product || {}, n = String(p.product_name_pl || p.product_name || '').trim(), b = String(p.brands || '').split(',')[0].trim();
    return n ? Object.assign({ src: 'net', name: n + (b && !n.toLowerCase().includes(b.toLowerCase()) ? ' ' + b : '') }, qtyOf(p.quantity)) : { src: 'none' };
  };
  const go3 = async ean => {
    sheet('<h2>🏷️ Szukam produktu…</h2><p class="mut">Kod: ' + ean + '</p>');
    const f = await eanFind(ean); closeSheet();
    spizEdit(null, { ean, name: f.name || '', qty: f.qty === undefined ? '' : f.qty, unit: f.unit || '', place: f.place || '' });
    toast({ own: 'Znam ten produkt. Dopowiedz datę ważności.', net: 'Znaleziony w internecie. Sprawdź nazwę i dopowiedz datę.', none: 'Nie ma go w bazie. Nazwij go raz, a następnym razem go poznam.', off: 'Brak internetu. Nazwij produkt, zapamiętam kod.' }[f.src], 6000);
  };
  window.spizScan = async () => {
    const fs = await pickFiles('image/*', false, true); if (!fs || !fs[0]) return;
    sheet('<h2>🏷️ Czytam kod…</h2><p class="mut">Zdjęcie powinno być ostre, a kod duży i cały w kadrze.</p>');
    let c = ''; try { c = await eanRead(await readURL(fs[0])); } catch (e) { }
    if (c) return go3(c);
    sheet(`<h2>Nie odczytałem kodu</h2><p class="mut">Zrób zdjęcie bliżej albo przepisz cyfry spod kresek.</p><input id="eanI" inputmode="numeric" placeholder="np. 5901234123457"><div class="btns" style="margin-top:12px"><button class="b" onclick="closeSheet();spizScan()">📷 Jeszcze raz</button><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="eanB">Szukaj</button></div>`);
    $('#eanB').onclick = () => { const v = $('#eanI').value.replace(/\D/g, ''); if (!okEan(v)) return toast('Sprawdź cyfry – taki kod nie istnieje'); go3(v); };
  };

  // ---- data z opakowania ----
  const MON = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
  window.expFind = text => {
    const t = String(text || '').toLowerCase().replace(/o(?=\d)/g, '0').replace(/(\d)o/g, (a, x) => x + '0').replace(/(\d)\s*([.\/-])\s*(?=\d)/g, '$1$2'), out = [], p = v => String(v).padStart(2, '0');
    const add = (d, m, y) => { y = +y < 100 ? 2000 + +y : +y; m = +m; if (m < 1 || m > 12) return; const last = new Date(y, m, 0).getDate(); d = d == null ? last : +d; if (d < 1 || d > last) return; const s = `${y}-${p(m)}-${p(d)}`, k = dN(s) - dN(today()); if (k > -60 && k < 3650) out.push(s); };
    let r = t.replace(/\b(20\d\d)[.\/-](\d{1,2})[.\/-](\d{1,2})\b/g, (a, y, m, d) => { add(d, m, y); return ' '; }).replace(/(?:^|\D)(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d\d|\d\d)(?!\d)/g, (a, d, m, y) => { add(d, m, y); return ' '; });
    r = r.replace(/(\d{1,2})\s*(sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|paz|lis|gru)[a-ząćęłńóśźż]*\s*(20\d\d|\d\d)?/g, (a, d, m, y) => { add(d, MON.indexOf(m === 'paz' ? 'paź' : m) + 1, y || new Date().getFullYear()); return ' '; });
    r.replace(/(?:^|\D)(\d{1,2})[.\/-](20\d\d)(?!\d)/g, (a, m, y) => { add(null, m, y); return ' '; });
    return out.sort().pop() || '';   // na opakowaniu bywa też data produkcji – ważność jest późniejsza
  };
  window.spizDate = async () => {
    const fs = await pickFiles('image/*', false, true); if (!fs || !fs[0]) return; toast('Czytam datę – to chwilę potrwa…', 9000);
    let d = ''; try { d = expFind(await ocrText((await imgPrep(fs[0])).full)); } catch (e) { }
    const e = $('#f_exp'); if (!e) return; if (d) { e.value = d; toast('Odczytałem: ' + fmtD(d) + '. Sprawdź, czy się zgadza.', 6000); } else toast('Nie odczytałem daty – powiedz ją albo wpisz', 5000);
  };

  // ---- „zużyj najpierw”: kończące się produkty + przepis, który ich używa ----
  window.spizSoon = days => live('pantry').filter(p => p.exp && dN(p.exp) - dN(today()) <= days && dN(p.exp) >= dN(today()) && (p.qty === '' || p.qty == null || +p.qty > 0)).sort((a, b) => a.exp.localeCompare(b.exp));
  window.spizIdea = L => { let best = null; live('recipes').forEach(r => { const ing = String(r.ing || '').split('\n').filter(Boolean).map(l => window.rcMetric ? rcMetric(l).name : l); if (!ing.length) return; const n = L.filter(p => ing.some(i => spizFits(p.name, i))).length, h = ing.filter(i => spizHas(i)).length / ing.length; if (n && (!best || n + h > best.s)) best = { r, s: n + h }; }); return best && best.r; };
  if (!window.FRAME) {
    const d0 = TABS.dash.r; TABS.dash.r = function () {
      const h = d0.apply(this, arguments), L = window.hiddenCol && hiddenCol('pantry') ? [] : spizSoon(2); if (!L.length) return h;
      const r = spizIdea(L), c = `<div class="card warm" id="zuz"><h2>⏳ Zużyjcie najpierw</h2><div onclick="openP({t:'spiz'})">${L.slice(0, 5).map(p => `<b>${esc(p.name)}</b> <span class="mut">${p.exp === today() ? 'dziś' : dN(p.exp) - dN(today()) === 1 ? 'jutro' : 'pojutrze'}</span>`).join(' · ')}</div>${r ? `<button class="b" style="margin-top:10px" onclick="rcOpen();rcShow('${r.id}')">🍳 Pomysł: ${esc(r.name)}</button>` : ''}</div>`;
      const i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i);
    };
    const x0 = window.extraAlarms; window.extraAlarms = now => {
      const L = x0 ? x0(now) : [], G = {};
      live('pantry').filter(p => p.exp).forEach(p => { const t = toDate(p.exp + 'T15:00').getTime() - 864e5; if (t > now && t < now + 14 * 864e5) (G[t] || (G[t] = [])).push(p); });
      Object.keys(G).forEach(t => { const r = spizIdea(G[t]); L.push({ id: 'spz' + t, t: +t, ti: '⏳ Jutro kończy się ważność', tx: G[t].map(p => p.name).join(', ') + (r ? '. Pomysł: ' + r.name : '') }); });
      return L;
    };
  }
})();
