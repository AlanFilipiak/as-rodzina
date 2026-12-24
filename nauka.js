'use strict';
/* AS Ramka – NAUKA (czytanie, pisanie, matematyka, wyścig z czasem) i MALOWANIE z wysyłką do rodziców */
if (window.FRAME) (() => {
  const nbar = (t, extra = '') => `<div class="vbar"><button class="hb pri" onclick="frGo('home')">⌂</button><h1>${t}</h1><span class="sp"></span>${extra}</div>`;
  // ---------- dźwięki ----------
  let AC = null;
  const beep = (f, d = .12, type = 'sine', v = .18) => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (e) { } };
  const good = n => { beep(520 + Math.min(n, 15) * 40, .1); setTimeout(() => beep(780 + Math.min(n, 15) * 40, .12), 70); };
  const bad = () => beep(150, .25, 'square', .12);
  const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .22, 'triangle'), i * 140));
  const confetti = (n = 40) => { const e = document.createElement('div'); e.className = 'cheer'; for (let i = 0; i < n; i++) e.innerHTML += `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .6}s;background:hsl(${Math.random() * 360},80%,60%)"></i>`; document.body.appendChild(e); setTimeout(() => e.remove(), 2600); };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  document.head.insertAdjacentHTML('beforeend', `<style>
.nk-menu{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));grid-gap:18px;padding:10px 0}
.nk-t{border:0;border-radius:26px;padding:26px 14px;color:#fff;font:inherit;font-size:26px;font-weight:800;display:flex;flex-direction:column;align-items:center}
.nk-t span{font-size:64px;margin-bottom:8px}.nk-t small{font-size:16px;font-weight:500;opacity:.85;margin-top:4px}
.nk-play{display:flex;flex-direction:column;align-items:center;height:100%}
.nk-q{font-size:120px;font-weight:900;margin:10px 0 6px;letter-spacing:.02em;text-align:center;line-height:1.05}
.nk-q.shake{animation:nkSh .4s}@keyframes nkSh{20%,60%{transform:translateX(-18px)}40%,80%{transform:translateX(18px)}}
.nk-in{min-width:190px;font-size:90px;font-weight:900;color:#7dff8a;border-bottom:6px solid #3a3b42;text-align:center;height:110px}
.nk-pad{display:grid;grid-template-columns:repeat(6,110px);grid-gap:12px;margin-top:16px}
.nk-pad button{height:92px;border:0;border-radius:22px;background:#33343b;color:#fff;font:inherit;font-size:44px;font-weight:800}
.nk-pad button.ok{background:#22c55e;color:#06210f}.nk-pad button.del{background:#5b2a2a}
.nk-opts{display:flex;flex-wrap:wrap;justify-content:center;margin-top:14px}
.nk-opts button{min-width:240px;margin:10px;border:0;border-radius:24px;background:#33343b;color:#fff;font:inherit;font-size:46px;font-weight:800;padding:20px 26px}
.nk-opts button.e{font-size:90px;min-width:170px;padding:12px 20px}
.nk-opts button.y{background:#16a34a}.nk-opts button.n{background:#b91c1c}
.nk-hud{display:flex;align-items:center;width:100%;max-width:1200px;font-size:30px;font-weight:800}
.nk-bar{flex:1;height:26px;background:#33343b;border-radius:13px;margin:0 20px;overflow:hidden}.nk-bar i{display:block;height:100%;border-radius:13px;background:linear-gradient(90deg,#ef4444,#f59e0b,#22c55e);transition:width .25s linear}
.nk-fire{color:#ffb020;min-width:120px;text-align:right}
.nk-pop{position:fixed;font-size:70px;font-weight:900;color:#7dff8a;pointer-events:none;z-index:99;animation:nkPop .9s forwards}.nk-pop.m{color:#ef4444}
@keyframes nkPop{from{transform:translateY(0) scale(.6);opacity:1}to{transform:translateY(-160px) scale(1.4);opacity:0}}
.nk-end{text-align:center;padding-top:30px}.nk-end b{font-size:150px;display:block;line-height:1;color:#7dff8a}.nk-end .rec{font-size:44px;color:#ffd77a;animation:nkGlow 1s infinite alternate}
@keyframes nkGlow{to{text-shadow:0 0 30px #ffd77a}}
.nk-cv{background:#fff;border-radius:22px;touch-action:none;display:block}
.nk-tools{display:flex;align-items:center;flex-wrap:wrap;margin:10px 0}
.nk-c{width:58px;height:58px;border-radius:50%;border:4px solid transparent;margin:4px}.nk-c.on{border-color:#fff;box-shadow:0 0 0 3px #7dff8a}
.nk-sz{width:62px;height:62px;border-radius:50%;border:0;background:#33343b;margin:4px;display:flex;align-items:center;justify-content:center}.nk-sz.on{box-shadow:inset 0 0 0 3px #7dff8a}.nk-sz i{background:#fff;border-radius:50%;display:block}
.nk-tb{border:0;border-radius:16px;background:#33343b;color:#fff;font:inherit;font-size:22px;font-weight:700;padding:14px 18px;margin:4px}.nk-tb.on{background:#7c3aed}.nk-tb.go{background:#16a34a}
.nk-stars{font-size:80px;letter-spacing:.1em;min-height:96px}
</style>`);

  // ---------- kto gra ----------
  let NK = { who: null };
  const pickKid = (title, cb) => { window.__nkCb = cb; sheet(`<h2>${title}</h2><div class="pk2">${kids().map(k => `<button class="pkb" onclick="closeSheet();__nkCb('${k.id}')">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}<button class="pkb" onclick="closeSheet();__nkCb('')"><span class="whZ">🐶</span><b>Gość</b></button></div>`); };
  const recKey = (w, m) => 'nk_' + (w || 'gosc') + '_' + m;
  const getRec = (w, m) => (S.nkRec || {})[recKey(w, m)] || 0;
  const setRec = (w, m, v) => { S.nkRec = Object.assign({}, S.nkRec, { [recKey(w, m)]: v }); saveAll(); };

  // ---------- menu ----------
  window.nkMenu = () => { frGo('nmenu'); };
  const vMenu = () => nbar('📚 Nauka') + `<div class="vw"><div class="nk-menu">
    <button class="nk-t" style="background:#0ea5e9" onclick="nkRead()"><span>📖</span>Czytanie<small>obrazek ↔ wyraz</small></button>
    <button class="nk-t" style="background:#7c3aed" onclick="nkWrite()"><span>✍️</span>Pisanie<small>pisz po śladzie literki</small></button>
    <button class="nk-t" style="background:#16a34a" onclick="nkMath('+')"><span>➕</span>Dodawanie<small>do 10, 20, 100… – wybierasz</small></button>
    <button class="nk-t" style="background:#ea580c" onclick="nkMath('-')"><span>➖</span>Odejmowanie<small>do 10, 20, 100… – wybierasz</small></button>
    <button class="nk-t" style="background:#db2777" onclick="nkMath('x')"><span>✖️</span>Mnożenie<small>cała tabliczka</small></button>
    <button class="nk-t" style="background:#0d9488" onclick="nkMath('/')"><span>➗</span>Dzielenie<small>z tabliczki</small></button>
    <button class="nk-t" style="background:#ca8a04" onclick="nkMath('mix')"><span>🎲</span>Wszystko naraz<small>+ − × ÷ na zmianę</small></button>
  </div><p class="mut" style="font-size:20px">Każda gra ma dwa tryby: <b>⏱️ Uciekający czas</b> (każda dobra odpowiedź dodaje sekundy, zła zabiera – bij rekordy!) i <b>🐢 Spokojnie</b> (10 zadań bez zegara).</p></div>`;

  // ---------- silnik quizu (wspólny dla matematyki i czytania) ----------
  let Q = null, qT = 0;
  const MATH = {
    '+': () => { const L = Q.lim || 20; if (L === 20) { const a = rnd(2, 9), b = rnd(11 - a, 9); return { q: a + ' + ' + b, a: a + b }; } const s = rnd(Math.max(3, Math.round(L / 3)), L), a = rnd(1, s - 1); return { q: a + ' + ' + (s - a), a: s }; },
    '-': () => { const L = Q.lim || 20; if (L === 20) { const a = rnd(11, 18), b = rnd(a % 10 + 1, 9); return { q: a + ' − ' + b, a: a - b }; } const a = rnd(Math.max(3, Math.round(L / 3)), L), b = rnd(1, a - 1); return { q: a + ' − ' + b, a: a - b }; },
    'x': () => { const t = (Q.m === 'x' && Q.tab) || rnd(1, 10), b = rnd(1, 10); return Math.random() < .5 ? { q: t + ' × ' + b, a: t * b } : { q: b + ' × ' + t, a: t * b }; },
    '/': () => { const t = (Q.m === '/' && Q.tab) || rnd(1, 10), b = rnd(1, 10); return { q: (t * b) + ' : ' + t, a: b }; },
    'mix': () => MATH[['+', '-', 'x', '/'][rnd(0, 3)]]()
  };
  const MNAME = { '+': '➕ Dodawanie', '-': '➖ Odejmowanie', 'x': '✖️ Mnożenie', '/': '➗ Dzielenie', mix: '🎲 Wszystko naraz', read: '📖 Czytanie' };
  window.nkLim = m => sheet(`<h2>${MNAME[m]}</h2><p class="mut">Do ilu liczymy?</p><div class="pk2">${[[10, 'do 10'], [20, 'do 20 · przez 10'], [50, 'do 50'], [100, 'do 100'], [1000, 'do 1000']].map(([l, t]) => `<button class="pkb" onclick="closeSheet();nkMode('${m}',${l})"><span class="whZ" style="font-size:${l >= 100 ? 30 : 44}px">${l}</span><b>${t}</b></button>`).join('')}</div>
    <label>Własny zakres (np. 30, 200)<input id="nkL" type="number" min="5" max="9999" inputmode="numeric"></label><div class="row2"><button class="b pri" onclick="const v=+$('#nkL').value;if(v>=5&&v<=9999){closeSheet();nkMode('${m}',Math.round(v))}else toast('Wpisz liczbę od 5 do 9999')">Dalej</button></div>`);
  window.nkMath = m => { if (m === '+' || m === '-' || m === 'mix') return nkLim(m); if (m === 'x' || m === '/') return sheet(`<h2>${MNAME[m]}</h2><p class="mut">Która tabliczka?</p><div class="pk2">${['wszystko', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(t => `<button class="pkb" onclick="closeSheet();nkMode('${m}',${t === 'wszystko' ? 0 : t})"><span class="whZ" style="font-size:${t === 'wszystko' ? 30 : 52}px">${t === 'wszystko' ? '1–10' : t}</span><b>${t === 'wszystko' ? 'Cała' : 'przez ' + t}</b></button>`).join('')}</div>`); nkMode(m, 0); };
  const tName = (m, t) => !t ? '' : (m === 'x' || m === '/') ? ' przez ' + t : ' do ' + t;
  window.nkMode = (m, tab) => sheet(`<h2>${MNAME[m]}${tName(m, tab)}</h2><div class="pk2">
    <button class="pkb" onclick="closeSheet();nkStart('${m}',${tab},1)"><span class="whZ">⏱️</span><b>Uciekający czas</b></button>
    <button class="pkb" onclick="closeSheet();nkStart('${m}',${tab},0)"><span class="whZ">🐢</span><b>Spokojnie</b></button></div>`);
  window.nkStart = (m, tab, timed) => pickKid('Kto gra?', w => { Q = { m, tab, lim: (m === '+' || m === '-' || m === 'mix') ? tab : 0, timed, who: w, score: 0, streak: 0, best: 0, n: 0, wrong: 0, inp: '', left: 60, max: 60, done: 0 }; nkNext(); frGo('nq'); if (timed) { clearInterval(qT); qT = setInterval(nkTick, 250); } });
  function nkTick() { if (!Q || Q.done || frView !== 'nq') { clearInterval(qT); return; } Q.left -= .25; if (Q.left <= 0) return nkEnd(); const b = $('#nkBar'); if (b) b.style.width = Math.max(0, Q.left / Q.max * 100) + '%'; const s = $('#nkSec'); if (s) s.textContent = Math.ceil(Q.left) + ' s'; if (Q.left < 6 && Math.floor(Q.left * 4) % 4 === 0) beep(900, .05); }
  function nkNext() {
    Q.inp = '';
    if (Q.m === 'read') { const W = shuf(WORDS), w = W[0]; Q.cur = Math.random() < .5 ? { kind: 'pic', w, opts: shuf(W.slice(0, 4)) } : { kind: 'word', w, opts: shuf(W.slice(0, 3)) }; }
    else { let c; do { c = MATH[Q.m](); } while (Q.cur && c.q === Q.cur.q); Q.cur = c; }
  }
  const pop = (txt, minus) => { const e = document.createElement('div'); e.className = 'nk-pop' + (minus ? ' m' : ''); e.textContent = txt; e.style.left = (innerWidth / 2 - 60) + 'px'; e.style.top = (innerHeight * .3) + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 900); };
  function nkAnswer(ok) {
    if (!Q || Q.done) return; Q.n++;
    if (ok) { Q.score++; Q.streak++; Q.best = Math.max(Q.best, Q.streak); good(Q.streak); if (Q.timed) { const add = Q.streak >= 5 ? 3 : 2; Q.left = Math.min(Q.max + 30, Q.left + add); pop('+' + add + ' s'); } else pop('👍'); if (Q.streak && Q.streak % 5 === 0) confetti(20); }
    else { Q.wrong++; Q.streak = 0; bad(); if (Q.timed) { Q.left -= 3; pop('−3 s', 1); } const q = $('.nk-q'); if (q) { q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake'); } if (Q.m !== 'read') { const was = Q.cur; setTimeout(() => { if (Q && Q.cur === was && !Q.done) { Q.cur = Object.assign({}, was, { show: 1 }); frRender(); setTimeout(() => { if (Q && Q.cur.show) { nkNext(); frRender(); } }, 1300); } }, 50); return; } }
    if (!Q.timed && Q.n >= 10) return nkEnd();
    nkNext(); frRender();
  }
  window.nkKey = k => { if (!Q || Q.cur.show) return; if (k === 'del') Q.inp = Q.inp.slice(0, -1); else if (k === 'ok') { if (Q.inp) nkAnswer(+Q.inp === Q.cur.a); return; } else if (Q.inp.length < 5) Q.inp += k;
    const e = $('#nkIn'); if (e) e.textContent = Q.inp || ' '; if (Q.inp.length === String(Q.cur.a).length && +Q.inp === Q.cur.a) setTimeout(() => nkAnswer(true), 120); };
  window.nkPick = i => { const c = Q.cur, o = c.opts[i]; const btn = document.querySelectorAll('.nk-opts button')[i]; const ok = o === c.w; if (btn) btn.classList.add(ok ? 'y' : 'n'); setTimeout(() => nkAnswer(ok), ok ? 250 : 500); };
  function nkEnd() {
    clearInterval(qT); Q.done = 1; const mk = Q.m + (Q.tab ? Q.tab : '') + (Q.timed ? 't' : 's'), old = getRec(Q.who, mk);
    Q.rec = Q.score > old; if (Q.rec) { setRec(Q.who, mk, Q.score); setTimeout(() => { fanfare(); confetti(60); }, 200); } else beep(440, .3, 'triangle');
    Q.old = old; frRender();
  }
  const vQuiz = () => {
    const who = Q.who ? esc(kidName(Q.who)) : 'Gość', t = MNAME[Q.m] + tName(Q.m, Q.tab);
    if (Q.done) {
      const acc = Q.n ? Math.round(Q.score / Q.n * 100) : 0, st = Q.timed ? (Q.score >= 25 ? 3 : Q.score >= 12 ? 2 : Q.score >= 5 ? 1 : 0) : (Q.score >= 9 ? 3 : Q.score >= 7 ? 2 : Q.score >= 4 ? 1 : 0);
      return nbar(t) + `<div class="vw nk-end"><div style="font-size:36px">${who}</div><b>${Q.score}</b><div style="font-size:30px">${Q.timed ? 'dobrych odpowiedzi' : 'na 10'} · trafność ${acc}% · najdłuższa seria 🔥${Q.best}</div>
        <div class="nk-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>${Q.rec ? `<div class="rec">🏆 NOWY REKORD!${Q.old ? ' (poprzedni: ' + Q.old + ')' : ''}</div>` : `<div style="font-size:26px;color:var(--mut)">Rekord: ${Q.old}</div>`}
        <div style="margin-top:26px"><button class="nk-tb go" style="font-size:30px;padding:18px 34px" onclick="nkStart('${Q.m}',${Q.tab || 0},${Q.timed})">↻ Jeszcze raz</button><button class="nk-tb" style="font-size:30px;padding:18px 34px" onclick="frGo('nmenu')">📚 Inna gra</button></div></div>`;
    }
    const hud = `<div class="nk-hud"><span>${who}</span>${Q.timed ? `<div class="nk-bar"><i id="nkBar" style="width:${Q.left / Q.max * 100}%"></i></div><span id="nkSec">${Math.ceil(Q.left)} s</span>` : `<span class="sp" style="flex:1;text-align:center">${Q.n + 1} / 10</span>`}<span style="margin-left:24px">✅ ${Q.score}</span><span class="nk-fire">${Q.streak >= 2 ? '🔥' + Q.streak : ''}</span></div>`;
    let body;
    if (Q.m === 'read') {
      const c = Q.cur, up = S.nkUp !== 0, f = s => up ? s : s.toLowerCase();
      body = c.kind === 'pic' ? `<div class="nk-q" style="font-size:180px">${c.w[1]}</div><div style="font-size:26px;color:var(--mut)">Który wyraz pasuje do obrazka?</div><div class="nk-opts">${c.opts.map((o, i) => `<button onclick="nkPick(${i})">${f(o[0])}</button>`).join('')}</div>`
        : `<div class="nk-q">${f(c.w[0])}</div><div style="font-size:26px;color:var(--mut)">Przeczytaj i dotknij obrazka</div><div class="nk-opts">${c.opts.map((o, i) => `<button class="e" onclick="nkPick(${i})">${o[1]}</button>`).join('')}</div>`;
    } else {
      body = `<div class="nk-q">${Q.cur.q} =</div><div class="nk-in" id="nkIn" style="${Q.cur.show ? 'color:#ffd77a' : ''}">${Q.cur.show ? Q.cur.a : (Q.inp || ' ')}</div>
        <div class="nk-pad">${[1, 2, 3, 4, 5, 'del', 6, 7, 8, 9, 0, 'ok'].map(k => `<button class="${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}" onclick="nkKey('${k}')">${k === 'del' ? '⌫' : k === 'ok' ? '✓' : k}</button>`).join('')}</div>`;
    }
    return nbar(t, Q.m === 'read' ? `<button class="hb" onclick="S.nkUp=S.nkUp===0?1:0;saveAll();frRender()">${S.nkUp === 0 ? 'abc → ABC' : 'ABC → abc'}</button>` : '') + `<div class="vw"><div class="nk-play">${hud}${body}</div></div>`;
  };

  // ---------- czytanie ----------
  const WORDS = [['KOT', '🐱'], ['PIES', '🐶'], ['DOM', '🏠'], ['LAS', '🌲'], ['MAMA', '👩'], ['TATA', '👨'], ['OKO', '👁️'], ['NOS', '👃'], ['SER', '🧀'], ['RYBA', '🐟'], ['KURA', '🐔'], ['KOZA', '🐐'], ['LODY', '🍦'], ['ROWER', '🚲'], ['AUTO', '🚗'], ['BUTY', '👟'], ['ZUPA', '🍲'], ['ŻABA', '🐸'], ['SŁOŃ', '🐘'], ['MIŚ', '🧸'], ['LIS', '🦊'], ['SOWA', '🦉'], ['PIŁKA', '⚽'], ['JABŁKO', '🍎'], ['GRUSZKA', '🍐'], ['BANAN', '🍌'], ['SŁOŃCE', '☀️'], ['KSIĘŻYC', '🌙'], ['GWIAZDA', '⭐'], ['DRZEWO', '🌳'], ['KWIAT', '🌸'], ['SAMOLOT', '✈️'], ['STATEK', '🚢'], ['PTAK', '🐦'], ['KOŃ', '🐴'], ['KROWA', '🐮'], ['ŚWINKA', '🐷'], ['MYSZ', '🐭'], ['LEW', '🦁'], ['TORT', '🎂'], ['SMOK', '🐉'], ['ZAMEK', '🏰'], ['ZEGAR', '⏰'], ['KLUCZ', '🔑'], ['SERCE', '❤️'], ['DESZCZ', '🌧️'], ['ŚNIEG', '❄️'], ['OGIEŃ', '🔥'], ['MLEKO', '🥛'], ['CHLEB', '🍞'], ['JAJKO', '🥚'], ['MARCHEW', '🥕'], ['TĘCZA', '🌈'], ['BALON', '🎈'], ['PREZENT', '🎁'], ['MOTYL', '🦋'], ['ŚLIMAK', '🐌'], ['PINGWIN', '🐧'], ['ŻÓŁW', '🐢'], ['KACZKA', '🦆']];
  window.nkRead = () => sheet(`<h2>📖 Czytanie</h2><div class="pk2">
    <button class="pkb" onclick="closeSheet();nkStart('read',0,1)"><span class="whZ">⏱️</span><b>Uciekający czas</b></button>
    <button class="pkb" onclick="closeSheet();nkStart('read',0,0)"><span class="whZ">🐢</span><b>Spokojnie</b></button></div><p class="mut">Litery wielkie/małe przełączysz w grze (prawy górny róg).</p>`);

  // ---------- pisanie po śladzie ----------
  const LET = 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ'.split('');
  let WR = null;
  window.nkWrite = () => pickKid('Kto pisze?', w => { WR = { who: w, i: 0, up: 1, word: 0 }; frGo('nwrite'); setTimeout(wrInit, 30); });
  const wrText = () => WR.word ? (WR.up ? WORDS[WR.i % WORDS.length][0] : WORDS[WR.i % WORDS.length][0].toLowerCase()) : (WR.up ? LET[WR.i % LET.length] : LET[WR.i % LET.length].toLowerCase());
  const vWrite = () => nbar('✍️ Pisanie – ' + (WR.who ? esc(kidName(WR.who)) : 'Gość'), `<button class="hb" onclick="WR_t('up')">${WR.up ? 'ABC → abc' : 'abc → ABC'}</button><button class="hb" onclick="WR_t('word')">${WR.word ? '🔤 Literki' : '📝 Wyrazy'}</button>`) +
    `<div class="vw" style="display:flex;flex-direction:column;align-items:center">${WR.word ? `<div style="font-size:70px">${WORDS[WR.i % WORDS.length][1]}</div>` : ''}<canvas id="wrC" class="nk-cv"></canvas>
    <div class="nk-tools" style="justify-content:center"><button class="nk-tb" onclick="WR_n(-1)">◀</button><button class="nk-tb" onclick="wrInit()">🧽 Od nowa</button><button class="nk-tb go" onclick="wrCheck()">✓ Sprawdź</button><button class="nk-tb" onclick="WR_n(1)">▶</button><span class="nk-stars" id="wrS" style="font-size:56px;min-height:0;margin-left:16px"></span></div></div>`;
  window.WR_t = k => { WR[k] = WR[k] ? 0 : 1; WR.i = 0; frRender(); setTimeout(wrInit, 30); };
  window.WR_n = d => { WR.i = (WR.i + d + 1000) % (WR.word ? WORDS.length : LET.length); frRender(); setTimeout(wrInit, 30); };
  let wrMask = null;
  window.wrInit = () => {
    const c = $('#wrC'); if (!c) return; const W = Math.min(innerWidth - 80, WR.word ? 1500 : 900), H = Math.min(innerHeight - (WR.word ? 330 : 250), 640); c.width = W; c.height = H;
    const x = c.getContext('2d'), t = wrText(); let fs = H * .8; x.font = '700 ' + fs + 'px Arial'; while (x.measureText(t).width > W * .9) { fs *= .9; x.font = '700 ' + fs + 'px Arial'; }
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e5e7eb'; x.lineWidth = 2; [.2, .5, .8].forEach(p => { x.beginPath(); x.moveTo(0, H * p); x.lineTo(W, H * p); x.stroke(); });
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eef0f3'; x.fillText(t, W / 2, H * .55); x.setLineDash([10, 10]); x.lineWidth = 4; x.strokeStyle = '#9ca3af'; x.strokeText(t, W / 2, H * .55); x.setLineDash([]);
    const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d'); mx.font = x.font; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillStyle = '#000'; mx.fillText(t, W / 2, H * .55); wrMask = mx.getImageData(0, 0, W, H).data;
    WR.ink = document.createElement('canvas'); WR.ink.width = W; WR.ink.height = H; const s = $('#wrS'); if (s) s.textContent = '';
    drawOn(c, () => ({ col: '#2563eb', w: Math.max(14, fs * .09) }), (a, b, w) => { const k = WR.ink.getContext('2d'); k.strokeStyle = '#000'; k.lineWidth = w; k.lineCap = 'round'; k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.stroke(); });
  };
  window.wrCheck = () => {
    if (!WR.ink || !wrMask) return; const d = WR.ink.getContext('2d').getImageData(0, 0, WR.ink.width, WR.ink.height).data; let L = 0, hit = 0, ink = 0, out = 0;
    for (let i = 3; i < d.length; i += 16) { const inL = wrMask[i] > 100, inI = d[i] > 100; if (inL) { L++; if (inI) hit++; } if (inI) { ink++; if (!inL) out++; } }
    const cov = L ? hit / L : 0, mess = ink ? out / ink : 1, st = cov > .6 && mess < .55 ? 3 : cov > .4 && mess < .65 ? 2 : cov > .2 ? 1 : 0;
    const s = $('#wrS'); if (s) s.textContent = '⭐'.repeat(st) + '☆'.repeat(3 - st);
    if (st === 3) { fanfare(); confetti(30); setTimeout(() => WR_n(1), 1600); } else if (st) good(st * 3); else bad();
  };

  // ---------- rysowanie (wspólne) ----------
  function drawOn(c, style, extra) {
    let last = null; const P = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
    c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { } last = P(e); if (c.__undo) c.__undo(); seg(last, { x: last.x + .1, y: last.y + .1 }); };
    c.onpointermove = e => { if (!last) return; const p = P(e); seg(last, p); last = p; };
    c.onpointerup = c.onpointercancel = () => { last = null; };
    function seg(a, b) { const s = style(), x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.strokeStyle = s.col; x.lineWidth = s.w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); if (extra) extra(a, b, s.w); }
  }

  // ---------- malowanie ----------
  const COLS_P = ['#111827', '#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#a16207', '#9ca3af', '#ffffff'];
  const PT = window.PT = { col: '#111827', w: 12, er: 0, hist: [] };
  window.nkPaint = () => { frGo('paint'); setTimeout(ptInit, 30); };
  const vPaint = () => nbar('🎨 Malowanie', `<button class="hb" onclick="ptGal()">🖼️ Galeria</button><button class="hb pri" onclick="ptSend()">📤 Wyślij rodzicom</button>`) + `<div class="vw" style="display:flex;flex-direction:column;align-items:center;padding-bottom:10px">
    <div class="nk-tools">${COLS_P.map(c => `<button class="nk-c${!PT.er && PT.col === c ? ' on' : ''}" style="background:${c}" onclick="PT.col='${c}';PT.er=0;ptTools()"></button>`).join('')}
    ${[6, 12, 24, 44].map(w => `<button class="nk-sz${PT.w === w ? ' on' : ''}" onclick="PT.w=${w};ptTools()"><i style="width:${Math.min(40, w)}px;height:${Math.min(40, w)}px"></i></button>`).join('')}
    <button class="nk-tb${PT.er ? ' on' : ''}" onclick="PT.er=1;ptTools()">🧽 Gumka</button><button class="nk-tb" onclick="ptUndo()">↶ Cofnij</button><button class="nk-tb" onclick="ptClear()">🗑️ Wyczyść</button></div>
    <canvas id="ptC" class="nk-cv"></canvas></div>`;
  window.ptTools = () => { const c = $('#ptC'), img = c && c.toDataURL(); frRender(); setTimeout(() => ptInit(img), 0); };
  window.ptInit = img => {
    const c = $('#ptC'); if (!c) return; c.width = Math.min(innerWidth - 60, 1800); c.height = innerHeight - 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (img || PT.keep) { const i = new Image(); i.onload = () => x.drawImage(i, 0, 0); i.src = img || PT.keep; }
    c.__undo = () => { PT.hist.push(c.toDataURL('image/png')); if (PT.hist.length > 15) PT.hist.shift(); };
    drawOn(c, () => ({ col: PT.er ? '#ffffff' : PT.col, w: PT.er ? PT.w * 2 : PT.w }), () => { PT.keep = null; });
    c.addEventListener('pointerup', () => { PT.keep = c.toDataURL('image/png'); });
  };
  window.ptUndo = () => { const p = PT.hist.pop(); if (!p) return; PT.keep = p; ptInit(p); };
  window.ptClear = () => { const c = $('#ptC'); if (c && c.__undo) c.__undo(); PT.keep = null; ptInit(); };
  const grown = () => kids().filter(isAdult), young = () => { const l = kids().filter(k => !isAdult(k)); return l.length ? l : kids(); };
  window.ptSend = () => {
    if (!S.url || !S.key) return toast('Ramka nie jest połączona z arkuszem');
    sheet(`<h2>Kto narysował?</h2><div class="pk2">${young().map(k => `<button class="pkb" onclick="ptFor('${k.id}')">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}</div>`);
  };
  window.ptFor = w => {
    const P = grown(); if (!P.length) return ptGo(w, []);
    sheet(`<h2>Dla kogo ten rysunek?</h2><div class="pk2">${P.map(k => `<button class="pkb sel" data-id="${k.id}" onclick="this.classList.toggle('sel')">${avatar(k, 84)}<b>${esc(k.name)}</b></button>`).join('')}</div>
      <div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="ptGo('${w}')">📤 Wyślij</button></div>`);
  };
  window.ptGo = async (w, list) => {
    const to = list || [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id);
    if (!list && !to.length) return toast('Zaznacz, dla kogo');
    closeSheet(); const c = $('#ptC'); if (!c) return;
    const sc = Math.min(1, 1200 / c.width), t = document.createElement('canvas'); t.width = c.width * sc; t.height = c.height * sc; const x = t.getContext('2d'); x.drawImage(c, 0, 0, t.width, t.height);
    const toN = to.map(kidName), sign = kidName(w) + ' · ' + new Date().toLocaleDateString('pl-PL') + (toN.length ? '  dla: ' + toN.join(', ') : '');
    x.font = '700 28px ' + getComputedStyle(document.body).fontFamily; const tw = x.measureText(sign).width;
    x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(t.width - tw - 34, t.height - 50, tw + 26, 42); x.fillStyle = '#111827'; x.textBaseline = 'middle'; x.fillText(sign, t.width - tw - 21, t.height - 29);
    const data = t.toDataURL('image/jpeg', .75).split(',')[1]; toast('Wysyłam rysunek…');
    const id = 'dr_' + uid(), r = await post(S.url, { key: S.key, action: 'upload', id, mime: 'image/jpeg', name: 'Rysunek ' + kidName(w) + ' ' + today() + '.jpg', data });
    if (!r || !r.ok) return toast('Nie udało się: ' + ((r && r.err) || 'błąd'));
    // w galerii zostaje 30 ostatnich rysunków dziecka
    live('draws').filter(d => d.who === w).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(29).forEach(d => { if (d.fid) post(S.url, { key: S.key, action: 'trash', fid: d.fid }); del('draws', d.id); });
    put('draws', { id, who: w, whoN: kidName(w), to, toN, fid: r.fid, date: new Date().toISOString() }); fanfare(); confetti(40); toast('Wysłane! Rysunek jest też w Galerii 🎉');
  };
  // ---- galeria (nie trafia do wygaszacza) ----
  const GI = {};
  const drList = () => live('draws').filter(d => d.fid).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const drCap = d => `${esc(d.whoN || kidName(d.who))} · ${new Date(d.date).toLocaleDateString('pl-PL')}`;
  window.ptGal = () => {
    const L = drList();
    sheet(`<h2>🖼️ Galeria rysunków</h2>${L.length ? `<div style="display:flex;flex-wrap:wrap">${L.map(d => `<div style="width:23%;margin:1%;text-align:center" onclick="ptBig('${d.id}')"><img id="g_${d.id}" src="${GI[d.fid] || ''}" style="width:100%;aspect-ratio:16/9;object-fit:contain;background:#fff;border-radius:10px"><div>${drCap(d)}</div></div>`).join('')}</div>` : '<p class="mut">Jeszcze nie ma rysunków.</p>'}`);
    (async () => { for (const d of L) { if (GI[d.fid]) continue; const r = await post(S.url, { key: S.key, action: 'file', fid: d.fid }); if (r && r.ok) { GI[d.fid] = 'data:' + r.mime + ';base64,' + r.data; const e = document.getElementById('g_' + d.id); if (e) e.src = GI[d.fid]; } } })();
  };
  window.ptBig = id => { const d = byId('draws', id); if (d && GI[d.fid]) sheet(`<h2>${drCap(d)}</h2><img src="${GI[d.fid]}" style="width:100%;border-radius:12px;background:#fff"><button class="b" onclick="ptGal()">← Galeria</button>`); };

  window.nkQ = () => Q;
  // ---------- podpięcie widoków i menu gier ----------
  const fr0 = window.frRender;
  window.frRender = function () {
    if (!['nmenu', 'nq', 'nwrite', 'paint'].includes(frView)) return fr0.apply(this, arguments);
    document.documentElement.classList.remove('frHome'); if (window.notesHide) notesHide(); document.documentElement.classList.add('frOn');
    const f = $('#fr'); f.style.display = 'flex'; $('#frBg').style.display = ''; $('#frBack').style.display = 'none';
    f.innerHTML = frView === 'nmenu' ? vMenu() : frView === 'nq' ? vQuiz() : frView === 'nwrite' ? vWrite() : vPaint();
  };
  const g0 = window.frGames;
  window.frGames = function () { g0.apply(this, arguments); setTimeout(() => { const b = document.querySelector('#sheet .btns'); if (b && !$('#nkG')) b.insertAdjacentHTML('afterbegin', `<button id="nkG" class="b pri" style="font-size:24px;padding:18px 26px;background:#16a34a" onclick="closeSheet();nkMenu()">📚 Nauka</button><button class="b pri" style="font-size:24px;padding:18px 26px;background:#ec4899" onclick="closeSheet();nkPaint()">🎨 Malowanie</button>`); }, 0); };
})();

