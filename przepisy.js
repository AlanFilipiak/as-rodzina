// ---------- Przepiśnik: przepisy ze zdjęciami, skalowanie, zakupy, tryb gotowania ----------
(() => {
  const CATS = ['Śniadania', 'Zupy', 'Dania obiadowe', 'Makarony', 'Kolacje', 'Przystawki', 'Sałatki', 'Desery i ciasta', 'Półprodukty i bazy', 'Przetwory', 'Napoje', 'Inne'];
  const OLD = { Obiad: 'Dania obiadowe', Zupa: 'Zupy', 'Śniadanie': 'Śniadania', Kolacja: 'Kolacje', 'Śniadania i kolacje': 'Kolacje', 'Ciasto i deser': 'Desery i ciasta', 'Sałatka': 'Sałatki' };
  const catOf = r => OLD[r.cat] || r.cat || 'Inne';
  const inCat = (r, c) => catOf(r) === c || r.cat2 === c;   // cat2: danie w dwóch działach, np. kanapki na śniadanie i kolację
  const cats = () => CATS.concat([...new Set(all().map(catOf).concat(E ? [E.cat] : []))].filter(c => c && !CATS.includes(c)));
  let F = '';
  let ov = null, V = { v: 'list' }, Q = '', E = null, added = [], timer = 0, lock = null;
  const all = () => live('recipes').sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pl'));
  const pics = ref => live('files').filter(f => f.ref === ref);
  const pic = ref => pics(ref).slice(-1)[0];
  const img = (f, cls) => f ? `<img class="${cls}" data-f="${f.id}" src="${f.th || ''}" alt="">` : '';
  const loadImgs = () => ov.querySelectorAll('img[data-f]').forEach(async e => { const m = byId('files', e.dataset.f); const d = m && await fileData(m); if (d) e.src = d; });

  // ---- ilości ----
  const UNI = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const NUM = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?(?:\\s*[½¼¾⅓⅔])?|[½¼¾⅓⅔])';
  const UNIT = '(?:kg|dag|dkg|g|ml|l|szt\\.?|sztuk[ia]?|łyż(?:ka|ki|ek|eczka|eczki|eczek)|szklan(?:ka|ki|ek)|opak(?:owanie|owania|owań|\\.)?|puszk[ai]|puszek|ząb(?:ek|ki|ków)|szczypt[ay]|pęcz(?:ek|ki|ków))(?![a-ząćęłńóśźż])';
  const val = s => { s = s.trim(); let m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (m) return +m[1] + m[2] / m[3]; m = s.match(/^(\d+)\/(\d+)$/); if (m) return m[1] / m[2]; const u = s.match(/[½¼¾⅓⅔]/); const n = parseFloat(s.replace(',', '.')); return (isNaN(n) ? 0 : n) + (u ? UNI[u[0]] : 0); };
  const fmt = n => { if (n >= 100) return String(Math.round(n / 5) * 5); if (n >= 20) return String(Math.round(n)); const r = Math.round(n * 4) / 4; if (!r) return String(Math.round(n * 100) / 100).replace('.', ','); const w = Math.floor(r), f = { .25: '¼', .5: '½', .75: '¾' }[r - w] || ''; return (w || !f ? w : '') + (w && f ? ' ' : '') + f; };
  // skaluje liczbę na początku linii albo przed jednostką („mąka 500 g”)
  function scale(line, k) {
    if (k === 1 || /na każd/i.test(line)) return line;   // „5 g cukru na każde jabłko” – to proporcja, nie ilość
    const lead = new RegExp('^(\\s*)(' + NUM + ')(\\s*[-–]\\s*(' + NUM + '))?');
    if (lead.test(line)) return line.replace(lead, (m, sp, a, r, b) => sp + fmt(val(a) * k) + (b ? '–' + fmt(val(b) * k) : ''));
    return line.replace(new RegExp('(' + NUM + ')(\\s*' + UNIT + ')', 'i'), (m, a, u) => fmt(val(a) * k) + u);
  }
  function split(line) {
    let m = line.match(new RegExp('^\\s*(' + NUM + '(?:\\s*[-–]\\s*' + NUM + ')?(?:\\s*' + UNIT + ')?)\\s+(.+)$', 'i'));
    if (m) return { qty: m[1].trim(), name: m[2].trim() };
    m = line.match(new RegExp('^(.+?)[\\s:–-]+(' + NUM + '\\s*' + UNIT + ')\\s*$', 'i'));
    return m ? { qty: m[2].trim(), name: m[1].trim() } : { qty: '', name: line.trim() };
  }
  window.rcScale = scale; window.rcSplit = split;

  // ---- ekran ----
  const bar = (title, back, extra = '') => `<div class="rcb">${back ? `<button class="b" onclick="rcBack()">←</button>` : ''}<h2>${title}</h2>${extra}<button class="b" onclick="rcClose()">✕</button></div>`;
  const awake = on => { try { if (!window.FRAME && N && N.keepOn) N.keepOn(on); else if (!N && navigator.wakeLock) { if (on) navigator.wakeLock.request('screen').then(l => lock = l).catch(() => { }); else if (lock) { lock.release(); lock = null; } } } catch (e) { } };
  function draw() {
    if (!ov) return; const top = ov.scrollTop, same = ov.dataset.v === V.v;
    ov.innerHTML = `<div class="rcw">${({ what: vWhat, plan: vPlan, have: vHave, list: vList, one: vOne, cook: vCook, edit: vEdit, imp: vImp, used: vUsed })[V.v]()}</div>`;
    ov.dataset.v = V.v; ov.scrollTop = same ? top : 0; loadImgs(); if (V.v === 'cook') tick();
  }
  const LIT = ['one', 'cook']; let lit = 0;
  const light = () => { const on = !!ov && ov.style.display === 'block' && LIT.includes(V.v); if (on !== !!lit) { awake(on); lit = on; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && lit) { lit = 0; light(); } });
  const go2 = v => { V = v; draw(); light(); hands(); };
  // ramka: w trakcie gotowania nie włączaj wygaszacza
  if (window.FRAME) setInterval(() => { if (lit) document.body.dispatchEvent(new Event('keydown', { bubbles: true })); }, 2e4);
  window.rcOpen = () => { if (!ov) { ov = document.createElement('div'); ov.id = 'rc'; document.body.appendChild(ov); } ov.style.display = 'block'; document.documentElement.classList.add('rcOn'); V = { v: 'list' }; draw(); };
  window.rcClose = () => { if (V.v === 'edit') return rcBack(); if (ov) ov.style.display = 'none'; document.documentElement.classList.remove('rcOn'); light(); hands(); };
  window.rcBack = () => {
    if (V.v === 'edit') { if (!confirm('Wyjść bez zapisywania?')) return; added.forEach(dropFile); return go2(E.id && byId('recipes', E.id) ? { v: 'one', id: E.id, p: E.portions } : { v: 'list' }); }
    if (V.v === 'have' && V.jobs) return rcClose();
    if (V.v === 'used' || V.v === 'cook' || V.v === 'have' || V.v === 'plan') return go2({ v: 'one', id: V.id, p: V.p });
    if (V.v === 'list') return rcClose();
    go2({ v: 'list' });
  };
  const a0 = App.back; App.back = () => { if (ov && ov.style.display === 'block') { rcBack(); return true; } return a0(); };

  // ---- lista ----
  const EMO = [[/jajecz/, '🍳'], [/tost/, '🥪'], [/kanapk/, '🥪'], [/parówk|hot.?dog/, '🌭'], [/kiełbas/, '🌭'], [/placuszk|naleśnik/, '🥞'], [/owsiank|płatki/, '🥣'], [/tortill/, '🌯'], [/hamburger|burger/, '🍔'], [/pizz/, '🍕'], [/bigos/, '🥘'], [/rosół/, '🍜'], [/pomidorow/, '🍅'], [/lasagne/, '🧀'], [/bolognese|spaghetti|carbonara|penne|makaron/, '🍝'], [/kurczak|udka/, '🍗'], [/żeberk/, '🍖'], [/schabow|mielon|kotlet/, '🍛'], [/gulasz|potrawk|rolad/, '🍲'], [/pierogi|kopytka/, '🥟'], [/brownie|murzynek/, '🍫'], [/ciastecz/, '🍪'], [/rogal/, '🥐'], [/gofr/, '🧇'], [/szarlot/, '🍎']];
  const CICO = { 'Zupy': '🥣', 'Dania obiadowe': '🍽️', 'Makarony': '🍝', 'Śniadania': '🍳', 'Kolacje': '🌙', 'Przystawki': '🥨', 'Sałatki': '🥗', 'Desery i ciasta': '🍰', 'Półprodukty i bazy': '🫙', 'Przetwory': '🥒', 'Napoje': '🥤' };
  const emo = r => (EMO.find(e => e[0].test(String(r.name).toLowerCase())) || [0, CICO[catOf(r)] || '🍴'])[1];
  const empty = r => !String(r.ing || '').trim() && !(r.steps || []).length;
  const card = r => `<button class="rcc" onclick="rcShow('${r.id}')">${img(pic(r.id), '') || '<span>' + emo(r) + '</span>'}<div><b>${esc(r.name)}${r.fav ? ' ⭐' : ''}</b><small>${[empty(r) ? 'przepis do uzupełnienia' : '', r.time ? '⏱ ' + esc(r.time) : '', liked(r)].filter(Boolean).join(' · ')}</small></div><i>›</i></button>`;
  const FACE = ['', '😕', '🙂', '😋'];
  const liked = r => Object.entries(r.rate || {}).filter(([id, v]) => v && byId('children', id)).map(([id, v]) => FACE[v] + esc(kidName(id).slice(0, 1))).join(' ');
  window.rcFav = () => { F = F === '*' ? '' : '*'; draw(); };
  const upd = f => { const r = cur(); f(r); put('recipes', r); draw(); };
  window.rcStar = () => upd(r => r.fav = r.fav ? 0 : 1);
  // kolejne stuknięcia: brak → 😋 → 🙂 → 😕 → brak
  window.rcRate = id => upd(r => { const v = (r.rate || {})[id] || 0; r.rate = Object.assign({}, r.rate, { [id]: v ? v - 1 : 3 }); });
  window.rcNext = v => { const r = cur(); r.next = v.trim(); put('recipes', r); toast('Zapisano notatkę'); };
  const extras = r => `<div class="card"><h2>💬 Następnym razem</h2><textarea rows="2" placeholder="np. mniej cukru, piec 5 minut dłużej" onchange="rcNext(this.value)">${esc(r.next || '')}</textarea></div>
    ${kids().length ? `<div class="card"><h2>Komu smakowało?</h2><div class="rcf1">${kids().map(c => `<button class="b" onclick="rcRate('${c.id}')">${FACE[(r.rate || {})[c.id] || 0] || '▫️'} ${esc(c.name)}</button>`).join('')}</div></div>` : ''}`;

  // ---- warianty dania: r.grp = danie główne („Spaghetti”), r.vr = nazwa wariantu ----
  const GRP0 = { rc_ragu: ['Spaghetti', 'Ragù bolognese'], rc_slepe: ['Spaghetti', 'Ślepe (z mąką)'], rc_carbonara: ['Spaghetti', 'Carbonara'] };   // przypisanie na start, można zmienić w edycji
  const grpOf = r => r.grp == null ? (GRP0[r.id] || [''])[0] : r.grp;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const vrOf = r => { if (r.vr) return r.vr; if (r.grp == null && GRP0[r.id]) return GRP0[r.id][1]; const g = grpOf(r).toLowerCase(), n = r.name || ''; return cap((g && n.toLowerCase().startsWith(g) ? n.slice(g.length).replace(/^[\s–:,-]+/, '') : n) || 'Podstawowy'); };
  const sibs = r => { const g = grpOf(r).toLowerCase(); return g ? all().filter(x => grpOf(x).toLowerCase() === g).sort((a, b) => vrOf(a).localeCompare(vrOf(b), 'pl')) : []; };
  const full = r => sibs(r).length > 1 ? grpOf(r) + ' – ' + vrOf(r) : r.name;
  let VO = '';
  window.rcGrp = g => { VO = VO === g ? '' : g; $('#rcg').innerHTML = cards(); loadImgs(); };
  const cntV = n => n + ' ' + plural(n, 'wariant', 'warianty', 'wariantów');
  // przepisy działu: dania z kilkoma wariantami jako jedna, rozwijana pozycja
  const group = R => { const seen = new Set(); return R.map(r => { const S = sibs(r); if (S.length < 2) return card(r); const g = grpOf(r), key = g.toLowerCase(); if (seen.has(key)) return ''; seen.add(key); const open = VO === key;
    const pr = S.find(x => pic(x.id)); return `<button class="rcc rcgr${open ? ' on' : ''}" onclick="rcGrp(${esc(JSON.stringify(key))})">${pr ? img(pic(pr.id), '') : '<span>' + emo({ name: g, cat: r.cat }) + '</span>'}<div><b>${esc(g)}</b><small>${cntV(S.length)}: ${esc(S.map(vrOf).join(', '))}</small></div><i>${open ? '▾' : '▸'}</i></button>${open ? `<div class="rcvs">${S.map(x => card(Object.assign({}, x, { name: vrOf(x) }))).join('')}</div>` : ''}`; }).join(''); };
  const varBar = r => { const S = sibs(r); return `<div class="rcvb">${S.length > 1 ? S.map(x => `<button class="chip${x.id === r.id ? ' on' : ''}" onclick="rcShow('${x.id}')">${esc(vrOf(x))}</button>`).join('') : ''}<button class="chip" onclick="rcVar()">＋ Wariant</button></div>`; };
  window.rcVar = () => {
    const r = cur(), g = (grpOf(r) || prompt('Danie główne, np. Spaghetti:', r.name) || '').trim(); if (!g) return;
    const v = (prompt('Nazwa nowego wariantu, np. Carbonara:') || '').trim(); if (!v) return;
    if (!grpOf(r)) { r.grp = g; put('recipes', r); }
    // kopia składników i kroków jako punkt wyjścia – bez zdjęć, ocen i notatek
    rcEdit(null, { name: g + ' ' + v.charAt(0).toLowerCase() + v.slice(1), grp: g, vr: cap(v), cat: catOf(r), portions: r.portions, yl: r.yl || '', time: r.time || '', ing: r.ing || '', steps: (r.steps || []).map(s => ({ id: uid(), t: s.t })) });
    toast('Skopiowałem składniki – zmień to, co inne');
  };

  // ---- co ugotować z tego, co mam (tylko przepisy z przepiśnika) ----
  let HAVE = '';
  const stem = w => w.slice(0, Math.max(3, w.length - 2));
  const words = s => bare(s).toLowerCase().split(/[\s,]+/).filter(w => w.length > 2);
  function matches() {
    const mine = HAVE.split(/[,;\n]+/).map(words).filter(w => w.length).map(w => w.map(stem));
    const has = (name, list) => list.some(ws => ws.every(s => words(name).some(w => w.startsWith(s))));
    const always = pantry().map(n => words(n).map(stem)).filter(w => w.length);
    return all().map(r => { const N2 = lines(r).map(l => metric(bare(l)).name).filter(Boolean), hit = N2.filter(n => has(n, mine)), miss = N2.filter(n => !has(n, mine) && !has(n, always)); return { r, hit, miss }; })
      .filter(x => x.hit.length).sort((a, b) => a.miss.length - b.miss.length || b.hit.length - a.hit.length);
  }
  window.rcMatches = matches;
  const whatList = () => { if (!HAVE.trim()) return '<p class="mut">Wpisz po przecinku, np. jajka, mleko, mąka.</p>'; const L = matches(); return L.length ? L.map(x => `<div class="card" onclick="rcShow('${x.r.id}')"><b>${esc(x.r.name)}</b><div class="mut">${x.miss.length ? 'brakuje: ' + esc(x.miss.join(', ')) : '✅ masz wszystko'}</div></div>`).join('') : '<p class="mut">Żaden z Waszych przepisów tego nie używa.</p>'; };
  window.rcWhat = () => go2({ v: 'what' });
  window.rcType = v => { HAVE = v; $('#rcw').innerHTML = whatList(); };
  const vWhat = () => bar('Co ugotować?', true) + `<p class="mut">Szukam wśród Waszych przepisów (nie w internecie). To, co masz zawsze (📌), liczy się samo.</p><textarea rows="3" placeholder="co masz w lodówce" oninput="rcType(this.value)">${esc(HAVE)}</textarea><div id="rcw">${whatList()}</div>`;

  let OPEN = []; try { OPEN = JSON.parse(localStorage.getItem('rd_rcopen') || '[]'); } catch (e) { }
  window.rcSec = i => { const c = cats()[i]; OPEN = OPEN.includes(c) ? OPEN.filter(x => x !== c) : OPEN.concat(c); try { localStorage.setItem('rd_rcopen', JSON.stringify(OPEN)); } catch (e) { } $('#rcg').innerHTML = cards(); loadImgs(); };
  const cards = () => {
    const L = all().filter(r => (F !== '*' || r.fav) && (r.name + ' ' + grpOf(r) + ' ' + catOf(r) + ' ' + r.ing).toLowerCase().includes(Q.toLowerCase()));
    if (!L.length) return `<p class="mut">${Q || F ? 'Nic tu nie ma.' : 'Nie ma jeszcze przepisów. Dodaj pierwszy.'}</p>`;
    return cats().map((c, i) => {
      const R = L.filter(r => inCat(r, c)), open = !!(Q || F) || OPEN.includes(c);
      return R.length ? `<button class="rcsec${open ? ' on' : ''}" onclick="rcSec(${i})"><span>${CICO[c] || '🍴'}</span><b>${esc(c)}</b><em>${R.length}</em><i>${open ? '▾' : '▸'}</i></button>${open ? `<div class="rcg">${Q || F ? R.map(card).join('') : group(R)}</div>` : ''}` : '';
    }).join('');
  };
  const vList = () => bar('📖 Przepiśnik', false) + `<div class="btns"><button class="b pri" onclick="rcEdit()">＋ Nowy przepis</button><button class="b" onclick="rcImp()">📋 Wklej gotowy</button></div>
    <input placeholder="🔎 Szukaj po nazwie lub składniku" value="${esc(Q)}" oninput="rcFind(this.value)"><div class="btns"><button class="b${F === '*' ? ' pri' : ''}" onclick="rcFav()">⭐ Ulubione</button><button class="b" onclick="rcWhat()">🤔 Co ugotować?</button></div><div id="rcg">${cards()}</div>`;
  window.rcFind = q => { Q = q; $('#rcg').innerHTML = cards(); loadImgs(); };
  window.rcMove = s => { let c = s.value; if (c === '+') c = (prompt('Nazwa nowego działu:') || '').trim(); if (!c) return draw(); upd(r => { r.cat = c; r.catM = 1; }); toast('Przeniesiono: ' + c); };
  window.rcShow = id => go2({ v: 'one', id, p: (byId('recipes', id) || {}).portions || 4 });

  // ---- przepis ----
  const cur = () => byId('recipes', V.id);
  const k = r => V.p / (r.portions || 4);
  // wiersz zakończony dwukropkiem to nagłówek („Na bezę:”) – widać go w przepisie, ale nie trafia na zakupy
  const allLines = r => String(r.ing || '').split('\n').map(s => s.trim()).filter(Boolean);
  const isHead = l => /:$/.test(l);
  const lines = r => allLines(r).filter(l => !isHead(l));
  // ---- zawsze gramy, kilogramy i mililitry ----
  // [co, g w szklance 250 ml, g w łyżce, g w łyżeczce]; 0 = płyn (liczony w ml)
  const DENS = [[/wod[aęy]|mlek|olej|oliw|ocet|octu|\bsok|win[oa]\b|śmietan|bulion|rum|wódk/, 0], [/ziemniaczan|skrobi/, 180, 12, 4], [/cuk\S* pud|pudr/, 140, 10, 3], [/cuk/, 220, 15, 5], [/mąk|mące/, 160, 10, 3], [/\bs[óo]l/, 300, 18, 6], [/kakao/, 100, 8, 3],
    [/proszk|proszek/, 180, 12, 4], [/\bsod[aęy]/, 220, 15, 5], [/cynamon|papryk[ai] w proszku|pieprz/, 110, 7, 2.5], [/mi[óo]d/, 350, 22, 7], [/masł|margaryn|smalc|smalec/, 230, 14, 5], [/ryż/, 200, 15, 5], [/płatk/, 100, 6, 2], [/bułk\S* tart/, 130, 8, 3], [/kasz/, 190, 14, 5],
    [/orzech|migdał/, 120, 8, 3], [/rodzyn/, 160, 10, 4], [/wi[óo]rk/, 90, 6, 2], [/drożdż/, 150, 10, 4], [/dżem|powideł|powidł/, 320, 20, 7], [/koncentrat/, 280, 17, 6], [/majonez/, 240, 15, 5]];
  const round = n => n >= 50 ? Math.round(n / 5) * 5 : n >= 5 ? Math.round(n) : Math.round(n * 2) / 2;
  const num = (n, u) => n >= 1000 ? String(Math.round(n / 10) / 100).replace('.', ',') + (u === 'g' ? ' kg' : ' l') : String(round(n)).replace('.', ',') + ' ' + u;
  // zwraca { qty, name, from } – from = oryginalna miara, jeśli przeliczona „na oko”
  function metric(line) {
    const l = line.trim().replace(/^pół\s+/i, '½ ').replace(/^(łyżka|łyżeczka|szklanka|kostka)(?=\s)/i, '1 $1');
    let m = l.match(new RegExp('^(' + NUM + ')(?:\\s*[-–]\\s*(' + NUM + '))?\\s*(łyżecz\\S*|łyż\\S*|szklan\\S*|kost\\S*|kg|dag|dkg|g|ml|l)(?![a-ząćęłńóśźż.])\\s+(.+)$', 'i'));
    let a, b, u, name;
    if (m) [, a, b, u, name] = m;
    else { const x = split(l); const y = x.qty.match(new RegExp('^(' + NUM + ')\\s*(kg|dag|dkg|g|ml|l)$', 'i')); if (!y) return Object.assign(x, { from: '' }); a = y[1]; u = y[2]; name = x.name; }
    const n = val(b || a), low = name.toLowerCase(), U = u.toLowerCase();
    const q = (g, unitOut) => ({ qty: num(g, unitOut), name, from: '' });
    if (/^(kg|dag|dkg|g)$/.test(U)) return q(n * ({ kg: 1000, dag: 10, dkg: 10, g: 1 })[U], 'g');
    if (U === 'ml' || U === 'l') return q(n * (U === 'l' ? 1000 : 1), 'ml');
    const from = (b ? a + '–' + b : a) + ' ' + u, D2 = DENS.find(d => d[0].test(low));
    if (/^kost/.test(U)) { const w = /masł|margaryn|smalc|smalec/.test(low) ? 200 : /drożdż/.test(low) ? 100 : 0; return w ? { qty: num(n * w, 'g'), name, from } : { qty: from, name, from: '' }; }
    const i = /^łyżecz/.test(U) ? 3 : /^łyż/.test(U) ? 2 : 1;
    if (D2 && D2[1]) return { qty: num(n * D2[i], 'g'), name, from };
    return { qty: num(n * [0, 250, 15, 5][i], 'ml'), name, from };
  }
  window.rcMetric = metric;
  const ingList = r => allLines(r).map(l => { if (isHead(l)) return `<div class="rci"><b>${esc(l)}</b></div>`; const x = metric(scale(l, k(r))); return `<div class="rci">• <span>${esc((x.qty ? x.qty + ' ' : '') + x.name)}${x.from ? ` <small class="mut">(ok. – ${esc(x.from)})</small>` : ''}</span></div>`; }).join('');
  const srcOf = r => { const m = String(r.src || '').match(/^https:\/\/(?:www\.)?([a-z0-9.-]+)\//i); return m ? `<p class="mut">Według: <a href="${esc(r.src)}" target="_blank" rel="noopener"${N && N.openUrl ? ` onclick="N.openUrl(this.href);return false"` : ''}>${/aniagotuje/.test(m[1]) ? 'Ania Gotuje' : /gordonramsay/.test(m[1]) ? 'Gordon Ramsay' : esc(m[1])}</a></p>` : r.est ? '<p class="mut">Proste danie, ilości orientacyjne. Popraw po swojemu.</p>' : ''; };
  function vOne() {
    const r = cur(); if (!r || r.del) { V = { v: 'list' }; return vList(); }
    return bar(esc(r.name), true, `<button class="b" onclick="rcStar()">${r.fav ? '⭐' : '☆'}</button><button class="b" onclick="rcEdit('${r.id}')">✏️</button>`) + (r.next ? `<div class="card">💬 ${esc(r.next)}</div>` : '') + varBar(r) + img(pic(r.id), 'rcm') + `<label>Dział<select onchange="rcMove(this)">${cats().map(c => `<option${c === catOf(r) ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="+">＋ Nowy dział…</option></select></label>${r.time ? `<p class="mut">⏱ ${esc(r.time)}</p>` : ''}${srcOf(r)}${empty(r) ? `<div class="card">Nie ma jeszcze przepisu. <button class="b pri" style="width:100%;margin-top:8px" onclick="rcEdit('${r.id}')">✏️ Uzupełnij</button></div>` : ''}
      <div class="rcp"><b>${r.yl ? 'Ile razy (' + esc(r.yl) + ')' : 'Porcje'}</b><button class="b" onclick="rcPor(-1)">−</button><strong>${fmt(V.p)}</strong><button class="b" onclick="rcPor(1)">＋</button><button class="b" onclick="rcMul(.5)">×½</button><button class="b" onclick="rcMul(2)">×2</button></div>
      ${k(r) !== 1 ? `<p class="mut">Ilości przeliczone ${r.yl ? 'z przepisu na ' + esc(r.yl) : 'z ' + (r.portions || 4) + ' porcji'}. Czasu pieczenia i formy to nie zmienia.</p>` : ''}
      <div class="card"><h2>Składniki</h2>${ingList(r)}<button class="b pri" style="width:100%;margin-top:10px" onclick="rcHave()">🛒 Na listę zakupów</button><button class="b" style="width:100%;margin-top:8px" onclick="rcShare()">📤 Udostępnij przepis</button>${window.FRAME ? '' : '<button class="b" style="width:100%;margin-top:8px" onclick="rcPlan()">📅 Zaplanuj (jadłospis)</button>'}${window.spizUse && lines(r).length ? '<button class="b" style="width:100%;margin-top:8px" onclick="rcUsed()">🥫 Ugotowane – odejmij ze Spiżarni</button>' : ''}</div>
      ${(r.steps || []).length ? `<button class="b pri rcst" onclick="rcCook()">👩‍🍳 Gotuję!</button><div class="card"><h2>Przygotowanie</h2>${r.steps.map((s, i) => `<div class="rcs"><b>${i + 1}.</b> ${esc(s.t)}${pics(s.id).map(f => img(f, 'rcf')).join('')}</div>`).join('')}</div>` : ''}` + extras(r);
  }
  // układ tekstu jak w „Wklej gotowy”, więc ktoś z AS Rodzina może go od razu wkleić do siebie
  const shareOut = (r, K, p) => ['NAZWA: ' + r.name, r.yl ? '(przepis na ' + fmt(p) + ' × ' + r.yl + ')' : 'PORCJE: ' + fmt(p), r.time ? 'CZAS: ' + r.time : '', 'SKŁADNIKI:',
    ...allLines(r).map(l => { if (isHead(l)) return l; const x = metric(scale(l, K)); return '- ' + (x.qty ? x.qty + ' ' : '') + x.name; }), 'KROKI:', ...(r.steps || []).filter(s => s.t).map((s, i) => (i + 1) + '. ' + s.t)].filter(Boolean).join('\n');
  window.rcShareTxt = () => shareOut(cur(), k(cur()), V.p);
  window.rcShare = () => shareText(cur().name, rcShareTxt());
  window.rcPor = d => { V.p = Math.max(1, Math.round(V.p) + d); draw(); };
  window.rcMul = m => { V.p = Math.max(.5, V.p * m); draw(); };
  // ---- sumowanie ilości na liście zakupów ----
  const bare = s => String(s).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const same = s => bare(s).toLowerCase();
  const unit = u => { u = (u || '').toLowerCase().replace(/\.$/, ''); if (/^łyżecz/.test(u)) return ['łyżeczka', 1]; if (/^łyż/.test(u)) return ['łyżka', 1]; if (/^szklan/.test(u)) return ['szklanka', 1]; if (/^opak/.test(u)) return ['opak.', 1]; if (/^pusz/.test(u)) return ['puszka', 1]; if (/^ząb/.test(u)) return ['ząbek', 1]; if (/^szczypt/.test(u)) return ['szczypta', 1]; if (/^pęcz/.test(u)) return ['pęczek', 1]; if (/^szt/.test(u)) return ['', 1];
    return { kg: ['g', 1000], dag: ['g', 10], dkg: ['g', 10], g: ['g', 1], l: ['ml', 1000], ml: ['ml', 1] }[u] || [u, 1]; };
  const FORMS = { 'łyżka': ['łyżka', 'łyżki', 'łyżek'], 'łyżeczka': ['łyżeczka', 'łyżeczki', 'łyżeczek'], 'szklanka': ['szklanka', 'szklanki', 'szklanek'], 'puszka': ['puszka', 'puszki', 'puszek'], 'ząbek': ['ząbek', 'ząbki', 'ząbków'], 'szczypta': ['szczypta', 'szczypty', 'szczypt'], 'pęczek': ['pęczek', 'pęczki', 'pęczków'] };
  const show = (n, u) => {
    if (u === 'g' && n >= 1000) return String(Math.round(n / 10) / 100).replace('.', ',') + ' kg';
    if (u === 'ml' && n >= 1000) return String(Math.round(n / 10) / 100).replace('.', ',') + ' l';
    if (u === 'g' || u === 'ml') return String(Math.round(n)) + ' ' + u;
    const F2 = FORMS[u]; if (F2) u = F2[n === 1 ? 0 : n % 1 || ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)) ? 1 : 2];
    return fmt(n) + (u ? ' ' + u : '');
  };
  // „20 g” + „30 g” = „50 g”; różnych miar nie przeliczamy: „50 g + 2 łyżki”
  function sum(list) {
    const S3 = {}, rest = [];
    list.filter(Boolean).forEach(q => String(q).split(/\s+\+\s+/).forEach(p => {
      const m = p.trim().match(new RegExp('^(' + NUM + ')(?:\\s*(' + UNIT + '))?$', 'i'));
      if (!m) { if (p.trim() && !rest.includes(p.trim())) rest.push(p.trim()); return; }
      const [u, mul] = unit(m[2]); S3[u] = (S3[u] || 0) + val(m[1]) * mul;
    }));
    return Object.keys(S3).map(u => show(S3[u], u)).concat(rest).join(' + ');
  }
  window.rcSum = sum;
  const onList = name => live('shop').find(s => !s.done && same(s.name || '') === same(name));
  // „zawsze mam w domu” – wspólne dla rodziny
  const pantry = () => fam().pantry || [];
  window.rcPin = name => { const f = fam(), p = f.pantry || [], n = same(name); f.pantry = p.includes(n) ? p.filter(x => x !== n) : p.concat(n); put('family', f); draw(); };

  // ---- sprawdź, czy masz (jeden przepis albo kilka z jadłospisu) ----
  const jobs = () => V.jobs || [{ r: cur(), K: k(cur()) }];
  function need() {
    const G = {};
    jobs().forEach(({ r, K }) => lines(r).forEach(l => {
      const x = metric(bare(scale(l, K))); if (!x.name) return;
      const g = G[same(x.name)] || (G[same(x.name)] = { name: x.name, q: [], by: {} });
      g.q.push(x.qty); (g.by[r.id] || (g.by[r.id] = { n: r.name, q: [] })).q.push(x.qty);
    }));
    return Object.values(G).map(g => Object.assign(g, { qty: sum(g.q) }));
  }
  window.rcHave = () => go2({ v: 'have', id: V.id, p: V.p });
  function vHave() {
    const L = need(), P2 = pantry(), miss = L.filter(x => !P2.includes(same(x.name)) && !(window.spizHas && window.spizHas(x.name))).length;
    return bar('Sprawdź, czy masz', true) + (V.jobs ? `<p class="mut">Z jadłospisu: ${esc(V.jobs.map(j => j.r.name).join(', '))}</p>` : '') + `<p class="mut">Zaznacz to, co masz w domu. Reszta trafi na listę zakupów. 📌 = zawsze mam (sól, olej…).</p>
      <div class="card">${L.map((x, i) => { const o = onList(x.name), pin = P2.includes(same(x.name)), sp = window.spizHas && window.spizHas(x.name); return `<div class="rch2"><label class="rci"><input type="checkbox" class="rck" data-i="${i}" ${pin || sp ? 'checked' : ''} onchange="rcCnt()"><span><b>Mam</b> – ${esc((x.qty ? x.qty + ' ' : '') + x.name)}${sp ? `<small class="mut" style="display:block">🥫 w spiżarni: ${esc(sp.name + ' ' + window.spizAmount(sp))}</small>` : ''}${o ? `<small class="mut" style="display:block">na liście już jest${o.qty ? ': ' + esc(o.qty) : ''}</small>` : ''}</span></label><button class="rcpin${pin ? ' on' : ''}" data-n="${esc(x.name)}" onclick="rcPin(this.dataset.n)">📌</button></div>`; }).join('')}</div>
      <button class="b pri rcst" id="rcGo" onclick="rcShop()">${miss ? '🛒 Dodaj brakujące (' + miss + ')' : '✅ Mam wszystko'}</button>`;
  }
  window.rcCnt = () => { const n = ov.querySelectorAll('.rck:not(:checked)').length; $('#rcGo').textContent = n ? '🛒 Dodaj brakujące (' + n + ')' : '✅ Mam wszystko'; };
  window.rcShop = () => {
    const L = need(), miss = [...ov.querySelectorAll('.rck:not(:checked)')].map(e => L[+e.dataset.i]), pm = prodMap();
    miss.forEach(g => {
      let o = onList(g.name);
      if (!o) { const c = live('catalog').find(s => same(s.name || '') === same(g.name)), p = pm[same(g.name)] || {}; o = { name: g.name, qty: '', shop: p.shop || '', cat: p.cat || (c && c.cat) || 'Inne', done: 0 }; }
      // rc: ile dołożył który przepis (ponowne wysłanie zastępuje), base: to, co wpisano ręcznie
      if (!o.rc || o.qty !== o.rcq) { o.base = o.qty || ''; o.rc = {}; }
      o.rc = Object.assign({}, o.rc); Object.keys(g.by).forEach(id => { o.rc[id] = { q: sum(g.by[id].q), n: g.by[id].n }; });
      o.qty = o.rcq = sum([o.base].concat(Object.values(o.rc).map(v => v.q)));
      o.note = Object.values(o.rc).map(v => v.n).join(', ');
      put('shop', o);
    });
    const done = () => toast(miss.length ? '🛒 Na liście zakupów: ' + miss.length : 'Masz wszystko – nic nie dodałem');
    if (V.jobs) { rcClose(); render(); } else go2({ v: 'one', id: V.id, p: V.p });
    done();
  };

  // ---- pojedynczy posiłek do jadłospisu ----
  window.rcPlan = () => go2({ v: 'plan', id: V.id, p: V.p });
  function vPlan() {
    const r = cur(), meal = catOf(r) === 'Śniadania' ? 'Śniadanie' : catOf(r) === 'Kolacje' ? 'Kolacja' : 'Obiad';
    return bar('Zaplanuj: ' + esc(r.name), true) + `<label>Dzień<input type="date" id="rpd" value="${today()}"></label><label>Posiłek<select id="rpm">${MEALS.map(m => `<option${m === meal ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
      <p class="mut">${r.yl ? 'Ilość: ' + fmt(V.p) + ' × ' + esc(r.yl) : 'Porcje: ' + fmt(V.p)}</p><button class="b pri rcst" onclick="rcPlanGo()">📅 Dodaj do jadłospisu</button>`;
  }
  window.rcPlanGo = () => {
    const r = cur(), date = $('#rpd').value || today();
    put('menu', { date, meal: $('#rpm').value, dish: r.name, rid: r.id, por: V.p });
    go2({ v: 'one', id: V.id, p: V.p }); toast('📅 W jadłospisie: ' + fmtD(date)); if (pages.length) render();
  };
  const recipeOf = m => (m.rid && all().find(r => r.id === m.rid)) || all().find(r => r.name.toLowerCase() === String(m.dish || '').toLowerCase());
  if (!window.FRAME) {
    // zakupy z jadłospisu: tylko dni od dziś, puste dni i dania bez składników pomijamy
    window.menuShop = () => {
      const W = weekDays(menuWk), D = dishes(), J = [];
      live('menu').filter(m => W.includes(m.date) && (menuWk < 0 || m.date >= today())).forEach(m => {
        const r = recipeOf(m), d = !r && D.find(x => x.name.toLowerCase() === String(m.dish).toLowerCase());
        if (r) J.push({ r, K: (m.por || r.portions || 4) / (r.portions || 4) });
        else if (d && d.ing.length) J.push({ r: { id: 'dish_' + d.name, name: d.name, ing: d.ing.map(l => { const [n, q] = String(l).split(/\s+[–-]\s+/); return (q ? q + ' ' : '') + n; }).join('\n') }, K: 1 });
      });
      if (!J.length) return toast('Nie ma zaplanowanych dań ze składnikami');
      rcOpen(); go2({ v: 'have', jobs: J });
    };
  }
  // ---- wpisywanie jadłospisu: jedno okno na cały tydzień, stuknięcie = wpisane, potem samo przechodzi do następnego dnia ----
  {
    const DN = DOW, DNF = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
    const OUT = ['Zamawiamy pizzę', 'Jemy na mieście', 'U dziadków', 'Resztki z wczoraj', 'Każdy sam sobie'], outRx = /zam[aó]wi|na mieście|restaurac|dziadk|babci|resztk|sam sobie|mcdonald|kebab z|na wynos/i;
    const CM = { 'Śniadanie': ['Śniadania'], Obiad: ['Dania obiadowe', 'Zupy', 'Makarony'], Kolacja: ['Kolacje'] };
    let A = null;
    const week = () => { const d = new Date(A.date + 'T12:00'), k = (d.getDay() + 6) % 7; return [...Array(7)].map((_, i) => { const x = new Date(d); x.setDate(d.getDate() - k + i); return isoD(x); }); };
    const at = (d, m) => live('menu').filter(x => x.date === d && x.meal === m), lo = s => String(s || '').trim().toLowerCase();
    const often = () => { const n = {}; live('menu').filter(m => m.meal === A.meal).forEach(m => { const k = lo(m.dish); (n[k] = n[k] || { d: m.dish, n: 0 }).n++; }); return Object.values(n).sort((a, b) => b.n - a.n).slice(0, 6).map(x => x.d); };
    const chip = (name, cls) => `<button class="chip${at(A.date, A.meal).some(m => lo(m.dish) === lo(name)) ? ' on' : ''}${cls || ''}" data-dish="${esc(name)}">${esc(name)}</button>`;
    const sugg = () => { const q = lo(A.q), L = all(), own = dishes().map(d => d.name).filter(n => !L.some(r => lo(r.name) === lo(n)));
      if (q) { const H = srFind([...new Set(L.map(r => r.name).concat(own, live('menu').map(m => m.dish)))], q, n => n).L.slice(0, 12); return `<div class="chips">${H.some(n => lo(n) === q) ? '' : `<button class="chip mnw" data-dish="${esc(A.q.trim())}">＋ Wpisz „${esc(A.q.trim())}”</button>`}${H.map(n => chip(n)).join('')}</div>`; }
      const of = often(), sec = (t, h) => h ? `<div class="mnl">${t}</div><div class="chips">${h}</div>` : '', by = c => L.filter(r => inCat(r, c)).map(r => r.name).sort((a, b) => a.localeCompare(b, 'pl')), first = CM[A.meal] || [], rest = cats().filter(c => !first.includes(c) && !/Półprodukty|Przetwory|Napoje/.test(c));
      const ul = live('menus').map(m => m.name).filter(Boolean).slice(0, 4).map(n => 'Zamawiamy: ' + n);
      return sec('Najczęściej', of.map(n => chip(n)).join('')) + first.map(c => sec(c, by(c).filter(n => !of.some(o => lo(o) === lo(n))).map(n => chip(n)).join(''))).join('') + sec('Poza domem i bez gotowania', OUT.concat(ul).map(n => chip(n, ' mno')).join('')) + `<details class="mnd"${A.more ? ' open' : ''}><summary>Wszystkie inne dania</summary>${rest.map(c => sec(c, by(c).map(n => chip(n)).join(''))).join('')}${sec('Dania i składniki', own.map(n => chip(n)).join(''))}</details>`; };
    const list = () => { const e = $('#mnS'); if (!e) return; e.innerHTML = sugg(); const d = e.querySelector('.mnd'); if (d) d.ontoggle = () => { A.more = d.open; }; };
    function draw2() {
      const W = week(), cur = at(A.date, A.meal), i = W.indexOf(A.date);
      sheet(`<div class="mnh"><h2>${esc(A.meal)}, ${DNF[i]} ${+A.date.slice(8)}.${A.date.slice(5, 7)}</h2><button class="b" id="mnX">Gotowe</button></div>
        <div class="mnt">${MEALS.map(m => `<button class="${m === A.meal ? 'on' : ''}" data-meal="${m}">${m}</button>`).join('')}</div>
        <div class="mnw7">${W.map((d, k) => { const n = at(d, A.meal); return `<button class="${d === A.date ? 'on' : ''}${n.length ? ' has' : ''}" data-day="${d}"><b>${DN[k]}</b><small>${n.length ? esc(n.map(x => x.dish).join(', ')) : +d.slice(8)}</small></button>`; }).join('')}</div>
        ${cur.length ? `<div class="mnc">${cur.map(m => { const r = recipeOf(m); return `<div><b>${esc(m.dish)}</b>${r ? `<button class="b sm" data-rec="${m.id}">Przepis</button>` : ''}<button class="b sm" data-del="${m.id}" aria-label="Usuń ${esc(m.dish)}">✕</button></div>`; }).join('')}<div class="btns"><button class="b sm" id="mnAll">To samo we wszystkie puste dni</button></div></div>` : ''}
        <div class="mni"><input id="mnQ" value="${esc(A.q)}" maxlength="80" placeholder="Wpisz cokolwiek" autocomplete="off" enterkeyhint="done"><button class="b" id="mnM" aria-label="Podyktuj">🎤</button><button class="b pri" id="mnA">Dodaj</button></div><div id="mnS"></div>`);
      list(); const q = $('#mnQ');
      q.oninput = () => { A.q = q.value; list(); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); pick(q.value); } };
      $('#mnA').onclick = () => pick(q.value); $('#mnM').onclick = () => listen('Co jemy?', t => pick(cap(String(t).trim().replace(/[.!]+$/, ''))));
      $('#mnX').onclick = () => { closeSheet(); render(); };
      $('#mnAll') && ($('#mnAll').onclick = () => { let n = 0; week().filter(d => d >= today() && !at(d, A.meal).length).forEach(d => cur.forEach(m => { save(m.dish, d); n++; })); toast(n ? 'Wpisane w puste dni' : 'Nie ma już pustych dni od dziś'); draw2(); });
      $('#sheet').onclick = e => { const b = e.target.closest('button'); if (!b || !A || !$('#mnQ')) return; const x = b.dataset; if (x.dish) pick(x.dish); else if (x.meal) { A.meal = x.meal; A.q = ''; draw2(); } else if (x.day) { A.date = x.day; A.q = ''; draw2(); } else if (x.del) { del('menu', x.del); draw2(); } else if (x.rec) { const m = byId('menu', x.rec), r = recipeOf(m); closeSheet(); rcOpen(); go2({ v: 'one', id: r.id, p: m.por || r.portions || 4 }); } };
    }
    const save = (dish, d) => { const r = all().find(x => lo(x.name) === lo(dish)), m = { date: d || A.date, meal: A.meal, dish: r ? r.name : dish }; if (r) { m.rid = r.id; m.por = r.portions || 4; } else if (outRx.test(dish)) m.out = 1; put('menu', m); };
    function pick(t) {
      t = String(t || '').trim(); if (!t) return toast('Wpisz albo wybierz danie'); const had = at(A.date, A.meal), same = had.find(m => lo(m.dish) === lo(t));
      A.q = ''; if (same) { del('menu', same.id); return draw2(); }   // drugie stuknięcie usuwa
      save(t); const W = week(), i = W.indexOf(A.date), nx = had.length ? null : W.slice(i + 1).find(d => !at(d, A.meal).length);
      toast(t + ' – ' + DNF[i]); if (nx) A.date = nx; const y = $('#sheet').scrollTop; draw2(); $('#sheet').scrollTop = y;
    }
    window.menuAdd = (date, rec, meal) => { A = { date: rec ? rec.date : date || today(), meal: (rec && rec.meal) || meal || 'Obiad', q: '', more: false }; draw2(); };
    // cały poprzedni tydzień do pustych miejsc tego, który jest na ekranie
    window.menuCopy = () => { const W = weekDays(menuWk), Q0 = weekDays(menuWk - 1); let n = 0; const free = {}; W.forEach(d => MEALS.forEach(m => { free[d + m] = !at(d, m).length; })); live('menu').filter(m => Q0.includes(m.date)).forEach(m => { const d = W[Q0.indexOf(m.date)]; if (d < today() || !free[d + m.meal]) return; const o = { date: d, meal: m.meal, dish: m.dish }; ['rid', 'por', 'out'].forEach(k => { if (m[k]) o[k] = m[k]; }); put('menu', o); n++; }); toast(n ? 'Skopiowane posiłki: ' + n : 'Nie ma czego skopiować na dni od dziś'); render(); };
  }

  // ---- gotowanie: jedna czynność na ekran, a przy niej dokładnie to, co trzeba teraz naszykować ----
  // Rozpisane przepisy. Pozycja: [nr kroku w przepisie (zdjęcia), tekst, [składniki]]; składnik = nr wiersza,
  // [nr, ułamek] albo [nr, 'opis ilości']. {125 ml} w tekście przelicza się razem z porcjami.
  // Działa tylko, gdy przepis jest taki jak na początku (skrót FH); po edycji kroki i składniki dobiera auto().
  const FINE = {
    rc_szarlotka: [[0, 'Oddziel żółtka od białek. Żółtka pójdą do ciasta, a białka odstaw na bezę.', [4, 9]], [0, 'Wsyp do miski i wymieszaj.', [0, 1, 2]], [0, 'Dodaj do miski masło i żółtka.', [3, 4]], [0, 'Zagnieć wszystko na jednolite ciasto.', []],
      [1, 'Pokrój jabłka w kostkę i wrzuć do drugiej miski.', [5]], [1, 'Zetrzyj jabłko na dużych oczkach i dodaj do pokrojonych.', [6]], [1, 'Dosyp do jabłek i wymieszaj. Nadzienie gotowe.', [7, 8]],
      [4, 'Włącz piekarnik: 180°C, góra–dół. Niech się nagrzewa.', []], [2, 'Białka ze szczyptą soli ubij na sztywno.', [9, 11]], [2, 'Cały czas ubijaj i dosypuj cukier po trochu.', [10]],
      [3, 'Wyłóż dno formy papierem do pieczenia. Włóż ciasto i ugnieć je na płasko.', []], [3, 'Wysyp na ciasto nadzienie z jabłek i wyrównaj.', []], [3, 'Na wierzch wyłóż ubite białka.', []], [4, 'Wstaw do piekarnika i piecz ok. 40 minut w 180°C, góra–dół.', []]],
    rc_pierogi: [[0, 'Wsyp do miski mąkę i sól.', [0, 4]], [0, 'Wlej olej i połącz go z mąką.', [2]], [1, 'Roztrzep jajko i „schowaj” je w mące, żeby nie ścięło się od razu.', [1]], [2, 'Odczekaj chwilę, a potem wlej gorącą wodę (nie wrzątek).', [3]], [3, 'Wymieszaj wszystko łyżką, bo woda jest gorąca.', []], [3, 'Gdy trochę przestygnie, wyrabiaj ciasto rękami.', []]],
    rc_bigos: [[0, 'Mięso w całości przypraw solą i pieprzem.', [2, 3, 4, [8, 'sól i pieprz']]], [1, 'Pokrój kapustę i wrzuć do dużego garnka.', [5]], [1, 'Zalej kapustę wodą i zagotuj.', []], [2, 'Pokrój cebulę na drobne łódeczki lub kostkę. Odłóż na później.', [0]], [2, 'W drugim garnku rozgrzej olej.', [1]], [3, 'Na gorący olej włóż mięso. Gdy się podsmaży, obróć na drugą stronę.', []],
      [4, 'Kapustę zagotuj łącznie 3 razy, za każdym razem odlewając wodę. Wodę z pierwszego odlania zostaw.', []], [5, 'Do przypieczonego mięsa dorzuć pokrojoną cebulę.', []], [6, 'Gdy cebula się zeszkli, zalej mięso gorącą wodą.', []], [6, 'Przełóż wszystko do piekarnika: 200°C na 2 h.', []], [7, 'Wyjmij mięso, ostudź i pokrój na małe kawałeczki.', []],
      [8, 'Podgrzej mięso. Wlej pomidory i dodaj koncentrat.', [7, 6]], [9, 'Dorzuć kapustę do mięsa i dokładnie wymieszaj.', []], [10, 'Dopraw do smaku. Wszystko musi się zagotować.', [[8, 'sól, pieprz, papryka słodka']]]],
    rc_leniwe: [[0, 'Ubij jajko.', [2]], [0, 'Przetrzyj twaróg przez sito albo rozgnieć widelcem.', [0]], [1, 'Do twarogu dodaj mąkę, ubite jajko i cukier wanilinowy.', [1, 3]], [1, 'Zagnieć ciasto.', []], [2, 'Formuj wałki i krój ukośnie na kluski szerokości 2–3 cm.', []], [3, 'Zagotuj wodę i osól ją.', []], [3, 'Wrzuć kluski na wrzątek i delikatnie mieszaj. Gdy wypłyną, gotuj jeszcze 1–2 minuty.', []], [4, 'Polej masłem i posyp cukrem.', [4]]],
    rc_brownie: [[3, 'Włącz piekarnik: 180°C. Niech się nagrzewa.', []], [0, 'Wbij jajka do miski, dodaj ekstrakt i cukier. Dokładnie wymieszaj.', [5, 6, 4]], [1, 'Połam obie czekolady i roztop je w kąpieli wodnej.', [0, 1]], [1, 'Do roztopionej czekolady dodaj masło.', [3]], [2, 'Do czekolady dolej masę jajeczną.', []], [2, 'Dosyp mąkę i wymieszaj, żeby nie było grudek.', [2]], [3, 'Przełóż do foremki i piecz w 180°C przez 25–30 minut.', []], [3, 'Udekoruj śmietaną i malinami.', [7]]],
    rc_murzynek: [[3, 'Oddziel białka od żółtek.', [3]], [0, 'Roztop w garnku margarynę.', [0]], [0, 'Dodaj mleko i cukier. Mieszaj, aż się rozpuści.', [5, 2]], [1, 'Dodaj kakao, cały czas mieszając. Nie trzeba zagotować.', [4]], [2, 'Odlej ok. {125 ml} masy do polania na wierzch. Resztę ostudź.', []], [5, 'Włącz piekarnik: 180°C z termoobiegiem. Niech się nagrzewa.', []], [3, 'Ubij białka.', []], [4, 'Do ostudzonej masy dodaj żółtka i cukier wanilinowy.', [6]], [4, 'Mąkę wymieszaj z proszkiem do pieczenia i dodaj do masy.', [1, 7]], [4, 'Na koniec dodaj ubite białka.', []], [5, 'Piecz w 180°C z termoobiegiem do 50 minut.', []], [6, 'Polej odlaną wcześniej polewą i zostaw do zastygnięcia.', []], [6, 'Przechowuj w lodówce w folii, wtedy dłużej będzie miękkie.', []]],
    rc_ciasteczka: [[0, 'Rozdrobnij ser i masło.', [1, 2]], [0, 'Dodaj mąkę i połącz na ciasto.', [0]], [0, 'Wstaw ciasto do lodówki na 1 h.', []], [1, 'Obierz jabłka i pokrój.', [3]], [1, 'Wrzuć jabłka na patelnię i dodaj resztę. Praż, aż zrobi się mus.', [4, 5, 6, 7]], [3, 'Włącz piekarnik: 180°C. Niech się nagrzewa.', []], [2, 'Wykrawaj ciastka i na każde nałóż mus.', []], [3, 'Piecz w 180°C przez 15–20 minut.', []], [3, 'Posyp cukrem pudrem.', [8]]],
    rc_rogale: [[0, 'Pokrusz drożdże. Dodaj mąkę do zaczynu i po odrobinie cukru i mleka.', [5, 1, [3, 'odrobina cukru'], [4, 'odrobina mleka']]], [0, 'Zostaw zaczyn w ciepłym miejscu do wyrośnięcia.', []], [1, 'Do miski wsyp mąkę i cukier, dodaj rozdrobnione masło. Siekaj wszystko nożem.', [0, 3, 6]], [2, 'Utrzep jajka, dodaj i dalej siekaj.', [2]], [3, 'Dodaj wyrośnięty zaczyn i ugnieć ciasto ręką.', []], [4, 'Zrób z ciasta kulkę i włóż do lodówki na co najmniej 1 h.', []], [6, 'Włącz piekarnik: 180°C. Niech się nagrzewa.', []], [5, 'Rozwałkuj ciasto cienko.', []], [5, 'Nakładaj powidła i formuj rogale.', [7]], [6, 'Piecz w 180°C do zarumienienia.', []], [6, 'Polej lukrem na zimnej wodzie.', []]],
    rc_gofry: [[0, 'Roztop masło i zostaw do przestudzenia.', [5]], [0, 'Oddziel białka od żółtek.', [3]], [0, 'Do miski z mąką, cukrem i solą dodaj żółtka, przestudzone masło i pierwszą część mleka.', [0, 1, 2, [4, 1 / 3]]], [0, 'Roztrzep na gładką masę, powoli dolewając resztę mleka.', [[4, 2 / 3]]], [1, 'Odstaw ciasto na 5–10 minut.', []], [1, 'W tym czasie rozgrzej gofrownicę i ubij białka.', []], [2, 'Delikatnie wymieszaj białka z ciastem.', []], [3, 'Nałóż ciasto na gofrownicę i piecz 7 minut.', []]]
  };
  const FH = { rc_pierogi: -2090303245, rc_bigos: -2050653708, rc_leniwe: 428438416, rc_brownie: -377895361, rc_murzynek: -1974404303, rc_ciasteczka: -700148448, rc_rogale: -1898488387, rc_gofry: -1737712190, rc_szarlotka: 488634882 };
  const hash = r => { let h = 7; const s = lines(r).join('|') + '#' + (r.steps || []).map(x => String(x.t).trim()).join('|'); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  window.rcHash = r => hash(r);

  // --- dobieranie składników do kroków w pozostałych przepisach ---
  const plain = s => String(s).toLowerCase().replace(/[ąćęłńóśźż]/g, c => 'acelnoszz'['ąćęłńóśźż'.indexOf(c)]);
  const wordsP = s => plain(s).split(/[^a-z]+/).filter(Boolean);
  const IRR = [/^(maka|maki|make|mace|mak)$/, /^masl[aoeu]?m?$/, /^cuk(ier|r[ua]?|rem|rze)$/, /^s[oó]l(i|a)?$/, /^jaj(k[aoiu]?|kiem|kami|ek|a|o)$/, /^bial(k[aoiu]|kiem|kami|ek)$/, /^zolt(k[aoiu]|kiem|kami|ek)$/, /^jabl(k|ek)/, /^(ser|sera|serem|serze|twarog.*)$/, /^mlek/, /^wod[aeyo]/, /^olej/, /^oliw/, /^czosn/, /^marchew|^marchwi/, /^ziemniak/, /^pieprz/, /^kasz[aeyo]/, /^ryz/, /^mies/, /^drozdz/, /^sod[aey]$/, /^prosz/];
  const ADJ = /(ego|ej|ych|ich|ymi|imi|emu|owy|owa|owe|ny|na|ne|ki|ka|kie|ony|ona|one)$/;
  const SKIP = /^(smak|dla$|duz|mal|sredni|drobn|miekk|swiez|gorac|zimn|ciepl|pol|lyz|szkl|szczypt|zabk|zabek|opak|puszk|pecz|sztuk|kawal|lisc|plast|kost)/;
  const MEAT = /karkow|lopatk|bocz|schab|wolow|wieprz|zeber|indyk|kurcza|poledwic|szynk|golonk/, SERVE = /podania|dekorac|posyp|na wierzch/;
  const stemOf = w => IRR.find(x => x.test(w)) || new RegExp('^' + w.slice(0, Math.max(4, w.length - 2)) + '[a-z]{0,4}$');
  // rzeczownik składnika: pierwszy wyraz, który nie jest miarą ani przymiotnikiem
  const keysOf = l => { const n = metric(bare(l)).name; return n.split(/,|\slub\s|\salbo\s|\si\s/).map(p => { const W = wordsP(p).filter(w => w.length > 2 && !SKIP.test(w)); return W.find(w => IRR.some(x => x.test(w))) || W.find(w => !ADJ.test(w)) || W.find(w => !/(ego|ej|ych|ich|owy|owa|owe|ny|na|ne)$/.test(w)) || W[0]; }).filter(Boolean).map(stemOf).concat(MEAT.test(plain(n)) ? [/^mies/] : [], /kurcza/.test(plain(n)) ? [/^kurcza/] : [], /placki tort/.test(plain(n)) ? [/^plac(ek|k)/] : [], /(^|\s)jaj/.test(plain(n)) ? [IRR[5], IRR[6]] : []); };
  // (bez „lookbehind” w wyrażeniu – starszy Safari na iPhonie nie wczytałby całego pliku)
  const pieces = s => { const out = []; String(s).trim().split(/\.\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/).forEach((x, i, a) => { x = x.trim() + (i < a.length - 1 ? '.' : ''); const p = out[out.length - 1]; if (p && /(^|\s|\()(ok|np|tj|itp|min|godz|ew|szt)\.$/i.test(p)) out[out.length - 1] = p + ' ' + x; else if (x) out.push(x); }); return out; };
  function auto(r) {
    const I = []; let head = '';
    allLines(r).forEach(l => { if (isHead(l)) head = l; else I.push({ n: I.length, head, keys: keysOf(l), van: /wanili|puder|pudru/i.test(l), serve: SERVE.test(plain(l)) }); });
    const own = [5, 6].filter(i => I.some(x => String(x.keys[0]) === String(IRR[i])));   // osobno wypisane białka/żółtka: wtedy „jajka” ich nie zastępują
    const heads = [...new Set(I.map(x => x.head))].filter(Boolean), used = {}, out = [];
    (r.steps || []).forEach((s, si) => pieces(s.t).forEach(t => {
      const W = wordsP(t), low = plain(t), all0 = /skladnik|wszystko do miski/.test(low);
      const inHead = h => wordsP(h).some(w => w.length > 3 && W.some(x => stemOf(w).test(x)));
      const twin = (x, H) => H.some(y => y !== x && y.head !== x.head && String(y.keys[0]) === String(x.keys[0]));
      let hit = [];
      if (all0) { const H = heads.filter(inHead); hit = H.length ? I.filter(x => H.includes(x.head)) : heads.length ? [] : I.slice(); }
      if (!hit.length) {
        const sug = i => /^(wanil|pud)/.test(W[i + 1] || ''), at = x => W.findIndex((w, i) => x.keys.some((q, qi) => q.test(w) && !(qi && own.some(o => IRR[o] === q)) && (q !== IRR[2] || (x.van ? sug(i) : !sug(i)))));
        hit = I.filter(x => !(x.serve && !/pole|posyp|podaj|podawaj|udekor|dekor|wierzch/.test(low)) && at(x) >= 0);
        if (W.some((w, i) => IRR[2].test(w) && !sug(i)) && !hit.some(x => !x.van && x.keys.includes(IRR[2]))) hit = hit.concat(I.filter(x => x.van && !x.serve && !hit.includes(x)));
        hit.forEach(x => { x.bit = /^odrobin/.test(W[at(x) - 1] || ''); });
        // ten sam składnik w dwóch częściach przepisu: wygrywa część, z której są pozostałe składniki kroku
        const H = heads.filter(inHead), all = hit, sure = H.length ? H : all.filter(x => !twin(x, all)).map(x => x.head);
        hit = all.filter(x => !twin(x, all) || !sure.length || sure.includes(x.head));
      }
      const rest = /reszt|pozostal/.test(low);
      const ref = hit.filter(x => !used[x.n] || (rest && used[x.n] === 2)).map(x => { const again = used[x.n], bit = x.bit && !all0; used[x.n] = bit && !again ? 2 : 1; return again ? [x.n, 'reszta'] : bit ? [x.n, 'część'] : x.n; });
      out.push([si, t, ref]);
    }));
    return { S: out, left: I.filter(x => !used[x.n]).map(x => x.n) };
  }
  window.rcAuto = auto;
  const plan = r => FINE[r.id] && FH[r.id] === hash(r) ? { S: FINE[r.id], left: [], fine: 1 } : auto(r);
  const amount = (r, ref) => {
    const n = ref instanceof Array ? ref[0] : ref, m = ref instanceof Array ? ref[1] : 1, l = lines(r)[n]; if (l == null) return null;
    if (typeof m === 'string' && m !== 'reszta' && m !== 'część') return { qty: '', name: m, from: '' };
    const x = metric(scale(l, k(r) * (typeof m === 'number' ? m : 1)));
    if (k(r) !== 1) x.name = x.name.replace(/\s*\([^)]*\d[^)]*\)/g, '');   // „(ok. 300 g)” dotyczy tylko oryginalnej ilości
    return typeof m === 'string' ? { qty: m, name: x.name, from: x.qty ? 'z ' + x.qty : '' } : x;
  };
  const prep = (r, refs, title, key) => { const L = refs.map(x => amount(r, x)).filter(Boolean); return L.length ? `<div class="card rcpr"><h2>${title}</h2>${L.map((x, i) => `<button class="rcpi${(V.ck || {})[key + i] ? ' on' : ''}" onclick="rcTick(this,'${key + i}')"><i></i>${x.qty ? `<b>${esc(x.qty)}</b>` : ''}<span>${esc(x.name)}${x.from ? ` <small class="mut">(${/^z /.test(x.from) ? '' : 'ok. – '}${esc(x.from)})</small>` : ''}</span></button>`).join('')}</div>` : ''; };
  window.rcTick = (e, key) => { V.ck = V.ck || {}; V.ck[key] = !V.ck[key]; e.classList.toggle('on', V.ck[key]); };
  window.rcCook = () => go2({ v: 'cook', id: V.id, p: V.p, i: 0, ck: {} });
  window.rcStep = d => { V.i += d; draw(); ov.scrollTop = 0; };
  function vCook() {
    const r = cur(), P1 = plan(r), S2 = P1.S; if (!S2.length) return bar('Gotowanie', true) + '<p class="mut">Ten przepis nie ma jeszcze kroków.</p>';
    V.i = Math.max(0, Math.min(V.i, S2.length - 1));
    const [si, t0, refs] = S2[V.i], src = r.steps[si] || {}, next = S2[V.i + 1];
    const put1 = s => s.replace(/\{([^}]+)\}/g, (m, q) => metric(scale(q + ' x', k(r))).qty), t = put1(t0);
    const m = t.match(/(\d+)\s*(?:[-–]\s*\d+\s*)?(min|h(?![a-z])|godz)/i), min = m ? +m[1] * (/^min/i.test(m[2]) ? 1 : 60) : 0;
    const own = k(r) !== 1 && !P1.fine && /\d\s*(g|dag|kg|ml|l|łyż\S*|szkl\S*)(?![a-ząćęłńóśźż])/i.test(t);
    return bar(`Krok ${V.i + 1} z ${S2.length}`, true) + vHands() + `<div class="rcpg"><i style="width:${Math.round((V.i + 1) / S2.length * 100)}%"></i></div><div id="rcTl"></div>`
      + (r.next && !V.i ? `<div class="card">💬 ${esc(r.next)}</div>` : '') + prep(r, refs, 'Naszykuj', V.i + '_') + `<div class="rcbig">${esc(t)}</div>${own ? '<p class="mut">Ilości wpisane w treści kroku są z oryginalnego przepisu, bez przeliczenia.</p>' : ''}${pics(src.id).map(f => img(f, 'rcm')).join('')}
      ${min ? `<button class="b rcst" onclick="rcTimer(${min})">⏱ Włącz minutnik: ${/^min/i.test(m[2]) ? min + ' min' : m[1] + ' h'}</button>` : ''}
      ${next ? `<p class="mut rcnx">Potem: ${esc(put1(next[1]))}</p>` : ''}
      ${!V.i && P1.left.length ? prep(r, P1.left, 'Przyda się też', 'x_') : ''}
      <details class="card"><summary>Wszystkie składniki</summary>${ingList(r)}</details>
      <div class="rcn rcns"><button class="b" ${V.i ? '' : 'disabled'} onclick="rcStep(-1)">← Wstecz</button>${next ? '<button class="b pri" onclick="rcStep(1)">Dalej →</button>' : '<button class="b pri" onclick="rcUsed(1)">✅ Gotowe!</button>'}</div>`;
  }
  // ---- bez rąk: „następna strona”, „wstecz”, „minutnik 10 minut” ----
  const WR = window.SpeechRecognition || window.webkitSpeechRecognition, canHear = () => N ? !!(N.handsOk && N.handsOk()) : !!WR;
  let hOn = false, hSt = '', hTx = '', hT = 0, wr = null, wBad = 0;
  const HMSG = { slucham: 'Słucham: „następna strona”, „wstecz”, „włącz minutnik”', zgoda: 'Zezwól aplikacji na mikrofon', siec: 'Brak internetu. Próbuję dalej…', blad: 'Mikrofon nie odpowiada. Próbuję dalej…' };
  const vHands = () => !canHear() ? '' : `<button class="rchd${ST.get('rcVoice', 0) ? ' on' : ''}" id="rcHd" role="switch" aria-checked="${!!ST.get('rcVoice', 0)}" onclick="rcHands()">${hIn()}</button>`;
  const hIn = () => { const on = ST.get('rcVoice', 0); return `<i>🎤</i><span><b>${on ? 'Sterowanie głosem włączone' : 'Włącz sterowanie głosem'}</b><small>${on ? esc(hTx || HMSG[hSt] || 'Uruchamiam mikrofon…') : 'Zmieniaj kroki bez dotykania ekranu'}</small></span>`; };
  const hDraw = () => { const e = $('#rcHd'); if (e) { e.innerHTML = hIn(); e.classList.toggle('on', !!ST.get('rcVoice', 0)); e.setAttribute('aria-checked', !!ST.get('rcVoice', 0)); } };
  const hOff = why => { ST.set('rcVoice', 0); hands(); if (why) toast(why, 6000); };
  // jedyne miejsce, które włącza i wyłącza mikrofon: działa tylko na ekranie gotowania
  const hands = () => {
    const want = !!ov && ov.style.display === 'block' && V.v === 'cook' && !!ST.get('rcVoice', 0) && canHear() && !document.hidden;
    if (want !== hOn) { hOn = want; hSt = hTx = ''; clearTimeout(hT); if (N) N.hands(want); else want ? web() : webOff(); }
    hDraw();
  };
  const webOff = () => { const x = wr; wr = null; if (x) { x.onend = x.onresult = x.onerror = null; try { x.abort(); } catch (e) { } } };
  const web = () => {
    webOff(); const x = wr = new WR(); let id = Date.now(); x.lang = 'pl-PL'; x.interimResults = true; x.continuous = true;
    x.onstart = () => App.hearState('slucham');
    x.onresult = e => { wBad = 0; const q = e.results[e.results.length - 1]; App.hear(id + ':' + (e.results.length - 1), q[0].transcript, q.isFinal); };
    x.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { webOff(); hOff('Ta przeglądarka nie pozwala aplikacji słuchać. Sprawdź zgodę na mikrofon.'); } else if (e.error === 'network' && ++wBad > 3) { webOff(); hOff('Rozpoznawanie mowy nie działa na tym urządzeniu.'); } };
    x.onend = () => { if (hOn && wr === x) setTimeout(() => { if (hOn && wr === x) web(); }, 400); };
    try { x.start(); } catch (e) { hOff('Nie udało się włączyć mikrofonu.'); }
  };
  window.rcHands = () => { ST.set('rcVoice', ST.get('rcVoice', 0) ? 0 : 1); hands(); };
  document.addEventListener('visibilitychange', () => setTimeout(hands, document.hidden ? 0 : 500));
  { const r0 = App.resume; App.resume = function () { const x = r0 && r0.apply(this, arguments); if (hOn && N) N.hands(true); return x; }; }   // Android wyłącza nasłuch przy każdym wyjściu z aplikacji
  App.hearPerm = ok => { if (ok) { if (hOn && N) N.hands(true); } else hOff('Bez zgody na mikrofon sterowanie głosem nie zadziała. Włącz ją w ustawieniach aplikacji w telefonie.'); };
  App.hearState = s => { if (s === 'brak' || s === 'jezyk') return hOff(s === 'brak' ? 'Na tym urządzeniu nie ma rozpoznawania mowy Google.' : 'Rozpoznawanie mowy nie ma języka polskiego. Dodaj go w ustawieniach głosu Google.'); hSt = s; if (s !== 'slucham') hTx = ''; hDraw(); };
  const NUMW = { jedna: 1, jedno: 1, dwie: 2, dwa: 2, trzy: 3, cztery: 4, piec: 5, szesc: 6, siedem: 7, osiem: 8, dziewiec: 9, dziesiec: 10, dwanascie: 12, pietnascie: 15, dwadziescia: 20, trzydziesci: 30, czterdziesci: 40 };
  // zwraca [polecenie, pewne?]; pojedyncze słowo („dalej”) liczy się tylko jako cała krótka wypowiedź, żeby zwykła rozmowa nie zmieniała kroków
  const command = t => {
    const s = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/), a = s.slice(-5).join(' '), few = s.length <= 2;
    let m; if (/(zatrzymaj|wylacz|skasuj|stop) (minutnik|alarm|czas)/.test(a)) return ['tstop', 1];
    if (m = a.match(/minutnik(?: na)? ([a-z0-9]+) minut/)) { const n = +m[1] || NUMW[m[1]]; if (n) return ['t' + n, 1]; }
    if (/(wlacz|ustaw|nastaw|start) minutnik$/.test(a)) return ['timer', 0];
    if (/(nastepn\w*|kolejn\w*) (strona|strone|krok)$/.test(a)) return ['next', 1];
    if (/(poprzedni\w*) (strona|strone|krok)$/.test(a)) return ['back', 1];
    if (/(wylacz|koniec) (mikrofon|nasluchiwani\w*|sluchani\w*)$/.test(a) || /nie sluchaj$/.test(a)) return ['off', 1];
    if (few && /^(dalej|nastepn\w*|kolejn\w*|no dalej|ok dalej)$/.test(s.join(' '))) return ['next', 0];
    if (few && /^(wstecz|wroc|cofnij|poprzedni\w*|do tylu)$/.test(s.join(' '))) return ['back', 0];
    return null;
  };
  window.rcCommand = command;
  let hDone = '', hLast = 0;
  const hRun = (sid, c, t) => {
    if (sid === hDone || Date.now() - hLast < 700 || V.v !== 'cook') return; hDone = sid; hLast = Date.now(); clearTimeout(hT);
    const n = plan(cur()).S.length; let msg = '';
    if (c === 'next') { if (V.i < n - 1) rcStep(1); else msg = 'To ostatni krok'; }
    else if (c === 'back') { if (V.i) rcStep(-1); else msg = 'To pierwszy krok'; }
    else if (c === 'tstop') { rcTimer(0); msg = 'Minutnik wyłączony'; }
    else if (c === 'timer') { const b = $('#rc [onclick^="rcTimer("]:not([onclick="rcTimer(0)"])'); if (b) b.click(); else msg = 'Powiedz: minutnik 10 minut'; }
    else if (c === 'off') return hOff('Sterowanie głosem wyłączone');
    else if (/^t\d+$/.test(c)) rcTimer(+c.slice(1));
    hTx = msg || 'Usłyszałem: „' + t + '”'; hDraw(); const e = $('#rcHd'); if (e) e.classList.add('hit'); setTimeout(() => { const e = $('#rcHd'); if (e) e.classList.remove('hit'); hTx = ''; hDraw(); }, 2500);
    if (N) N.handsNext();
  };
  App.hear = (sid, text, end) => {
    if (!hOn) return; clearTimeout(hT); const L = String(text).split('\n');
    for (const t of L) { const c = command(t); if (!c) continue; if (c[1] || end) return hRun(sid, c[0], t.trim()); hT = setTimeout(() => hRun(sid, c[0], t.trim()), 600); return; }
  };

  const beep = () => { if (hOn && N) { N.hands(false); setTimeout(() => { if (hOn) N.hands(true); }, 2500); } try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .4, .8, 1.2].forEach(t => { const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .25); }); } catch (e) { } };
  // minutnik jest wspólny dla całego gotowania: odlicza u góry także po przejściu do następnego kroku
  let TE = 0;
  const tick = () => {
    if (!TE) return; const s = Math.max(0, Math.round((TE - Date.now()) / 1000)), e = $('#rcTl'), h = Math.floor(s / 3600);
    if (e) e.innerHTML = `<div class="rctl">⏱ <b>${h ? h + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${pad(s % 60)}</b><button class="b" onclick="rcTimer(0)">Zatrzymaj</button></div>`;
    if (!s) { clearInterval(timer); TE = 0; if (e) e.innerHTML = ''; beep(); toast('⏱ Czas minął!', 8000); }
  };
  window.rcTimer = min => {
    clearInterval(timer); TE = min ? Date.now() + min * 6e4 : 0;
    if (!min) { const e = $('#rcTl'); if (e) e.innerHTML = ''; return; }
    tick(); timer = setInterval(tick, 1000); toast('Minutnik działa, gdy aplikacja jest otwarta');
  };

  // ---- po gotowaniu: ile ubyło ze Spiżarni ----
  let US = [];
  window.rcUsed = quiet => {
    US = need().map(x => Object.assign({ x }, spizUse(x.name, x.qty))).filter(u => u.p);
    if (!US.length) { if (quiet) rcBack(); else toast('Tych składników nie ma w Spiżarni'); return; }
    awake(false); go2({ v: 'used', id: V.id, p: V.p });
  };
  const vUsed = () => bar('Co ubyło ze Spiżarni?', true) + `<p class="mut">Popraw ilości, jeśli zużyliście inaczej. Odznacz to, czego nie ruszać.</p><div class="card">${US.map((u, i) => `<div class="usr"><label><input type="checkbox" class="usc" data-i="${i}" checked><span><b>${esc(u.p.name)}</b><small class="mut">${u.p.qty === '' || u.p.qty == null ? 'ilość nieznana' : 'jest ' + esc(spizAmount(u.p))}${u.x.qty ? ' · w przepisie ' + esc(u.x.qty) : ''}</small></span></label>
      ${u.p.qty === '' || u.p.qty == null ? `<label class="usq"><input type="checkbox" class="use" data-i="${i}"> skończyło się</label>` : `<span class="usq"><input type="number" step="any" min="0" inputmode="decimal" class="usn" data-i="${i}" value="${u.use == null ? '' : u.use}" placeholder="ile?"> ${esc(u.p.unit || '')}</span>`}</div>`).join('')}</div>
    <label style="display:flex;align-items:center"><input type="checkbox" id="usS" checked style="margin-right:10px"> To, co się skończyło, dopisz do zakupów</label>
    <button class="b pri rcst" onclick="rcUsedGo()">Zapisz</button><button class="b" style="width:100%" onclick="rcBack()">Pomiń</button>`;
  window.rcUsedGo = () => {
    const q = (c, i) => ov.querySelector(`.${c}[data-i="${i}"]`), shop = $('#usS').checked; let n = 0, out = [];
    US.forEach((u, i) => {
      if (!q('usc', i).checked) return; const e = q('use', i), v = q('usn', i);
      if (e ? e.checked : v.value !== '' && +v.value > 0) { n++; if (spizTake(u.p.id, e ? null : +v.value, shop)) out.push(u.p.name); }
    });
    go2({ v: 'one', id: V.id, p: V.p }); toast(n ? 'Spiżarnia zaktualizowana' + (out.length ? '. Skończyło się: ' + out.join(', ') : '') : 'Bez zmian', 5000);
  };

  // ---- edycja ----
  window.rcEdit = (id, data) => {
    E = null; const r = id ? byId('recipes', id) : data || { name: '', cat: F || 'Dania obiadowe', portions: 4, time: '', ing: '', steps: [] };
    E = JSON.parse(JSON.stringify(r)); E.cat = catOf(E); E.id = E.id || uid(); E.steps = E.steps && E.steps.length ? E.steps : [{ id: uid(), t: '' }]; added = []; go2({ v: 'edit' });
  };
  const thumbsE = ref => pics(ref).map(f => `<span class="rcth">${img(f, '')}<button onclick="rcDrop('${f.id}',this)">✕</button></span>`).join('');
  const vEdit = () => bar('Przepis', true) + `<label>Nazwa<input id="rn" value="${esc(E.name)}" oninput="rcSet('name',this.value)"></label>
    <label>Dział<select onchange="rcSetCat(this)">${cats().map(c => `<option${c === E.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="+">＋ Nowy dział…</option></select></label>
    <label>Także w dziale<select onchange="rcCat2(this.value)"><option value="">nigdzie więcej</option>${cats().filter(c => c !== E.cat).map(c => `<option${c === E.cat2 ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <div class="rcr"><label>Wariant dania (opcjonalnie)<input value="${esc(grpOf(E))}" placeholder="np. Spaghetti" oninput="rcSet('grp',this.value.trim())"></label><label>Nazwa wariantu<input value="${esc(grpOf(E) ? vrOf(E) : '')}" placeholder="np. Carbonara" oninput="rcSet('vr',this.value.trim())"></label></div>
    <div class="rcr"><label>${E.yl ? 'Ile razy' : 'Porcje'}<input type="number" min="1" value="${E.portions}" oninput="rcSet('portions',+this.value)"></label><label>Czas<input value="${esc(E.time || '')}" placeholder="np. 45 min" oninput="rcSet('time',this.value)"></label></div>
    <label>Przelicznik zamiast porcji (opcjonalnie)<input value="${esc(E.yl || '')}" placeholder="np. 500 g mąki" oninput="rcSet('yl',this.value.trim())"></label>
    <b>Zdjęcie potrawy</b><div id="ph_${E.id}">${thumbsE(E.id)}</div><button class="b" onclick="rcPhoto('${E.id}')">📷 Dodaj zdjęcie</button>
    <label>Składniki – każdy w nowej linii<textarea rows="8" placeholder="500 g mąki&#10;2 jajka&#10;sól do smaku" oninput="rcSet('ing',this.value)">${esc(E.ing)}</textarea></label>
    <b>Kroki</b>${E.steps.map((s, i) => `<div class="card"><div class="rcr"><b>Krok ${i + 1}</b><button class="b" onclick="rcDel(${i})">🗑️</button></div><textarea rows="3" placeholder="np. Piecz 40 min w 180°C" oninput="rcStepT(${i},this.value)">${esc(s.t)}</textarea><div id="ph_${s.id}">${thumbsE(s.id)}</div><button class="b" onclick="rcPhoto('${s.id}')">📷 Zdjęcie kroku</button></div>`).join('')}
    <button class="b" onclick="rcAdd()">＋ Następny krok</button><button class="b pri rcst" onclick="rcSave()">💾 Zapisz przepis</button>${byId('recipes', E.id) ? '<button class="b" onclick="rcRemove()">🗑️ Usuń przepis</button>' : ''}`;
  window.rcSet = (f, v) => { E[f] = v; }; window.rcStepT = (i, v) => { E.steps[i].t = v; };
  window.rcCat2 = v => { E.cat2 = v; };
  window.rcSetCat = s => { if (s.value === '+') { const n = (prompt('Nazwa nowego działu:') || '').trim(); if (n) E.cat = n; draw(); } else E.cat = s.value; };
  window.rcAdd = () => { E.steps.push({ id: uid(), t: '' }); draw(); };
  window.rcDel = i => { if ((E.steps[i].t || pics(E.steps[i].id).length) && !confirm('Usunąć krok?')) return; E.steps.splice(i, 1); draw(); };
  window.rcPhoto = ref => addFiles(ref, '', 'image/*', ids => { added.push(...ids); const e = document.getElementById('ph_' + ref); if (e) { e.innerHTML = thumbsE(ref); loadImgs(); } });
  window.rcDrop = (id, b) => { if (!confirm('Usunąć zdjęcie?')) return; dropFile(id); b.parentElement.remove(); };
  window.rcSave = () => {
    E.name = (E.name || '').trim(); if (!E.name) return toast('Wpisz nazwę przepisu');
    E.portions = E.portions > 0 ? E.portions : 4;
    delete E.est;   // po własnej zmianie to już Wasz przepis
    E.steps = E.steps.filter(s => (s.t || '').trim() || pics(s.id).length);
    const old = byId('recipes', E.id); if (old) (old.steps || []).filter(s => !E.steps.some(n => n.id === s.id)).forEach(s => pics(s.id).forEach(f => dropFile(f.id)));
    put('recipes', JSON.parse(JSON.stringify(E))); added = []; toast('Zapisano'); go2({ v: 'one', id: E.id, p: E.portions });
  };
  window.rcRemove = () => { if (!confirm('Usunąć przepis razem ze zdjęciami?')) return; [E.id].concat(E.steps.map(s => s.id)).forEach(ref => pics(ref).forEach(f => dropFile(f.id))); del('recipes', E.id); added = []; go2({ v: 'list' }); };

  // ---- wklejanie gotowego tekstu (np. z Gemini) ----
  const promptG = () => `Przerób przepis, który wkleję niżej (tekst, link albo zdjęcie), na format mojej aplikacji. Odpowiedz tylko gotowym tekstem, bez wstępu, komentarzy i emoji.

UKŁAD:
NAZWA: krótka nazwa dania
DZIAŁ: jeden z: ${cats().join(', ')}
PORCJE: jedna liczba, dla ilu osób
CZAS: łącznie, np. 30 min albo 1 h 20 min
ŹRÓDŁO: pełny adres strony, a jeśli go nie ma, pomiń tę linię
SKŁADNIKI:
- ilość jednostka składnik
KROKI:
1. ...

ZASADY:
- Niczego nie wymyślaj. Ilości, czasy i temperatury przepisz dokładnie z przepisu. Jeśli czegoś w nim nie ma, dopisz w tym miejscu (brak w przepisie).
- Jeśli nie widzisz treści przepisu, bo na przykład link się nie otwiera, nie zgaduj. Napisz tylko: NIE WIDZĘ PRZEPISU.
- Każdy składnik w osobnej linii, ilość na początku: 250 g twarogu, 2 jajka, 0,5 łyżeczki soli. Jednostki: g, kg, ml, l, łyżka, łyżeczka, szklanka, szczypta, sztuka. Uwagi daj w nawiasie na końcu: 4 łyżki oleju (do smażenia).
- Gdy danie ma części, przed składnikami każdej z nich wstaw linię z dwukropkiem, np. Na ciasto: albo Na sos:
- Kroki napisz własnymi słowami, krótko i prosto, po jednej czynności. Zacznij od czasownika: Wymieszaj, Smaż, Piecz. Zachowaj czasy, temperatury i moc palnika.
- Pomiń reklamy, komentarze, oceny, kalorie i opowieści autora.
- Jeśli przepis nie podaje liczby osób, wpisz PORCJE: 4, a liczbę sztuk podaj w ostatnim kroku.
- Kilka przepisów rozdziel linią: =====

PRZEPIS:
`;
  function parse(t) {
    const r = { name: '', cat: F || 'Dania obiadowe', portions: 4, time: '', ing: '', steps: [] }; let part = '', ing = [];
    String(t).replace(/\*\*|^#+\s*|^```.*$/gm, '').split('\n').map(s => s.trim()).filter(Boolean).forEach(l => {
      let m;
      if (m = l.match(/^nazwa\s*:\s*(.*)/i)) r.name = m[1];
      else if (m = l.match(/^porcje\s*:\s*(\d+)/i)) r.portions = +m[1];
      else if (m = l.match(/^czas\s*:\s*(.*)/i)) r.time = /brak w przepisie/i.test(m[1]) ? '' : m[1];
      else if (m = l.match(/^dzia[łl]\s*:\s*(.*)/i)) { const c = cats().find(c => c.toLowerCase() === m[1].trim().replace(/[.,]$/, '').toLowerCase()); if (c) r.cat = c; }
      else if (m = l.match(/^[źz]r[óo]d[łl]o\s*:\s*(.*)/i)) { const u = m[1].match(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s)\]<>"']*)?)/i); if (u) r.src = 'https://' + (u[1].includes('/') ? u[1] : u[1] + '/'); }
      else if (m = l.match(/^\(przepis na [\d½¼¾, ]+× (.+)\)$/i)) { r.yl = m[1]; r.portions = 1; }
      else if (/^składniki\s*:?$/i.test(l)) part = 'i';
      else if (/^(kroki|przygotowanie|wykonanie|sposób przygotowania)\s*:?$/i.test(l)) part = 's';
      else if (part === 'i') ing.push(l.replace(/^[-•*]\s*/, ''));
      else if (part === 's') r.steps.push({ id: uid(), t: l.replace(/^(\d+[.)]|[-•*])\s*/, '') });
      else if (!r.name) r.name = l;
    });
    r.ing = ing.join('\n'); return r;
  }
  window.rcParse = parse;
  window.rcImp = () => go2({ v: 'imp' });
  const vImp = () => bar('Wklej przepis', true) + `<div class="card"><p style="margin-top:0"><b>1.</b> Skopiuj polecenie i wklej je w Gemini. Pod nim wklej przepis: tekst, link albo zdjęcie.</p><div class="btns"><button class="b pri" id="rcPc" onclick="rcCopy()">Kopiuj polecenie</button><button class="b" onclick="rcGem()">Otwórz Gemini</button></div>
    <details><summary class="mut" style="padding:8px 0">Pokaż treść polecenia</summary><textarea id="rcP" rows="9" readonly style="font-size:13px">${esc(promptG())}</textarea></details></div>
    <div class="card"><p style="margin-top:0"><b>2.</b> Skopiuj odpowiedź Gemini i wklej ją tutaj. Może być kilka przepisów naraz.</p><textarea id="rcx" rows="10" placeholder="NAZWA: …"></textarea><button class="b pri rcst" onclick="rcImpGo()">Dalej: sprawdź i zapisz</button></div>`;
  const GEM = 'https://gemini.google.com/app';
  window.rcGem = () => N && N.openUrl ? N.openUrl(GEM) : window.open(GEM, '_blank');
  window.rcCopy = () => { const t = promptG(), ok = () => toast('Polecenie skopiowane. Wklej je w Gemini.'), old = () => { const e = document.createElement('textarea'); e.value = t; e.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(e); e.focus(); e.select(); let k = false; try { k = document.execCommand('copy'); } catch (x) { } e.remove(); k ? ok() : toast('Nie udało się skopiować. Rozwiń treść polecenia i zaznacz ją ręcznie.'); };
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(ok).catch(old) : old(); };
  window.rcImpGo = () => {
    const t = $('#rcx').value; if (/NIE WIDZ[ĘE] PRZEPISU/i.test(t)) return toast('Gemini nie otworzył przepisu. Wklej mu treść albo zdjęcie zamiast linku.', 5000);
    const L = t.split(/^\s*={3,}\s*$/m).filter(x => x.trim()).map(parse), good = L.filter(r => r.ing || r.steps.length);
    if (!good.length) return toast('Brak nagłówków „SKŁADNIKI:” i „KROKI:”');
    if (good.length === 1) return rcEdit(null, good[0]);
    if (!confirm('Zapisać ' + good.length + ' ' + plural(good.length, 'przepis', 'przepisy', 'przepisów') + '?\n\n' + good.map(r => '• ' + (r.name || 'bez nazwy') + ' (' + r.cat + ')').join('\n'))) return;
    good.forEach(r => put('recipes', Object.assign({ id: uid() }, r, { name: r.name || 'Bez nazwy' }))); toast('Zapisane: ' + good.length); go2({ v: 'list' });
  };

  // pierwszy przepis od Alana; u = 1, więc nigdy nie nadpisze późniejszych zmian ani usunięcia
  if (!byId('recipes', 'rc_pierogi')) {
    D.recipes.push({ id: 'rc_pierogi', u: 1, by: '', name: 'Ciasto na pierogi', cat: 'Dania obiadowe', portions: 1, yl: '500 g mąki', time: '',
      ing: '500 g mąki\n1 jajko\n7,5 łyżki oleju\n250 ml gorącej, gotowanej wody (nie wrzątek)\nsól (do smaku)',
      steps: ['Połącz mąkę z olejem i solą.', 'Roztrzep jajko i „schowaj” je w mące (żeby nie ścięło się od razu).', 'Odczekaj chwilę, a potem wlej gorącą, przegotowaną wodę.', 'Najpierw wymieszaj wszystko łyżką (bo woda jest gorąca), a dopiero później wyrabiaj rękami.'].map((s, i) => ({ id: 'rc_pierogi_' + i, t: s })) });
    P['recipes|rc_pierogi'] = 1; saveAll(); schedSync(4000);
  }

  // przepisy od Alana (24.12) – jak wyżej: u = 1, nie nadpisują zmian ani usunięcia
  [["rc_bigos", "Bigos", "Dania obiadowe", "2 kg kapusty", ["2 duże cebule (ok. 300 g)", "30 ml oleju", "0,5 kg karkówki", "0,5 kg łopatki", "200 g surowego boczku (kawałek)", "2 kg kapusty kiszonej", "45 g koncentratu pomidorowego (3 czubate łyżeczki)", "400 g pomidorów w puszce (1 puszka)", "sól, pieprz, papryka słodka (do smaku)"], ["Mięso w całości przypraw solą i pieprzem.", "Kapustę pokrój, wrzuć do dużego garnka, zalej wodą i zagotuj.", "Olej rozgrzej w garnku, w międzyczasie pokrój cebulę na drobne łódeczki lub kostkę.", "Na gorący olej włóż mięso, a gdy się podsmaży, obróć na drugą stronę.", "Kapustę 3 razy zagotuj, odlewając wodę (pierwsze odlanie zostaw).", "Do przypieczonego mięsa dorzuć cebulę.", "Gdy cebula się zeszkli, zalej mięso gorącą wodą i całość przełóż do piekarnika (200°C na 2 h).", "Mięso ostudź i pokrój na małe kawałeczki.", "Podgrzej, wlej pomidory z puszki i dodaj koncentrat.", "Wszystko dokładnie wymieszaj i dorzuć kapustę do mięsa.", "Dopraw papryką słodką, solą i pieprzem do smaku. Wszystko musi się zagotować."]],
   ["rc_leniwe", "Leniwe pierogi / kopytka", "Dania obiadowe", "200 g twarogu", ["200 g twarogu półtłustego lub tłustego", "80 g mąki pszennej", "1 jajko", "8 g cukru wanilinowego (pół opakowania)", "masło i cukier do podania"], ["Ubij jajko, twaróg przetrzyj przez sito lub rozgnieć widelcem.", "Dodaj do niego mąkę, jajko i cukier. Zagnieć ciasto.", "Z ciasta formuj wałki i pokrój kluski ukośnie na paski 2–3 cm.", "Zagotuj wodę. Do osolonego wrzątku wrzuć leniwe i delikatnie mieszając, odczekaj około 1–2 minuty od wypłynięcia.", "Polej masłem i posyp cukrem."]],
   ["rc_brownie", "Brownie", "Desery i ciasta", "4 jajka", ["100 g gorzkiej czekolady", "200 g mlecznej czekolady", "80 g mąki", "100 g masła", "220 g cukru", "4 jajka", "30 ml ekstraktu waniliowego", "śmietana i maliny (do dekoracji)"], ["Jajka wbij do miski, dodaj ekstrakt waniliowy i dokładnie wymieszaj z cukrem.", "Połamane oba rodzaje czekolady roztop w kąpieli wodnej i dodaj masło.", "Dolej masę jajeczną i dosyp mąkę. Wymieszaj, żeby nie było grudek.", "Przełóż do foremki i piecz w 180°C przez ok. 25–30 minut."]],
   ["rc_murzynek", "Murzynek", "Desery i ciasta", "4 jajka", ["250 g margaryny (najlepiej z murzynkiem)", "320 g mąki", "440 g cukru", "4 jajka (rozdzielić)", "30 g kakao", "125 ml mleka", "16 g cukru wanilinowego", "10 g proszku do pieczenia"], ["Margarynę roztop, dodaj mleko i cukier, mieszaj do roztopienia.", "Dodaj kakao, cały czas mieszając (nie trzeba zagotować).", "Odlej ok. 125 ml masy do polania na wierzch, a resztę ostudź.", "Ubij białka.", "Do ostudzonej masy dodaj żółtka, cukier wanilinowy, mąkę z proszkiem do pieczenia i na koniec ubite białka.", "Piecz w 180°C z termoobiegiem do 50 minut.", "Po upieczeniu polej pozostałą polewą i zostaw do zastygnięcia. Przechowuj w lodówce w folii – dłużej będzie miękkie."]],
   ["rc_ciasteczka", "Ciasteczka 3-składnikowe", "Desery i ciasta", "0,5 kg mąki", ["Na ciasto:", "0,5 kg mąki", "0,5 kg sera półtłustego", "0,5 kg masła lub margaryny", "Na mus i do posypania:", "jabłka słodkie", "cynamon", "5 g cukru na każde 1 jabłko", "sól (szczypta)", "woda", "cukier puder do posypki"], ["Ser i masło rozdrobnij, połącz z mąką i wstaw do lodówki na 1 h.", "Jabłka obierz, pokrój i przypraż na patelni z cynamonem, cukrem, solą i wodą, aż zrobi się mus.", "Ciastka wykrawaj i nałóż na każde mus.", "Piecz w 180°C przez 15–20 minut."]],
   ["rc_rogale", "Rogale", "Desery i ciasta", "0,5 kg mąki", ["0,5 kg mąki", "10 g mąki (do zaczynu)", "2 jajka", "30 g cukru", "60 ml mleka", "60 g drożdży", "200 g masła", "powidła"], ["Drożdże pokrusz z odrobiną cukru, 10 g mąki i odrobiną mleka. Zostaw w ciepłym miejscu do wyrośnięcia.", "Do miski wsyp mąkę, 30 g cukru, rozdrobnione masło i wszystko siekaj nożem.", "Utrzep jajka i dalej siekaj.", "Dodaj zaczyn z drożdży i ugnieć ciasto ręką.", "Kulkę ciasta włóż do lodówki na co najmniej 1 h.", "Wałkuj cienko, nakładaj powidła i formuj rogale.", "Piecz w 180°C do zarumienienia. Polej lukrem na zimnej wodzie."]],
   ["rc_gofry", "Gofry", "Desery i ciasta", "2 jajka", ["160 g mąki pszennej", "15 g drobnego cukru (lub 50 g)", "szczypta soli", "2 jajka", "270 ml mleka", "50 g masła"], ["Mąkę, cukier, sól, roztopione i przestudzone masło, żółtka oraz 90 ml mleka wymieszaj i roztrzep na gładką masę, dolewając powoli resztę mleka (180 ml).", "Odstaw na 5–10 minut. W tym czasie rozgrzej gofrownicę i ubij białka.", "Delikatnie wymieszaj białka z resztą ciasta.", "Piecz 7 minut."]],
   ["rc_szarlotka", "Szarlotka", "Desery i ciasta", "250 g mąki", ["Na ciasto:", "250 g mąki pszennej", "5 g proszku do pieczenia", "30 g cukru", "125 g miękkiego masła", "3 żółtka", "Na nadzienie:", "3 duże jabłka (pokroić w kostkę)", "1 duże jabłko (potrzeć na dużych oczkach)", "2 g cynamonu", "5 g cukru wanilinowego", "Na bezę:", "3 białka", "180 g cukru", "szczypta soli"], ["Zagnieć składniki na ciasto.", "Jabłka pokrój i zetrzyj na tarce, wymieszaj wszystkie składniki nadzienia.", "Białka ubij na sztywno ze szczyptą soli, stopniowo dodając cukier.", "Dno formy wyłóż papierem do pieczenia i ugnieć ciasto na płasko, wysyp nadzienie, a na to ubite białka.", "Piecz ok. 40 minut w 180°C, góra–dół."]]].forEach(([id, name, cat, yl, ing, steps]) => {
    if (byId('recipes', id)) return;
    D.recipes.push({ id, u: 1, by: '', name, cat, portions: 1, yl, time: '', ing: ing.join('\n'), steps: steps.map((t, i) => ({ id: id + '_' + i, t })) });
    P['recipes|' + id] = 1; saveAll(); schedSync(4000);
  });

  // dania na start, jeszcze bez przepisu
  [["rc_ragu", "Ragù bolognese", "Makarony"], ["rc_lasagne", "Lasagne bolognese", "Makarony"], ["rc_slepe", "Ślepe spaghetti (z mąką)", "Makarony"], ["rc_carbonara", "Spaghetti carbonara", "Makarony"], ["rc_penne", "Penne z brokułami", "Makarony"], ["rc_kielki", "Makaron z kiełkami", "Makarony"], ["rc_schab", "Kotlety schabowe", "Dania obiadowe"], ["rc_mielone", "Kotlety mielone", "Dania obiadowe"], ["rc_pomidor", "Zupa pomidorowa", "Zupy"], ["rc_potrawka", "Potrawka", "Dania obiadowe"], ["rc_rosol", "Rosół", "Zupy"], ["rc_udka", "Udka", "Dania obiadowe"], ["rc_zeberka", "Żeberka", "Dania obiadowe"], ["rc_rolady", "Rolady", "Dania obiadowe"], ["rc_gulasz", "Gulasz", "Dania obiadowe"], ["rc_saute", "Kurczak saute", "Dania obiadowe"]].forEach(([id, name, cat]) => {
    if (byId('recipes', id)) return;
    D.recipes.push({ id, u: 1, by: '', name, cat, portions: 4, time: '', ing: '', steps: [] }); P['recipes|' + id] = 1; saveAll(); schedSync(4000);
  });
  let RC_PLAC = null;
  // śniadania, obiady i kolacje (27.12): src = ilości i czasy sprawdzone na podanej stronie, kroki własnymi słowami; bez src = proste, orientacyjne ilości; placuszki taty: przepis przysłany przez Alana 29.12
  [["rc_jajszynka", "Jajecznica na szynce", "Śniadania", "10 min", ["8 jajek", "150 g szynki", "20 g masła", "szczypiorek", "sól i pieprz (do smaku)"], ["Pokrój szynkę w kostkę i podsmaż ją na maśle.", "Wbij jajka i mieszaj na małym ogniu, aż się zetną.", "Dopraw i posyp szczypiorkiem."], { grp: "Jajecznica", vr: "Na szynce" }],
   ["rc_jajboczek", "Jajecznica na boczku", "Śniadania", "12 min", ["8 jajek", "150 g boczku wędzonego", "1 cebula", "pieprz (do smaku)"], ["Pokrój boczek w kostkę i wytop go na patelni.", "Dodaj pokrojoną cebulę i smaż, aż się zeszkli.", "Wbij jajka i mieszaj na małym ogniu, aż się zetną.", "Dopraw pieprzem. Boczek jest słony, więc sól dodaj dopiero po spróbowaniu."], { grp: "Jajecznica", vr: "Na boczku" }],
   ["rc_jajramsay", "Jajecznica Gordona Ramsaya", "Śniadania", "5 min", ["6 zimnych jajek", "15 g masła", "1 łyżeczka crème fraîche (albo gęstej śmietany)", "szczypiorek", "sól i pieprz (do smaku)"], ["Wbij jajka do głębokiego garnka i dodaj masło. Na razie nie sól.", "Postaw na dużym ogniu i cały czas mieszaj szpatułką.", "Po 30 sekundach zdejmij z ognia i mieszaj dalej ok. 10 sekund. Wróć na ogień i powtarzaj tak przez 3 minuty.", "Pod koniec dopraw solą i pieprzem.", "Wmieszaj śmietanę, żeby jajka przestały się ścinać. Podaj ze szczypiorkiem."], { grp: "Jajecznica", vr: "Gordona Ramsaya", src: "https://www.gordonramsayrestaurants.com/recipes/scrambled-eggs/amp" }],
   ["rc_tosty", "Tosty z serem", "Śniadania", "10 min", ["8 kromek chleba tostowego", "8 plastrów sera żółtego", "40 g masła", "ketchup (do podania)"], ["Posmaruj kromki masłem z zewnętrznej strony.", "Włóż ser między kromki i zapiekaj w tosterze, aż się zrumienią."]],
   ["rc_parowki", "Parówki", "Śniadania", "8 min", ["8 parówek", "pieczywo", "ketchup i musztarda (do podania)"], ["Zagotuj wodę i zdejmij garnek z ognia.", "Włóż parówki na ok. 5 minut do gorącej wody, żeby nie popękały.", "Małym dzieciom pokrój parówkę wzdłuż na ćwiartki, a potem na małe kawałki."]],
   ["rc_placuszki", "Placuszki serowe taty", "Śniadania", "30 min", ["250 g twarogu półtłustego (w kostce)", "4 małe jajka (albo 3 duże)", "80 g mąki pszennej (8 płaskich łyżek)", "2 łyżki cukru", "1 łyżeczka proszku do pieczenia", "4 łyżki oleju (do smażenia)"], ["Wyjmij wcześniej z lodówki jajka i twaróg, żeby nie były zimne.", "Ubijaj jajka z cukrem na najwyższych obrotach co najmniej 3 minuty, aż powstanie jasna, puszysta piana.", "Wymieszaj mąkę z proszkiem do pieczenia, dodaj do piany i połącz delikatnie łyżką. Mikser już niepotrzebny.", "Rozkrusz twaróg w dłoniach, dodaj do ciasta i zamieszaj kilka razy.", "Rozgrzej dobrze patelnię i wlej 1 łyżkę oleju. Nakładaj po pełnej łyżce ciasta na placek, po 4 naraz.", "Smaż ok. 3 minuty na średnim ogniu, odwróć i smaż jeszcze ok. 2 minuty. Gdy rumienią się za szybko, zmniejsz ogień.", "Odłóż na ręcznik papierowy. Przed każdą następną partią dolej łyżkę oleju. Wychodzi ok. 16 placków."], {"src": "https://aniagotuje.pl/"}],
   ["rc_owsianka", "Owsianka", "Śniadania", "20 min", ["85 g płatków owsianych", "360 ml mleka", "1 łyżeczka miodu lub cukru", "owoce, orzechy albo cynamon (do podania)"], ["Wsyp płatki do garnka, wlej mleko i postaw na średnim ogniu.", "Gdy zacznie się gotować, zmniejsz ogień i gotuj, mieszając, aż zgęstnieje. Płatki górskie potrzebują ok. 5 minut więcej niż zwykłe.", "Osłódź i podaj z dodatkami."], {"portions": 2, "src": "https://aniagotuje.pl/przepis/owsianka-na-mleku"}],
   ["rc_platki", "Płatki śniadaniowe", "Śniadania", "2 min", ["200 g płatków śniadaniowych", "1 l mleka"], ["Wsyp płatki do misek i zalej mlekiem."]],
   ["rc_kanapki", "Kanapki", "Śniadania", "10 min", ["1 chleb", "masło", "200 g szynki", "200 g sera żółtego", "2 pomidory", "1 ogórek"], ["Posmaruj chleb masłem.", "Ułóż wędlinę, ser i warzywa."], { cat2: "Kolacje" }],
   ["rc_kielbaski", "Kiełbaski", "Kolacje", "15 min", ["8 kiełbasek", "1 łyżka oleju", "pieczywo", "musztarda i ketchup (do podania)"], ["Natnij kiełbaski z obu stron.", "Smaż na średnim ogniu ok. 10 minut, obracając, aż będą rumiane i gorące w środku."]],
   ["rc_hotdogi", "Hot dogi", "Kolacje", "15 min", ["8 bułek do hot dogów", "8 parówek", "ogórki konserwowe", "prażona cebulka", "ketchup, musztarda, majonez (do podania)"], ["Podgrzej parówki w gorącej wodzie.", "Podpiecz bułki kilka minut w piekarniku.", "Włóż parówki do bułek, dodaj ogórki, cebulkę i sosy."]],
   ["rc_tortille", "Tortille", "Kolacje", "25 min", ["8 placków tortilli", "500 g piersi z kurczaka", "1 papryka", "1 puszka kukurydzy", "sałata", "150 g sera żółtego", "200 g jogurtu naturalnego", "1 ząbek czosnku", "przyprawa do kurczaka"], ["Pokrój kurczaka w paski, dopraw i usmaż na złoto, aż w środku nie będzie różowy.", "Wymieszaj jogurt z przeciśniętym czosnkiem.", "Podgrzej placki, nałóż sos, kurczaka i dodatki. Zawiń."]],
   ["rc_hamburgery", "Hamburgery", "Kolacje", "40 min", ["1 kg mielonej wołowiny (np. antrykot, pręga, łata)", "1 średnia cebula (ok. 150 g)", "1 jajko", "2 płaskie łyżeczki soli", "1 płaska łyżeczka pieprzu", "6 bułek do hamburgerów", "1 duży pomidor", "1 mała cebula (do bułek)", "1 kulka mozzarelli lub kawałek żółtego sera", "2 korniszony lub ogórki kiszone", "sałata lub rukola"], ["Połącz mięso z drobno posiekaną cebulą, jajkiem, solą i pieprzem.", "Uformuj 6 płaskich kotletów, trochę szerszych niż bułki.", "Smaż na mocno rozgrzanej patelni, aż w środku nie będą różowe.", "Podpiecz bułki i złóż hamburgery z serem i warzywami."], {"portions": 6, "src": "https://aniagotuje.pl/przepis/burgery-wolowe"}],
   ["rc_pesto", "Spaghetti z pesto", "Kolacje", "15 min", ["400 g spaghetti", "190 g pesto (1 słoik)", "50 g parmezanu", "sól do wody"], ["Ugotuj makaron w osolonej wodzie. Zostaw pół szklanki wody z gotowania.", "Odcedź makaron i wymieszaj z pesto oraz odrobiną tej wody.", "Posyp parmezanem."]],
   ["rc_omlet", "Omlet puszysty", "Śniadania", "30 min", ["4 jajka", "80 g mąki pszennej (4 pełne łyżki)", "1 łyżeczka cukru", "masło klarowane lub olej (do smażenia)"], ["Postaw patelnię na małym ogniu, niech się powoli nagrzewa. Przesiej mąkę.", "Oddziel białka od żółtek.", "Ubij białka na sztywno, pod koniec dodaj cukier i miksuj jeszcze ok. 30 sekund.", "Dodaj żółtka i miksuj tylko 5 sekund.", "Dodaj mąkę i delikatnie wymieszaj szpatułką.", "Posmaruj patelnię tłuszczem, wylej połowę masy i smaż ok. 4 minuty na małym ogniu.", "Odwróć i smaż najwyżej 2 minuty. Tak samo zrób drugi omlet."], {"portions": 2, "src": "https://aniagotuje.pl/przepis/perfekcyjny-omlet"}],
   ["rc_pastajaj", "Pasta jajeczna", "Śniadania", "20 min", ["4 jajka", "70 g żółtego sera", "1 większy ogórek kiszony", "3 płaskie łyżki majonezu", "1 łyżka śmietany 18%", "1 łyżeczka musztardy", "0,5 łyżeczki soli", "szczypta pieprzu", "szczypiorek"], ["Ugotuj jajka na twardo, 10 minut. Zalej zimną wodą i obierz.", "Posiekaj jajka albo rozgnieć widelcem.", "Zetrzyj ser na grubych oczkach i dodaj do jajek.", "Dodaj majonez, musztardę, śmietanę, sól i pieprz.", "Dodaj ogórek pokrojony w drobną kostkę i wymieszaj.", "Posyp szczypiorkiem."], {"cat2": "Kolacje", "src": "https://aniagotuje.pl/przepis/pasta-jajeczna"}],
   ["rc_nalesniki", "Naleśniki", "Śniadania", "30 min", ["230 g mąki pszennej", "3 jajka", "250 ml mleka", "250 ml wody (może być gazowana)", "4 łyżki oleju", "szczypta soli"], ["Wrzuć wszystko do miski i zmiksuj na gładkie ciasto.", "Jeśli masz czas, odstaw ciasto na 30 minut.", "Rozgrzej patelnię na średnim ogniu.", "Wlej małą chochlę ciasta i od razu rozprowadź je po dnie.", "Smaż 40–50 sekund, odwróć i smaż drugą stronę mniej więcej o połowę krócej. Wychodzi do 16 sztuk."], {"cat2": "Kolacje", "src": "https://aniagotuje.pl/przepis/jak-zrobic-ciasto-na-nalesniki"}],
   ["rc_pankejki", "Pankejki", "Śniadania", "45 min", ["160 g mąki tortowej", "180 ml mleka", "50 g jogurtu naturalnego", "2 jajka", "15 g drobnego cukru", "1 płaska łyżeczka sody", "15 g masła", "szczypta soli", "syrop lub dżem (do podania)"], ["Roztop masło i odstaw, żeby przestygło.", "Ubij jajka z cukrem i solą, aż cukier się rozpuści. Może to potrwać do 10 minut.", "Przesiej mąkę z sodą i dodaj do jajek.", "Dodaj jogurt, mleko i masło. Wymieszaj delikatnie na gładkie ciasto.", "Rozgrzej patelnię na średnim ogniu i nakładaj małe placki o średnicy ok. 8 cm.", "Smaż ok. 1 minutę, odwróć i smaż drugą stronę trochę krócej. Wychodzi 14 sztuk."], {"src": "https://aniagotuje.pl/przepis/pankejki"}],
   ["rc_krupnik", "Krupnik", "Zupy", "2 h 10 min", ["800 g kurczaka (np. 2 duże nogi)", "80 g kaszy jęczmiennej (6 łyżek)", "500 g ziemniaków", "1 marchew (ok. 160 g)", "1 pietruszka (ok. 100 g)", "1 mała cebula", "2 l wody", "1 liść laurowy", "2 ziarna ziela angielskiego", "1 płaska łyżeczka soli", "szczypta pieprzu i kurkumy", "natka i koperek"], ["Zalej mięso wodą, dodaj cebulę, liść laurowy i ziele. Zagotuj.", "Zmniejsz ogień i gotuj pod przykryciem 60 minut, żeby zupa tylko lekko mrugała.", "Pokrój ziemniaki w większą kostkę, a marchew i pietruszkę w drobniejszą.", "Wyjmij mięso, cebulę i przyprawy. Obierz mięso z kości i skóry i wrzuć z powrotem.", "Dodaj warzywa, kaszę, sól i pieprz. Gotuj pod przykryciem 30 minut.", "Dodaj kurkumę i koperek, gotuj jeszcze 5 minut. Podaj z natką."], {"portions": 6, "src": "https://aniagotuje.pl/przepis/krupnik"}],
   ["rc_curry", "Kurczak curry", "Dania obiadowe", "55 min", ["650 g piersi z kurczaka", "1 duża czerwona papryka (ok. 280 g)", "1 duża cebula (ok. 250 g)", "1 marchewka (ok. 140 g)", "3 ząbki czosnku", "4 cm świeżego imbiru", "250 ml mleczka kokosowego", "125 ml bulionu drobiowego", "4 łyżki oliwy lub oleju", "2 łyżki łagodnej pasty curry", "1 łyżka przyprawy curry", "ryż (do podania)"], ["Pokrój kurczaka w kostkę do 2 cm i wymieszaj z przyprawą curry.", "Rozgrzej olej i smaż posiekaną cebulę 5 minut na średnim ogniu.", "Dodaj pokrojoną marchewkę i paprykę. Smaż 10 minut bez przykrycia.", "Dodaj kurczaka, imbir i czosnek. Smaż 5 minut.", "Wlej bulion i mleczko kokosowe, dodaj pastę curry. Podgrzewaj 5 minut, aż kurczak w środku nie będzie różowy.", "Podaj z ryżem."], {"portions": 6, "src": "https://aniagotuje.pl/przepis/kurczak-curry"}],
   ["rc_zapziem", "Zapiekanka ziemniaczana", "Dania obiadowe", "1 h 25 min", ["2 kg ziemniaków", "500 g cebuli (ok. 5 sztuk)", "400 g surowego wędzonego boczku", "100 g żółtego sera", "50 g sera cheddar", "150 g śmietanki 30%", "2 duże jajka", "3 łyżki oleju", "1 łyżeczka gałki muszkatołowej", "1 łyżeczka soli", "1 łyżeczka słodkiej papryki", "szczypta pieprzu"], ["Gotuj ziemniaki najwyżej 15 minut od zagotowania, potem odcedź i ostudź.", "Pokrój boczek w drobną kostkę i podsmaż go z olejem na średnim ogniu.", "Dodaj posiekaną cebulę i smaż, aż się zeszkli i lekko zarumieni.", "Włącz piekarnik: 180°C, góra–dół.", "Natłuść formę 20 × 30 cm. Ułóż połowę ziemniaków w plastrach, połowę boczku z cebulą i żółty ser.", "Ułóż resztę ziemniaków i posyp startym cheddarem.", "Wymieszaj jajka ze śmietanką i przyprawami, wylej na wierzch i rozłóż resztę boczku.", "Piecz 40 minut w 180°C, bez przykrycia."], {"portions": 8, "src": "https://aniagotuje.pl/przepis/zapiekanka-ziemniaczana"}],
   ["rc_pasterska", "Zapiekanka pasterska", "Dania obiadowe", "1 h 25 min", ["Na farsz:", "600 g mielonej wołowiny", "100 g mrożonego groszku", "100 g marchewki", "100 g kukurydzy konserwowej", "150 g selera naciowego", "200 g cebuli", "2 ząbki czosnku", "2 łyżki koncentratu pomidorowego", "2 łyżki oleju", "1 łyżka mąki pszennej", "0,5 łyżeczki soli", "0,5 łyżeczki tymianku", "0,5 łyżeczki rozmarynu", "szczypta pieprzu", "Na puree:", "1,2 kg ziemniaków", "100 g masła", "50 ml mleka", "20 g parmezanu"], ["Smaż posiekaną cebulę na oleju 5–7 minut na średnim ogniu.", "Dodaj mięso, sól i zioła. Smaż ok. 5 minut, rozdrabniając mięso.", "Dodaj pokrojony seler, marchewkę i czosnek. Smaż 10 minut bez przykrycia.", "Dodaj koncentrat i mąkę, dobrze wymieszaj.", "Dodaj kukurydzę i groszek, smaż jeszcze 5 minut.", "Ugotuj obrane ziemniaki do miękkości. Utłucz je z masłem, ciepłym mlekiem i parmezanem.", "Włącz piekarnik: 180°C, góra–dół.", "Przełóż farsz do formy ok. 18 × 26 cm, na wierzchu rozłóż puree i zrób widelcem wzór.", "Piecz 20–25 minut bez przykrycia. Po 10 minutach sprawdź, czy się nie przypala."], {"portions": 6, "src": "https://aniagotuje.pl/przepis/zapiekanka-pasterska"}],
   ["rc_zapiekanki", "Zapiekanki z pieczarkami", "Kolacje", "30 min", ["1 długa bagietka", "300 g pieczarek", "300 g mozzarelli w kostce", "1 łyżeczka ziół włoskich", "ketchup i szczypiorek (do podania)"], ["Włącz piekarnik: 200°C.", "Przekrój bagietkę wzdłuż, a potem w poprzek, na 4 części.", "Zetrzyj pieczarki i mozzarellę na dużych oczkach i wymieszaj z ziołami.", "Podpiekaj samą bagietkę ok. 2 minuty.", "Nałóż farsz i zapiekaj ok. 5 minut, aż brzegi się zarumienią. Pilnuj, bo szybko się przypieka.", "Podaj z ketchupem i szczypiorkiem."], {"src": "https://aniagotuje.pl/przepis/zapiekanki"}],
   ["rc_quesadilla", "Quesadilla z kurczakiem", "Kolacje", "1 h", ["4 placki tortilli (ok. 26 cm)", "250 g piersi z kurczaka", "300 g mozzarelli w kostce", "100 g czerwonej papryki", "30 g czerwonej cebuli", "100 g kukurydzy konserwowej", "80 g pomidorków koktajlowych", "2 łyżki oleju", "1 łyżka masła klarowanego", "1 łyżeczka oregano", "0,5 łyżeczki soli", "0,5 łyżeczki słodkiej papryki", "0,5 łyżeczki ostrej papryki (dla dzieci pomiń)", "szczypta pieprzu i kuminu"], ["Pokrój kurczaka na kawałki 1–2 cm i wymieszaj z przyprawami.", "Smaż kurczaka na oleju ok. 10 minut, aż w środku nie będzie różowy. Zdejmij z patelni.", "Na tej samej patelni smaż paprykę i cebulę do 5 minut, żeby zostały chrupiące.", "Przetrzyj patelnię, posmaruj masłem i postaw na małym ogniu. Połóż placek i posyp go startą mozzarellą.", "Rozłóż połowę kurczaka, warzyw, kukurydzy i pomidorków. Posyp serem i przykryj drugim plackiem.", "Gdy spód się zarumieni, odwróć przy pomocy talerza i zarumień drugą stronę. Pokrój na 4 części.", "Tak samo zrób drugą porcję."], {"src": "https://aniagotuje.pl/przepis/quesadilla"}],
   ["rc_pizza", "Pizza domowa", "Kolacje", "2 h 10 min", ["Na ciasto:", "500 g mąki pszennej typ 550", "300 ml ciepłej wody (najwyżej 35°C)", "7 g drożdży suszonych (1 saszetka)", "2 łyżki oliwy", "1 płaska łyżeczka soli", "Na wierzch:", "1 łyżka oliwy (do blachy)", "150 g pulpy pomidorowej", "70 g koncentratu pomidorowego", "1 łyżeczka oregano", "300 g mozzarelli w kostce", "100 g salami"], ["Rozpuść drożdże w ciepłej wodzie i odczekaj kilka minut.", "Dodaj mąkę, sól i oliwę. Wyrabiaj ciasto 8–10 minut.", "Przykryj ściereczką i odstaw w ciepłe miejsce na co najmniej 1 h.", "Włącz piekarnik: 220°C, góra–dół.", "Posmaruj blachę oliwą i rozciągnij na niej ciasto (ok. 40 × 30 cm).", "Wymieszaj pulpę, koncentrat i oregano. Rozsmaruj na cieście, zostawiając brzeg.", "Posyp większością startego sera, ułóż salami i dodaj resztę sera.", "Piecz ok. 25 minut w 220°C."], {"src": "https://aniagotuje.pl/przepis/domowa-pizza"}],
   ["rc_gyros", "Sałatka gyros", "Kolacje", "45 min", ["800 g piersi z kurczaka", "2 łyżki oleju", "30 g przyprawy gyros", "2 łyżki majonezu", "4 łyżki gęstego jogurtu naturalnego", "2 małe ząbki czosnku", "3 łyżki soku z cytryny", "1 łyżka koperku", "1 duża puszka kukurydzy (400 g)", "150 g ogórków konserwowych", "150 g świeżego ogórka", "1 mała czerwona cebula", "150 g pomidorków koktajlowych", "1 duża papryka (ok. 300 g)", "150 g sałaty lodowej lub pekińskiej"], ["Pokrój kurczaka na małe kawałki i obtocz w przyprawie gyros. Nie dosalaj, jeśli przyprawa ma sól.", "Smaż na oleju ok. 10 minut, aż w środku nie będzie różowy. Ostudź do zimnego.", "Wymieszaj majonez, jogurt, czosnek, sok z cytryny i koperek.", "Odcedź kukurydzę i ogórki. Pokrój warzywa.", "Układaj warstwami: kurczak, ogórki, kukurydza, pomidorki z cebulą, sos, papryka, sałata.", "Trzymaj w lodówce i zjedz w 1–2 dni."], {"portions": 8, "src": "https://aniagotuje.pl/przepis/salatka-gyros"}]
  ].forEach(([id, name, cat, time, ing, steps, x]) => {
    if (id === 'rc_placuszki') RC_PLAC = [id, name, cat, time, ing, steps, x];
    if (byId('recipes', id) || live('recipes').some(r => String(r.name).toLowerCase() === name.toLowerCase())) return;
    D.recipes.push(Object.assign({ id, u: 1, by: '', name, cat, portions: 4, time, ing: ing.join('\n'), steps: steps.map((t, i) => ({ id: id + '_' + i, t })) }, x || {})); if (ing.length && !(x && x.src)) byId('recipes', id).est = 1;   // ilości z głowy, nie z przepisu – oznaczone w widoku
    P['recipes|' + id] = 1; saveAll(); schedSync(4000);
  });
  // placuszki taty były wpisane puste – uzupełnij tylko puste, niczego swojego nie nadpisuj (telefon/komputer, po pierwszej synchronizacji)
  if (!window.FRAME) setTimeout(() => {
    const r = byId('recipes', 'rc_placuszki'), z = RC_PLAC; if (!r || r.del || !z || String(r.ing || '').trim() || (r.steps || []).some(s => String(s.t || '').trim())) return;
    put('recipes', Object.assign({}, r, { time: r.time || z[3], ing: z[4].join('\n'), steps: z[5].map((t, i) => ({ id: 'rc_placuszki_' + i, t })), src: z[6].src, est: 0 }));
  }, 9000);
  // jednorazowo: bigos na kolacje, ciasto na pierogi do półproduktów (tylko telefon, po pierwszej synchronizacji)
  if (!window.FRAME) setTimeout(() => [['rc_bigos', 'Kolacje'], ['rc_pierogi', 'Półprodukty i bazy']].forEach(([id, cat]) => {
    const r = byId('recipes', id); if (r && !r.del && !r.catM && catOf(r) === 'Dania obiadowe') { r.cat = cat; r.catM = 1; put('recipes', r); }
  }), 9000);

  // ---- wejścia ----
  if (!window.FRAME) {
    TILES.push({ k: 'recipes', ic: '📖', c: '#ea580c', t: 'Przepiśnik', on: 'rcOpen()' });
    const s0 = window.dashSub; window.dashSub = function () { const o = s0 ? s0.apply(this, arguments) : {}; o.recipes = [all().length ? 'przepisów: ' + all().length : 'przepisy i gotowanie', 0]; return o; };
    const v0 = vShop; vShop = function () { return '<button class="b" style="width:100%;margin-bottom:8px" onclick="rcOpen()">📖 Przepiśnik</button>' + v0.apply(this, arguments); };
  } else {
    const fr0 = window.frRender;
    window.frRender = function () { const x = fr0.apply(this, arguments); const c = document.querySelector('#fr .clkk'); if (c && !c.querySelector('.rcf0')) c.insertAdjacentHTML('afterbegin', '<button class="fmode rcf0" style="right:auto;left:16px" onclick="event.stopPropagation();rcOpen()">📖 Przepisy</button>'); return x; };
    setTimeout(() => { if (frView === 'home') window.frRender(); }, 300);
  }

  document.head.insertAdjacentHTML('beforeend', `<style>#rc{position:fixed;top:0;left:0;right:0;bottom:0;z-index:60;background:var(--bg);color:var(--tx);overflow:auto;display:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}html.rcOn #toast{z-index:95}html.rcOn body{overflow:hidden}
.rcw{max-width:900px;margin:0 auto;padding:10px 14px 40px}.rcw input:not([type=checkbox]),.rcw textarea,.rcw select{width:100%;box-sizing:border-box}.rcw label{display:block;margin:8px 0}.rcw .btns{margin-bottom:6px}
.rcb{display:flex;align-items:center;margin-bottom:10px}.rcb h2{flex:1;margin:0 8px;font-size:20px}.rcb .b{flex:0 0 auto;width:auto;margin-left:6px}
.rch2{display:flex;align-items:center}.rch2 label{flex:1}.rcpin{border:0;background:none;font-size:18px;opacity:.3;padding:8px}.rcpin.on{opacity:1}.rch{margin:18px 0 0}.rcf1{display:flex;flex-wrap:wrap;margin-top:8px}.rcw .rcf1 .b{flex:0 0 auto;width:auto;margin:0 6px 6px 0;padding:8px 12px}.rcg{margin:0 0 6px}.rcsec{display:flex;align-items:center;width:100%;margin-top:10px;padding:14px;border:1px solid var(--ln);border-radius:16px;background:var(--card);color:var(--tx);font:inherit;text-align:left}.rcsec span{font-size:24px;margin-right:12px}.rcsec b{flex:1}.rcsec em{font-style:normal;opacity:.6;margin-right:12px}.rcsec i,.rcc i{font-style:normal;opacity:.5}.rcsec.on{border-color:var(--pri)}.rcc{display:flex;align-items:center;width:100%;margin-top:6px;padding:8px 12px 8px 8px;border:1px solid var(--ln);border-radius:14px;background:var(--card);color:var(--tx);font:inherit;text-align:left}.rcc img,.rcc>span{flex:0 0 46px;width:46px;height:46px;border-radius:12px;object-fit:cover;font-size:28px;line-height:46px;text-align:center;margin-right:12px}.rcc div{flex:1}.rcc b{display:block}.rcc small{display:block;opacity:.6}
.rcm{display:block;width:100%;max-height:56vh;object-fit:contain;border-radius:16px;margin:8px 0}.rcf{display:block;max-width:320px;width:100%;border-radius:12px;margin:6px 0}
.rcp{display:flex;align-items:center;flex-wrap:wrap;margin:8px 0}.rcp .b{flex:0 0 auto;width:auto;min-width:46px;margin:2px 4px}.rcp strong{font-size:22px;min-width:40px;text-align:center}
.rcw .rci{display:flex;align-items:flex-start;margin:0;padding:8px 0;border-bottom:1px solid var(--ln);font-size:17px}.rci input{margin:3px 10px 0 0;width:20px;height:20px;flex:none}.rcs{padding:8px 0;border-bottom:1px solid var(--ln);line-height:1.45}
.rcst{display:block;width:100%;margin:10px 0;font-size:18px;padding:14px}.rcbig{font-size:clamp(22px,3.4vw,34px);line-height:1.45;margin:12px 0}.rcn{display:flex;margin:14px 0}.rcn .b{flex:1;margin:0 4px;font-size:20px;padding:18px}.rcn .b[disabled]{opacity:.35}
.rcns{position:sticky;bottom:10px;z-index:2}.rcns .b:not(.pri){background:linear-gradient(var(--card),var(--card)),var(--bg)}
.rcpg{height:6px;border-radius:6px;background:var(--ln);overflow:hidden;margin:0 0 12px}.rcpg i{display:block;height:100%;border-radius:6px;background:var(--pri)}
.rcpr h2{margin:0 0 4px}.rcw .rcpi{display:flex;align-items:center;width:100%;padding:12px 0;border:0;border-bottom:1px solid var(--ln);background:none;color:var(--tx);font:inherit;font-size:20px;text-align:left}.rcw .rcpi:last-child{border-bottom:0}.rcpi b{flex:0 0 auto;margin-right:10px;font-size:24px;color:var(--pri);font-variant-numeric:tabular-nums}.rcpi span{flex:1}.rcpi i{flex:0 0 26px;height:26px;margin-right:12px;box-sizing:border-box;border:2px solid var(--mut,#8b93a7);border-radius:50%;font-style:normal;text-align:center;line-height:22px;font-size:16px}.rcpi.on{opacity:.5}.rcpi.on i{background:var(--pri);border-color:var(--pri);color:#06251a}.rcpi.on i:before{content:'✓'}
.rctl{display:flex;align-items:center;margin:0 0 10px;font-size:20px}.rctl b{flex:1;margin-left:8px;font-size:28px;font-variant-numeric:tabular-nums}.rctl .b{flex:0 0 auto;width:auto}.rcnx{margin:4px 0 14px}
.rchd{display:flex;align-items:center;width:100%;margin:0 0 10px;padding:10px 14px;border:1px solid var(--ln);border-radius:16px;background:var(--card);color:var(--tx);font:inherit;text-align:left}.rchd i{font-style:normal;font-size:22px;margin-right:12px;opacity:.55}.rchd b,.rchd small{display:block}.rchd small{color:var(--mut);margin-top:2px}.rchd.on{border-color:#4cc39a}.rchd.on i{opacity:1}.rchd.hit{background:#1f6b53;color:#fff}.rchd.hit small{color:#e4fff5}.rcr{display:flex;align-items:center;justify-content:space-between}.rcr label{flex:1;margin-right:8px}.rcr .b{width:auto;flex:0 0 auto}.rcth{display:inline-block;position:relative;margin:6px 8px 6px 0}.rcth img{width:90px;height:90px;object-fit:cover;border-radius:10px}.rcth button{position:absolute;top:-6px;right:-6px;border:0;border-radius:50%;width:26px;height:26px;background:var(--bad);color:#fff}</style>`);
})();
