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
  const keysOf = l => { const n = metric(bare(l)).name; return n.split(/,|\slub\s|\salbo\s|\si\s/).map(p => { const W = wordsP(p).filter(w => w.length > 2 && !SKIP.test(w)); return W.find(w => IRR.some(x => x.test(w))) || W.find(w => !ADJ.test(w)) || W[0]; }).filter(Boolean).map(stemOf).concat(MEAT.test(plain(n)) ? [/^mies/] : [], /(^|\s)jaj/.test(plain(n)) ? [IRR[5], IRR[6]] : []); };
  // (bez „lookbehind” w wyrażeniu – starszy Safari na iPhonie nie wczytałby całego pliku)
  const pieces = s => { const out = []; String(s).trim().split(/\.\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/).forEach((x, i, a) => { x = x.trim() + (i < a.length - 1 ? '.' : ''); const p = out[out.length - 1]; if (p && /(^|\s|\()(ok|np|tj|itp|min|godz|ew|szt)\.$/i.test(p)) out[out.length - 1] = p + ' ' + x; else if (x) out.push(x); }); return out; };
  function auto(r) {
    const I = []; let head = '';
    allLines(r).forEach(l => { if (isHead(l)) head = l; else I.push({ n: I.length, head, keys: keysOf(l), van: /wanili|puder|pudru/i.test(l), serve: SERVE.test(plain(l)) }); });
    const own = [5, 6].filter(i => I.some(x => String(x.keys[0]) === String(IRR[i])));   // osobno wypisane białka/żółtka: wtedy „jajka” ich nie zastępują
    const heads = [...new Set(I.map(x => x.head))].filter(Boolean), used = {}, out = [];
    (r.steps || []).forEach((s, si) => pieces(s.t).forEach(t => {
      const W = wordsP(t), low = plain(t), all0 = /skladnik/.test(low);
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
    return bar(`Krok ${V.i + 1} z ${S2.length}`, true) + `<div class="rcpg"><i style="width:${Math.round((V.i + 1) / S2.length * 100)}%"></i></div><div id="rcTl"></div>`
      + (r.next && !V.i ? `<div class="card">💬 ${esc(r.next)}</div>` : '') + prep(r, refs, 'Naszykuj', V.i + '_') + `<div class="rcbig">${esc(t)}</div>${own ? '<p class="mut">Ilości wpisane w treści kroku są z oryginalnego przepisu, bez przeliczenia.</p>' : ''}${pics(src.id).map(f => img(f, 'rcm')).join('')}
      ${min ? `<button class="b rcst" onclick="rcTimer(${min})">⏱ Włącz minutnik: ${/^min/i.test(m[2]) ? min + ' min' : m[1] + ' h'}</button>` : ''}
      ${next ? `<p class="mut rcnx">Potem: ${esc(put1(next[1]))}</p>` : ''}
      ${!V.i && P1.left.length ? prep(r, P1.left, 'Przyda się też', 'x_') : ''}
      <details class="card"><summary>Wszystkie składniki</summary>${ingList(r)}</details>
      <div class="rcn rcns"><button class="b" ${V.i ? '' : 'disabled'} onclick="rcStep(-1)">← Wstecz</button>${next ? '<button class="b pri" onclick="rcStep(1)">Dalej →</button>' : '<button class="b pri" onclick="rcUsed(1)">✅ Gotowe!</button>'}</div>`;
  }
  const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .4, .8, 1.2].forEach(t => { const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .25); }); } catch (e) { } };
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
.rcst{display:block;width:100%;margin:10px 0;font-size:18px;padding:14px}.rcbig{font-size:clamp(22px,3.4vw,34px);line-height:1.45;margin:12px 0}.rcn{display:flex;margin:14px 0}.rcn .b{flex:1;margin:0 4px;font-size:20px;padding:18px}.rcn .b[disabled]{opacity:.35}
.rcns{position:sticky;bottom:10px;z-index:2}.rcns .b:not(.pri){background:linear-gradient(var(--card),var(--card)),var(--bg)}
.rcpg{height:6px;border-radius:6px;background:var(--ln);overflow:hidden;margin:0 0 12px}.rcpg i{display:block;height:100%;border-radius:6px;background:var(--pri)}
.rcpr h2{margin:0 0 4px}.rcw .rcpi{display:flex;align-items:center;width:100%;padding:12px 0;border:0;border-bottom:1px solid var(--ln);background:none;color:var(--tx);font:inherit;font-size:20px;text-align:left}.rcw .rcpi:last-child{border-bottom:0}.rcpi b{flex:0 0 auto;margin-right:10px;font-size:24px;color:var(--pri);font-variant-numeric:tabular-nums}.rcpi span{flex:1}.rcpi i{flex:0 0 26px;height:26px;margin-right:12px;box-sizing:border-box;border:2px solid var(--mut,#8b93a7);border-radius:50%;font-style:normal;text-align:center;line-height:22px;font-size:16px}.rcpi.on{opacity:.5}.rcpi.on i{background:var(--pri);border-color:var(--pri);color:#06251a}.rcpi.on i:before{content:'✓'}
.rctl{display:flex;align-items:center;margin:0 0 10px;font-size:20px}.rctl b{flex:1;margin-left:8px;font-size:28px;font-variant-numeric:tabular-nums}.rctl .b{flex:0 0 auto;width:auto}.rcnx{margin:4px 0 14px}
.rcr{display:flex;align-items:center;justify-content:space-between}.rcr label{flex:1;margin-right:8px}.rcr .b{width:auto;flex:0 0 auto}.rcth{display:inline-block;position:relative;margin:6px 8px 6px 0}.rcth img{width:90px;height:90px;object-fit:cover;border-radius:10px}.rcth button{position:absolute;top:-6px;right:-6px;border:0;border-radius:50%;width:26px;height:26px;background:var(--bad);color:#fff}</style>`);
})();