// ---------- telefon: rysunki dzieci (po 1 na dziecko, nowy zastępuje stary) ----------
if (!window.FRAME && typeof TABS !== 'undefined' && TABS.dash) (() => {
  const IMG = {};
  async function drLoad(d) { if (IMG[d.fid] || !S.url) return; IMG[d.fid] = 'ł'; const r = await post(S.url, { key: S.key, action: 'file', fid: d.fid }); if (r && r.ok) { IMG[d.fid] = 'data:' + r.mime + ';base64,' + r.data; if (tab === 'dash') render(); } else delete IMG[d.fid]; }
  window.drShow = fid => { const d = live('draws').find(x => x.fid === fid) || {}; if (IMG[fid] && IMG[fid] !== 'ł') sheet(`<h2>🎨 Rysunek: ${esc(d.whoN || kidName(d.who) || '')} <span class="mut" style="font-size:14px">${d.date ? new Date(d.date).toLocaleDateString('pl-PL') : ''}</span></h2><img src="${IMG[fid]}" style="width:100%;border-radius:12px;background:#fff">`); };
  const d0 = TABS.dash.r;
  TABS.dash.r = function () {
    const me = (S.me || '').trim().toLowerCase(), my = me && kids().find(k => isAdult(k) && (k.name || '').toLowerCase() === me);
    const all = live('draws').filter(d => d.fid && (!my || !d.to || !d.to.length || d.to.includes(my.id))).sort((a, b) => (b.date || '').localeCompare(a.date || '')); if (!all.length) return d0();
    const L = window.drAll ? all : all.slice(0, 6);
    L.forEach(drLoad);
    return d0() + `<div class="card"><h2>🎨 Rysunki dzieci</h2><div style="display:flex;flex-wrap:wrap">${L.map(d => `<div style="margin:4px;text-align:center;width:46%" onclick="drShow('${d.fid}')">${IMG[d.fid] && IMG[d.fid] !== 'ł' ? `<img src="${IMG[d.fid]}" style="width:100%;border-radius:10px;background:#fff">` : '<div class="mut" style="padding:30px 0">⏳</div>'}<div style="font-size:14px;display:flex;align-items:center;justify-content:center;gap:6px;margin-top:4px">${byId('children', d.who) ? avatar(byId('children', d.who), 24) : ''}<b>${esc(d.whoN || kidName(d.who) || '?')}</b></div><div class="mut" style="font-size:12px">${new Date(d.date).toLocaleDateString('pl-PL')}${d.toN && d.toN.length ? ' · dla: ' + esc(d.toN.join(', ')) : ''}</div></div>`).join('')}</div>${all.length > 6 ? `<button class="b sm" onclick="window.drAll=!window.drAll;render()">${window.drAll ? 'Pokaż mniej' : 'Wszystkie (' + all.length + ')'}</button>` : ''}</div>`;
  };
})();
