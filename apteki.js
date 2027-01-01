'use strict';
/* Apteki w Giżycku – które są teraz otwarte (z wywieszki „Rozkład godzin pracy aptek ogólnodostępnych na terenie powiatu giżyckiego”) */
// godziny: [pon–pt, sob, niedz, święta]; '' = nieczynna; funkcja = zależne od daty; nd* = gwiazdka na wywieszce
const APT = [
  { n: 'Apteka', a: 'ul. Wodociągowa 17', t: '87 428 25 91', h: ['7:30-18:30', '', '', ''] },
  { n: 'Apteka Błękitna', a: 'ul. Jagiełły 14', t: '87 429 81 15', h: ['7:00-20:00', '8:00-16:00', '', ''] },
  { n: 'Apteka Cefarm', a: 'Al. Wojska Polskiego 8', t: '87 428 52 84', h: ['7:30-19:00', '8:00-16:00', '', ''] },
  { n: 'Apteka Cefarm', a: 'ul. Kościuszki 18', t: '87 428 33 03', h: ['8:00-18:00', '8:00-16:00', '', ''] },
  { n: 'Apteka Cefarm', a: 'ul. Warszawska 7', t: '87 428 23 60', h: ['8:00-20:00', '9:00-15:00', '', ''] },
  { n: 'Apteka Centrum', a: 'ul. Jagiełły 1A', t: '87 428 15 64', h: ['9:00-20:00', '9:00-18:00', '10:00-17:00*', ''] },
  { n: 'Apteka Dbam o Zdrowie', a: 'ul. Kazimierza Wielkiego 2', t: '800 110 110', h: ['8:00-20:00', '8:00-20:00', '8:00-20:00*', ''] },
  { n: 'Apteka Dr. Max', a: 'ul. Warszawska 2', t: '87 429 16 55', h: [d => d.getMonth() >= 4 && d.getMonth() <= 7 ? '8:00-20:00' : '8:00-19:00', d => d.getMonth() >= 4 && d.getMonth() <= 7 ? '8:00-20:00' : '8:00-19:00', '11:00-18:00*', ''], sylw: '8:00-13:30', wsob: '8:00-13:30' },
  { n: 'Apteka Gemini', a: 'Plac Grunwaldzki 11', t: '87 428 31 49', h: ['8:00-20:00', '8:00-16:00', '', ''], sylw: '8:00-16:00', wsob: '8:00-14:00' },
  { n: 'Apteka Nowa', a: 'ul. Wodociągowa 15A', t: '87 428 79 09', h: ['8:00-21:00', '8:00-20:00', '8:00-20:00', '9:00-16:00'] },
  { n: 'Apteka Parkowa', a: 'ul. Warszawska 29', t: '87 428 52 83', h: ['8:00-19:00', '', '', ''] }
];
function aptEaster(Y) { const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(Y, mo - 1, da); }
function aptHoliday(d) { // święta ustawowo wolne w Polsce (od 2025 także Wigilia)
  const md = (d.getMonth() + 1) + '-' + d.getDate(); if (['1-1', '1-6', '5-1', '5-3', '8-15', '11-1', '11-11', '12-24', '12-25', '12-26'].includes(md)) return true;
  const e = aptEaster(d.getFullYear()), diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - e) / 864e5); return [0, 1, 49, 60].includes(diff);
}
function aptHours(p, d) {
  const md = (d.getMonth() + 1) + '-' + d.getDate(), e = aptEaster(d.getFullYear()), ws = new Date(e); ws.setDate(e.getDate() - 1);
  if (aptHoliday(d)) return { h: p.h[3], k: 'święto' };
  if (md === '12-31' && p.sylw) return { h: p.sylw, k: 'Sylwester' };
  if (d.toDateString() === ws.toDateString() && p.wsob) return { h: p.wsob, k: 'Wielka Sobota' };
  const dw = d.getDay(), i = dw === 0 ? 2 : dw === 6 ? 1 : 0; let h = p.h[i]; if (typeof h === 'function') h = h(d);
  return { h, k: ['pon–pt', 'sobota', 'niedziela'][i] };
}
const aptMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
function aptState(p, d) {
  const x = aptHours(p, d), now = d.getHours() * 60 + d.getMinutes(); if (!x.h) return { open: false, txt: 'dziś nieczynna', ...x };
  const star = /\*/.test(x.h), [a, b] = x.h.replace('*', '').split('-'), A = aptMin(a), B = aptMin(b);
  if (now < A) return { open: false, soon: A - now <= 60, txt: 'otwiera o ' + a + (star ? ' *' : ''), star, ...x };
  if (now >= B) return { open: false, txt: 'dziś już zamknięta (do ' + b + ')', star, ...x };
  return { open: true, txt: 'otwarta do ' + b + (B - now <= 45 ? ' – zamyka za ' + (B - now) + ' min!' : '') + (star ? ' *' : ''), star, ...x };
}
function aptCall(t) { const u = 'tel:' + t.replace(/\s/g, ''); if (window.N && N.openUrl) N.openUrl(u); else location.href = u; }
// lista dotyczy Giżycka: nowym rodzinom z innych miejscowości jej nie pokazujemy (S.apGz = 0)
function aptCard(full) {
  if (S.apGz === 0) return '';
  const d = new Date(), L = APT.map(p => ({ p, s: aptState(p, d) })), open = L.filter(x => x.s.open).sort((a, b) => aptMin(b.s.h.replace('*', '').split('-')[1]) - aptMin(a.s.h.replace('*', '').split('-')[1]));
  const next = L.filter(x => !x.s.open && /otwiera/.test(x.s.txt)).sort((a, b) => aptMin(a.s.h.replace('*', '').split('-')[0]) - aptMin(b.s.h.replace('*', '').split('-')[0]));
  const row = x => `<div class="it" style="align-items:center"><span class="grow"><b>${esc(x.p.n)}</b> <span class="mut">· ${esc(x.p.a)}</span><br><span style="color:${x.s.open ? '#22c55e' : 'var(--mut)'};font-size:13px">${x.s.open ? '🟢 ' : '⚪ '}${esc(x.s.txt)}</span></span>${window.FRAME ? `<span class="mut" style="font-size:13px">${esc(x.p.t)}</span>` : `<button class="b sm" onclick="aptCall('${x.p.t}')">📞</button>`}</div>`;
  const star = L.some(x => x.s.star) ? '<div class="mut" style="font-size:12px;margin-top:6px">* na wywieszce godziny niedzielne oznaczone gwiazdką – mogą dotyczyć tylko wybranych niedziel; w razie wątpliwości zadzwoń.</div>' : '';
  const tm = new Date(d); tm.setDate(tm.getDate() + 1); tm.setHours(0, 0, 0, 0);
  const tmL = APT.map(p => ({ p, s: aptState(p, tm) })).filter(x => /otwiera/.test(x.s.txt)).sort((a, b) => aptMin(a.s.h.replace('*', '').split('-')[0]) - aptMin(b.s.h.replace('*', '').split('-')[0]));
  tmL.forEach(x => x.s = Object.assign({}, x.s, { txt: 'jutro ' + x.s.txt }));
  const top = open[0] || next[0] || tmL[0], head = top ? `${top.s.open ? '🟢' : '⚪'} <b>${esc(top.p.n)}</b> <span class="mut">${esc(top.p.a)}</span> · <span style="color:${top.s.open ? '#22c55e' : 'var(--mut)'}">${esc(top.s.txt)}</span>` : 'Wszystkie apteki z listy zamknięte do jutra';
  return `<details class="card" style="padding:10px 14px"><summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px"><span style="font-size:20px">💊</span><span class="grow" style="font-size:14px">${head}${open.length > 1 ? ` <span class="mut">+${open.length - 1} otwarte</span>` : ''}</span><span class="mut">▾</span></summary>
    <div style="margin-top:8px">${open.length ? open.map(row).join('') : (next.length ? next : tmL).slice(0, 4).map(row).join('')}</div>${star}
    <div class="btns" style="margin-top:8px"><button class="b sm" onclick="aptAll()">📋 Wszystkie apteki i godziny</button></div>
    <div class="mut" style="font-size:11px;margin-top:6px">Godziny z wywieszki powiatu giżyckiego (12.2026). Dyżurów nocnych na wywieszce nie ma – jeśli dostaniesz grafik dyżurów, dopiszemy go.</div></details>`;
}
function aptAll() {
  const d = new Date(), dn = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'][d.getDay()];
  sheet(`<h2>💊 Apteki w Giżycku</h2><p class="mut">Dziś: ${dn}${aptHoliday(d) ? ' (święto)' : ''}. Zielone – otwarte teraz.</p>${APT.map(p => { const s = aptState(p, d), H = p.h.map(h => typeof h === 'function' ? h(d) : h);
    return `<div class="it" style="align-items:flex-start"><span class="grow"><b style="color:${s.open ? '#22c55e' : 'inherit'}">${s.open ? '🟢' : '⚪'} ${esc(p.n)}</b> <span class="mut">· ${esc(p.a)}</span><br><span style="font-size:13px">pn–pt ${H[0]} · sob ${H[1] || '—'} · nd ${H[2] || '—'} · święta ${H[3] || '—'}${p.sylw ? ' · Sylwester ' + p.sylw : ''}${p.wsob ? ' · Wlk. Sobota ' + p.wsob : ''}</span><br><span class="mut" style="font-size:12px">${esc(s.txt)} · ☎ ${esc(p.t)}</span></span>${window.FRAME ? '' : `<button class="b sm" onclick="aptCall('${p.t}')">📞</button>`}</div>`; }).join('')}
    <div class="row2"><button class="b" onclick="closeSheet()">Zamknij</button></div>`);
}
// karta na górze zakładki Zdrowie (telefon i AS Rodzina na ramce) – na ekranie głównym ramki jej nie ma
if (typeof vKids === 'function') { const k0 = vKids; vKids = function () { return aptCard() + k0.apply(this, arguments).replace(/<button class="b" onclick="openP\(\{t:'sos',id:'[^']+'\}\)">🆘 Karta ICE<\/button>/, '').replace(/<button class="b pri" onclick="openP\(\{t:'flow',id:'[^']+'\}\)">📈 Przebieg[^<]*<\/button>/, ''); }; }
