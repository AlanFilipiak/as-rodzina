// AS Rodzina – dodatki: paragon do wydatków, kieszonkowe (opcja), karta „Co teraz”, gest wstecz, przytrzymanie na osobie, puste ekrany, mniej czerwieni
if (!window.FRAME) {
  // 1) 📷 Paragon → Wydatek (OCR na telefonie, bez internetu)
  window.receiptScan = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment');
    inp.onchange = async () => { const f = inp.files[0]; if (!f) return; toast('Czytam paragon…');
      try { const t = await ocrText(f), flat = t.replace(/[ \t]+/g, ' ');
        const m = flat.match(/(?:SUMA|RAZEM|DO ZAP[ŁL]ATY|TOTAL)[^\d]{0,20}(\d+[,.]\d{2})/i) || [...flat.matchAll(/(\d+[,.]\d{2})\s*(?:PLN|zł)?/gi)].sort((a, b) => parseFloat(b[1].replace(',', '.')) - parseFloat(a[1].replace(',', '.')))[0];
        const shop = (t.split('\n').map(x => x.trim()).find(x => /[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{3,}/.test(x) && !/paragon|nip|fiskal/i.test(x)) || '').slice(0, 40);
        const d = flat.match(/(20\d{2})[-.](\d{2})[-.](\d{2})/) || flat.match(/(\d{2})[-.](\d{2})[-.](20\d{2})/);
        const date = d ? (d[1].length === 4 ? d[1] + '-' + d[2] + '-' + d[3] : d[3] + '-' + d[2] + '-' + d[1]) : today();
        const e = { date, cat: 'Inne', child: '', amount: m ? parseFloat(m[1].replace(',', '.')) : '', note: shop ? 'Paragon: ' + shop : 'Paragon' };
        form('Wydatek z paragonu', [{ k: 'amount', l: 'Kwota (zł) – sprawdź', t: 'number', req: 1 }, { k: 'cat', l: 'Na co', t: 'sel', o: ECATS.map(c => c[0]) }, { k: 'child', l: 'Dla kogo', t: 'sel', o: [['', 'Wszystkie dzieci / rodzina']].concat(kids().map(k => [k.id, k.name])) }, { k: 'date', l: 'Data', t: 'date' }, { k: 'note', l: 'Opis' }], e, v => { put('expenses', Object.assign(e, v)); toast('Zapisano wydatek'); });
      } catch (er) { toast('Nie udało się odczytać: ' + er.message); } };
    inp.click();
  };
  if (PAGES.exp) { const r0 = PAGES.exp.r; PAGES.exp.r = function () { return `<div class="btns" style="margin-bottom:10px"><button class="b pri" style="flex:1" onclick="receiptScan()">📷 Zeskanuj paragon</button><button class="b" onclick="expEdit()">＋ Ręcznie</button></div>` + r0.apply(this, arguments); }; }

  // 2) 💰 Kieszonkowe – tylko gdy włączone w Więcej → Ułatwienia
  if (!COLS.includes('pocket')) COLS.push('pocket'); if (!Array.isArray(D.pocket)) D.pocket = [];
  window.pocketAdd = (kid, sign) => form((sign > 0 ? 'Wpłata' : 'Wydatek') + ' – ' + kidName(kid), [{ k: 'amt', l: 'Kwota (zł)', t: 'number', req: 1 }, { k: 'what', l: sign > 0 ? 'Za co / skąd' : 'Na co', ph: sign > 0 ? 'np. kieszonkowe tygodniowe' : 'np. lody' }], {}, v => { put('pocket', { kid, amt: sign * Math.abs(+v.amt), what: v.what || '', date: today() }); });
  const pocketCard = () => !S.rewards ? '' : `<div class="card"><h2>💰 Kieszonkowe</h2>${kids().map(k => { const L = live('pocket').filter(p => p.kid === k.id).sort((a, b) => (b.date || '').localeCompare(a.date || '')), bal = L.reduce((a, p) => a + (+p.amt || 0), 0);
      return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--ln)">${avatar(k, 34)}<div style="flex:1;min-width:0"><b>${esc(k.name)}</b><div class="mut" style="font-size:12px">${L[0] ? esc(fmtD(L[0].date) + ' · ' + (L[0].amt > 0 ? '+' : '') + fmtN(L[0].amt) + ' zł ' + (L[0].what || '')) : 'brak wpisów'}</div></div><b style="font-size:18px;margin-right:8px">${zl(bal)}</b><button class="b sm" onclick="pocketAdd('${k.id}',1)">＋</button><button class="b sm" onclick="pocketAdd('${k.id}',-1)">−</button></div>`; }).join('')}</div>`;
  if (PAGES.chores) { const c0 = PAGES.chores.r; PAGES.chores.r = function () { return c0.apply(this, arguments) + pocketCard(); }; }

  // 3) Karta „Co teraz” na pulpicie (rano: dziś; wieczorem: jutro)
  const coTeraz = () => {
    const h = new Date().getHours(); if (h < 6 || (h >= 10 && h < 17)) return '';
    const tm = h >= 17, d = new Date(); if (tm) d.setDate(d.getDate() + 1); const ds = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const L = [];
    const wd = ((d.getDay() + 6) % 7) + 1;
    kids().forEach(k => { try { const l = typeof lessonsOf === 'function' && lessonsOf(k.id), r = l && lesDay(l, wd); if (r && r.rows.length) L.push(`<div>${avatar(k, 22)} <b>${esc(k.name)}</b>: lekcje ${esc(r.in.replace(/^0/, ''))}–${esc(r.out.replace(/^0/, ''))} (${r.rows.length})${r.rows.some(x => /wf|basen|pływ/i.test(x.sub)) ? ' · 🎽 spakuj strój' : ''}</div>`); } catch (e) { } });
    live('acts').filter(a => (a.days || []).includes(wd - 1)).slice(0, 6).forEach(a => L.push(`<div>🏃 ${esc(a.name || a.title || '')}${a.time ? ' · ' + esc(a.time) : ''}${a.child ? ' – ' + esc(kidName(a.child)) : ''}${a.pack ? ' · 🎒 ' + esc(a.pack) : ''}</div>`));
    if (!L.length) return '';
    return `<div class="card" style="padding:12px 14px"><div style="font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--pri)">${tm ? '🌙 JUTRO' : '☀️ DZIŚ'}</div><div style="display:grid;gap:4px;margin-top:6px;font-size:14px">${L.join('')}</div></div>`;
  };
  const dz = TABS.dash.r; TABS.dash.r = function () { const h = dz.apply(this, arguments), c = coTeraz(); if (!c) return h; const i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i); };

  // 4) Gest „wstecz”: przesuń palcem od lewej krawędzi
  let sw = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; sw = t.clientX < 22 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = Math.abs(t.clientY - sw.y); sw = null;
    if (dx > 70 && dy < 60) { const ov = document.getElementById('ov'); if (ov && ov.classList.contains('on')) closeSheet(); else if (window.App && App.back) App.back(); else history.back(); } }, { passive: true });

  // 5) Przytrzymaj osobę (zdjęcie u góry) → szybkie akcje
  let lp = 0;
  document.addEventListener('pointerdown', e => { const el = e.target.closest('.pchip,.sick,.sickmini .sm'); if (!el) return;
    const id = ((el.getAttribute('onclick') || '').match(/(?:setPerson\(|S\.person=)'([^']+)'/) || [])[1]; if (!id || !byId('children', id)) return;
    lp = setTimeout(() => { lp = 0; if (navigator.vibrate) navigator.vibrate(30); const k = byId('children', id);
      sheet(`<h2>${avatar(k, 30)} ${esc(k.name)}</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="b" onclick="closeSheet();tempDlg('${id}')">🌡 Temperatura</button><button class="b" onclick="closeSheet();doseDlg({child:'${id}'})">💊 Podaj lek</button><button class="b" onclick="closeSheet();S.person='${id}';go('kids')">📝 Objaw / uraz</button><button class="b" onclick="closeSheet();reportDlg('${id}')">📄 Raport</button></div>${window.quickStrip ? '<div style="margin-top:12px">' + quickStrip(id) + '</div>' : ''}`); }, 520); });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => document.addEventListener(ev, e => { if (lp && (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) { clearTimeout(lp); lp = 0; } }));

  // 6) Puste ekrany: „Brak …” → przycisk dodania obok
  const r1 = render; render = function () { r1.apply(this, arguments); try {
    $$('#main .card').forEach(c => { const em = [...c.querySelectorAll('.mut,p')].find(p => /^Brak\s/.test(p.textContent.trim()) && p.textContent.length < 40); if (!em || em.dataset.hint) return;
      const add = [...c.querySelectorAll('button')].find(b => /^[＋+]/.test(b.textContent.trim())); if (!add) return; em.dataset.hint = 1;
      const b = document.createElement('button'); b.className = 'b sm'; b.style.marginTop = '6px'; b.textContent = '＋ Dodaj pierwszy wpis'; b.onclick = () => add.click(); em.after(b); });
  } catch (e) { } };

  // 7) Mniej czerwieni: „do uzupełnienia” itp. na bursztynowo, czerwony tylko dla gorączki
  document.head.insertAdjacentHTML('beforeend', '<style>.sec-t .al{color:#d97706!important}</style>');
}
