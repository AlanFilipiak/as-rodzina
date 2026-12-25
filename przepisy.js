// ---------- Przepiśnik: przepisy ze zdjęciami, skalowanie, zakupy, tryb gotowania ----------
(() => {
  const CATS = ['Zupy', 'Dania obiadowe', 'Makarony', 'Śniadania i kolacje', 'Przystawki', 'Sałatki', 'Desery i ciasta', 'Półprodukty i bazy', 'Przetwory', 'Napoje', 'Inne'];
  const OLD = { Obiad: 'Dania obiadowe', Zupa: 'Zupy', 'Śniadanie': 'Śniadania i kolacje', Kolacja: 'Śniadania i kolacje', 'Ciasto i deser': 'Desery i ciasta', 'Sałatka': 'Sałatki' };
  const catOf = r => OLD[r.cat] || r.cat || 'Inne';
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
    if (k === 1) return line;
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
    ov.dataset.v = V.v; ov.scrollTop = same ? top : 0; loadImgs();
  }
  const go2 = v => { if (v.v === 'cook') awake(true); else if (V.v === 'cook') awake(false); V = v; draw(); };
  window.rcOpen = () => { if (!ov) { ov = document.createElement('div'); ov.id = 'rc'; document.body.appendChild(ov); } ov.style.display = 'block'; document.documentElement.classList.add('rcOn'); V = { v: 'list' }; draw(); };
  window.rcClose = () => { if (V.v === 'edit') return rcBack(); awake(false); if (ov) ov.style.display = 'none'; document.documentElement.classList.remove('rcOn'); };
  window.rcBack = () => {
    if (V.v === 'edit') { if (!confirm('Wyjść bez zapisywania?')) return; added.forEach(dropFile); return go2(E.id && byId('recipes', E.id) ? { v: 'one', id: E.id, p: E.portions } : { v: 'list' }); }
    if (V.v === 'have' && V.jobs) return rcClose();
    if (V.v === 'used' || V.v === 'cook' || V.v === 'have' || V.v === 'plan') return go2({ v: 'one', id: V.id, p: V.p });
    if (V.v === 'list') return rcClose();
    go2({ v: 'list' });
  };
  const a0 = App.back; App.back = () => { if (ov && ov.style.display === 'block') { rcBack(); return true; } return a0(); };

  // ---- lista ----
  const EMO = [[/bigos/, '🥘'], [/rosół/, '🍜'], [/pomidorow/, '🍅'], [/lasagne/, '🧀'], [/bolognese|spaghetti|carbonara|penne|makaron/, '🍝'], [/kurczak|udka/, '🍗'], [/żeberk/, '🍖'], [/schabow|mielon|kotlet/, '🍛'], [/gulasz|potrawk|rolad/, '🍲'], [/pierogi|kopytka/, '🥟'], [/brownie|murzynek/, '🍫'], [/ciastecz/, '🍪'], [/rogal/, '🥐'], [/gofr/, '🧇'], [/szarlot/, '🍎']];
  const CICO = { 'Zupy': '🥣', 'Dania obiadowe': '🍽️', 'Makarony': '🍝', 'Śniadania i kolacje': '🌙', 'Przystawki': '🥨', 'Sałatki': '🥗', 'Desery i ciasta': '🍰', 'Półprodukty i bazy': '🫙', 'Przetwory': '🥒', 'Napoje': '🥤' };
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
      const R = L.filter(r => catOf(r) === c), open = !!(Q || F) || OPEN.includes(c);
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
  function vOne() {
    const r = cur(); if (!r || r.del) { V = { v: 'list' }; return vList(); }
    return bar(esc(r.name), true, `<button class="b" onclick="rcStar()">${r.fav ? '⭐' : '☆'}</button><button class="b" onclick="rcEdit('${r.id}')">✏️</button>`) + (r.next ? `<div class="card">💬 ${esc(r.next)}</div>` : '') + varBar(r) + img(pic(r.id), 'rcm') + `<label>Dział<select onchange="rcMove(this)">${cats().map(c => `<option${c === catOf(r) ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="+">＋ Nowy dział…</option></select></label>${r.time ? `<p class="mut">⏱ ${esc(r.time)}</p>` : ''}${empty(r) ? `<div class="card">Nie ma jeszcze przepisu. <button class="b pri" style="width:100%;margin-top:8px" onclick="rcEdit('${r.id}')">✏️ Uzupełnij</button></div>` : ''}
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
    const r = cur(), meal = catOf(r) === 'Śniadania i kolacje' ? 'Kolacja' : 'Obiad';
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
  {
    window.menuAdd = (date, rec) => {
      const m = rec || { date, meal: 'Obiad', dish: '' }, L = all(), known = rec && recipeOf(rec);
      const own = dishes().map(d => d.name).filter(n => !L.some(r => r.name.toLowerCase() === n.toLowerCase()));
      const cur = known ? 'r:' + known.id : m.dish && own.includes(m.dish) ? 'd:' + m.dish : m.dish ? '+' : '';
      const op = (v, n) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(n)}</option>`;
      sheet(`<h2>🍲 ${fmtD(m.date)}</h2><label>Posiłek<select id="mm">${MEALS.map(x => `<option${x === m.meal ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Danie<select id="mr"><option value="">— wybierz —</option>${cats().map(c => { const R = L.filter(r => catOf(r) === c); return R.length ? `<optgroup label="${esc(c)}">${R.slice().sort((a, b) => full(a).localeCompare(full(b), 'pl')).map(r => op('r:' + r.id, full(r))).join('')}</optgroup>` : ''; }).join('')}${own.length ? `<optgroup label="Dania i składniki">${own.map(n => op('d:' + n, n)).join('')}</optgroup>` : ''}${op('+', '✏️ Inne – wpiszę')}</select></label>
      <input id="md" placeholder="nazwa dania" value="${esc(m.dish)}" style="display:${cur === '+' ? 'block' : 'none'}">
      <div class="btns" style="margin-top:12px">${rec ? '<button class="b danger" id="mx">Usuń</button>' : ''}<span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="mok">Zapisz</button></div>${known ? '<button class="b" id="mrv" style="width:100%;margin-top:8px">📖 Przepis</button>' : ''}`);
      $('#mr').onchange = e => { $('#md').style.display = e.target.value === '+' ? 'block' : 'none'; if (e.target.value === '+') $('#md').value = ''; };
      $('#mok').onclick = () => {
        const v = $('#mr').value, r = v.startsWith('r:') && byId('recipes', v.slice(2)), name = r ? r.name : v.startsWith('d:') ? v.slice(2) : v === '+' ? $('#md').value.trim() : '';
        if (!name) return toast('Wybierz danie z listy');
        m.dish = name; m.meal = $('#mm').value;
        if (r) { if (m.rid !== r.id || !m.por) m.por = r.portions || 4; m.rid = r.id; } else { delete m.rid; delete m.por; }
        put('menu', m); closeSheet(); render();
      };
      if (rec) $('#mx').onclick = () => { del('menu', rec.id); closeSheet(); render(); };
      if (known) $('#mrv').onclick = () => { closeSheet(); rcOpen(); go2({ v: 'one', id: known.id, p: rec.por || known.portions || 4 }); };
    };
  }

  // ---- gotowanie ----
  window.rcCook = () => go2({ v: 'cook', id: V.id, p: V.p, i: 0 });
  window.rcStep = d => { V.i += d; draw(); ov.scrollTop = 0; };
  function vCook() {
    const r = cur(), S2 = r.steps, s = S2[V.i], m = s.t.match(/(\d+)\s*(?:[-–]\s*\d+\s*)?min/i);
    return bar(`Krok ${V.i + 1} z ${S2.length}`, true) + (r.next && !V.i ? `<div class="card">💬 ${esc(r.next)}</div>` : '') + `<div class="rcbig">${esc(s.t)}</div>${pics(s.id).map(f => img(f, 'rcm')).join('')}
      ${m ? `<button class="b rcst" id="rcT" onclick="rcTimer(${m[1]})">⏱ Start ${m[1]} min</button>` : ''}
      <div class="rcn"><button class="b" ${V.i ? '' : 'disabled'} onclick="rcStep(-1)">← Wstecz</button>${V.i < S2.length - 1 ? '<button class="b pri" onclick="rcStep(1)">Dalej →</button>' : '<button class="b pri" onclick="rcUsed(1)">✅ Gotowe!</button>'}</div>
      <details class="card"><summary>Składniki (${r.yl ? fmt(V.p) + ' × ' + esc(r.yl) : fmt(V.p) + ' porcji'})</summary>${ingList(r)}</details>`;
  }
  const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .4, .8, 1.2].forEach(t => { const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .25); }); } catch (e) { } };
  window.rcTimer = min => {
    clearInterval(timer); const end = Date.now() + min * 6e4;
    const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)), e = $('#rcT'); if (e) e.textContent = '⏱ ' + Math.floor(s / 60) + ':' + pad(s % 60); if (!s) { clearInterval(timer); beep(); toast('⏱ Czas minął!', 8000); } };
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
    <div class="rcr"><label>Wariant dania (opcjonalnie)<input value="${esc(grpOf(E))}" placeholder="np. Spaghetti" oninput="rcSet('grp',this.value.trim())"></label><label>Nazwa wariantu<input value="${esc(grpOf(E) ? vrOf(E) : '')}" placeholder="np. Carbonara" oninput="rcSet('vr',this.value.trim())"></label></div>
    <div class="rcr"><label>${E.yl ? 'Ile razy' : 'Porcje'}<input type="number" min="1" value="${E.portions}" oninput="rcSet('portions',+this.value)"></label><label>Czas<input value="${esc(E.time || '')}" placeholder="np. 45 min" oninput="rcSet('time',this.value)"></label></div>
    <label>Przelicznik zamiast porcji (opcjonalnie)<input value="${esc(E.yl || '')}" placeholder="np. 500 g mąki" oninput="rcSet('yl',this.value.trim())"></label>
    <b>Zdjęcie potrawy</b><div id="ph_${E.id}">${thumbsE(E.id)}</div><button class="b" onclick="rcPhoto('${E.id}')">📷 Dodaj zdjęcie</button>
    <label>Składniki – każdy w nowej linii<textarea rows="8" placeholder="500 g mąki&#10;2 jajka&#10;sól do smaku" oninput="rcSet('ing',this.value)">${esc(E.ing)}</textarea></label>
    <b>Kroki</b>${E.steps.map((s, i) => `<div class="card"><div class="rcr"><b>Krok ${i + 1}</b><button class="b" onclick="rcDel(${i})">🗑️</button></div><textarea rows="3" placeholder="np. Piecz 40 min w 180°C" oninput="rcStepT(${i},this.value)">${esc(s.t)}</textarea><div id="ph_${s.id}">${thumbsE(s.id)}</div><button class="b" onclick="rcPhoto('${s.id}')">📷 Zdjęcie kroku</button></div>`).join('')}
    <button class="b" onclick="rcAdd()">＋ Następny krok</button><button class="b pri rcst" onclick="rcSave()">💾 Zapisz przepis</button>${byId('recipes', E.id) ? '<button class="b" onclick="rcRemove()">🗑️ Usuń przepis</button>' : ''}`;
  window.rcSet = (f, v) => { E[f] = v; }; window.rcStepT = (i, v) => { E.steps[i].t = v; };
  window.rcSetCat = s => { if (s.value === '+') { const n = (prompt('Nazwa nowego działu:') || '').trim(); if (n) E.cat = n; draw(); } else E.cat = s.value; };
  window.rcAdd = () => { E.steps.push({ id: uid(), t: '' }); draw(); };
  window.rcDel = i => { if ((E.steps[i].t || pics(E.steps[i].id).length) && !confirm('Usunąć krok?')) return; E.steps.splice(i, 1); draw(); };
  window.rcPhoto = ref => addFiles(ref, '', 'image/*', ids => { added.push(...ids); const e = document.getElementById('ph_' + ref); if (e) { e.innerHTML = thumbsE(ref); loadImgs(); } });
  window.rcDrop = (id, b) => { if (!confirm('Usunąć zdjęcie?')) return; dropFile(id); b.parentElement.remove(); };
  window.rcSave = () => {
    E.name = (E.name || '').trim(); if (!E.name) return toast('Wpisz nazwę przepisu');
    E.portions = E.portions > 0 ? E.portions : 4;
    E.steps = E.steps.filter(s => (s.t || '').trim() || pics(s.id).length);
    const old = byId('recipes', E.id); if (old) (old.steps || []).filter(s => !E.steps.some(n => n.id === s.id)).forEach(s => pics(s.id).forEach(f => dropFile(f.id)));
    put('recipes', JSON.parse(JSON.stringify(E))); added = []; toast('Zapisano'); go2({ v: 'one', id: E.id, p: E.portions });
  };
  window.rcRemove = () => { if (!confirm('Usunąć przepis razem ze zdjęciami?')) return; [E.id].concat(E.steps.map(s => s.id)).forEach(ref => pics(ref).forEach(f => dropFile(f.id))); del('recipes', E.id); added = []; go2({ v: 'list' }); };

  // ---- wklejanie gotowego tekstu (np. z Gemini) ----
  const PROMPT = 'Przepisz podany niżej przepis (tekst, link lub zdjęcie) po polsku dokładnie w tym układzie, bez dodatkowych komentarzy:\nNAZWA: …\nPORCJE: liczba\nCZAS: …\nSKŁADNIKI:\n- ilość jednostka składnik\nKROKI:\n1. …\n\nPrzepis:\n';
  function parse(t) {
    const r = { name: '', cat: F || 'Dania obiadowe', portions: 4, time: '', ing: '', steps: [] }; let part = '', ing = [];
    String(t).replace(/\*\*|^#+\s*/gm, '').split('\n').map(s => s.trim()).filter(Boolean).forEach(l => {
      let m;
      if (m = l.match(/^nazwa\s*:\s*(.*)/i)) r.name = m[1];
      else if (m = l.match(/^porcje\s*:\s*(\d+)/i)) r.portions = +m[1];
      else if (m = l.match(/^czas\s*:\s*(.*)/i)) r.time = m[1];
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
  const vImp = () => bar('Wklej przepis', true) + `<p>1. Skopiuj polecenie i wklej do Gemini razem z przepisem.<br>2. Odpowiedź wklej tutaj.</p><button class="b" onclick="rcCopy()">📋 Kopiuj polecenie dla Gemini</button>
    <textarea id="rcx" rows="12" placeholder="NAZWA: …"></textarea><button class="b pri rcst" onclick="rcImpGo()">Dalej – sprawdź i zapisz</button>`;
  window.rcCopy = () => { navigator.clipboard && navigator.clipboard.writeText(PROMPT).then(() => toast('Skopiowane')).catch(() => prompt('Skopiuj:', PROMPT)); };
  window.rcImpGo = () => { const r = parse($('#rcx').value); if (!r.ing && !r.steps.length) return toast('Brak nagłówków „SKŁADNIKI:” i „KROKI:”'); rcEdit(null, r); };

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
  // jednorazowo: bigos na kolacje, ciasto na pierogi do półproduktów (tylko telefon, po pierwszej synchronizacji)
  if (!window.FRAME) setTimeout(() => [['rc_bigos', 'Śniadania i kolacje'], ['rc_pierogi', 'Półprodukty i bazy']].forEach(([id, cat]) => {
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
.rcst{display:block;width:100%;margin:10px 0;font-size:18px;padding:14px}.rcbig{font-size:clamp(22px,3.4vw,34px);line-height:1.45;margin:12px 0}.rcn{display:flex;margin:14px 0}.rcn .b{flex:1;margin:0 4px;font-size:20px;padding:18px}
.rcr{display:flex;align-items:center;justify-content:space-between}.rcr label{flex:1;margin-right:8px}.rcr .b{width:auto;flex:0 0 auto}.rcth{display:inline-block;position:relative;margin:6px 8px 6px 0}.rcth img{width:90px;height:90px;object-fit:cover;border-radius:10px}.rcth button{position:absolute;top:-6px;right:-6px;border:0;border-radius:50%;width:26px;height:26px;background:var(--bad);color:#fff}</style>`);
})();
