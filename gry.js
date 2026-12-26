'use strict';
// Gry na ramce: wyścig po kropkach, sudoku, wykreślanka, mastermind, dokończ wzór.
// Hasła do wykreślanki dodaje się w telefonie (Więcej) – synchronizują się z resztą rodziny.
const gxWords = () => String(fam().words || '').split(/[\n,;]+/).map(w => w.trim().toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, '')).filter(w => w.length > 1);
function gxWordsDlg() {
  sheet(`<h2>🔤 Hasła do wykreślanki</h2><p class="mut">Każde hasło w osobnej linii albo po przecinku. Najlepiej do 10 liter. Puste pole = hasła domyślne.</p>
  <textarea id="gxW" rows="10" placeholder="Noemi, Jeremi, kotek, wakacje">${esc(fam().words || '')}</textarea>
  <div class="btns" style="margin-top:12px"><button class="b" onclick="closeSheet()">Anuluj</button><span style="flex:1"></span><button class="b pri" id="gxWok">Zapisz</button></div>`);
  $('#gxWok').onclick = () => { const f = fam(); f.words = $('#gxW').value.trim(); put('family', f); closeSheet(); toast('Zapisano haseł: ' + gxWords().length); };
}
{ const m0 = vMore; vMore = function () { return `<div class="card"><h2>🔤 Wykreślanka na ramce</h2><div class="mut">Własne hasła: ${gxWords().length || 'brak (są domyślne)'}</div><div class="btns"><button class="b" onclick="gxWordsDlg()">Dodaj hasła</button></div></div>` + m0.apply(this, arguments); }; }

if (window.FRAME) (() => {
  const R = n => Math.floor(Math.random() * n), pick = a => a[R(a.length)];
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  document.head.insertAdjacentHTML('beforeend', `<style>
#gx{position:fixed;left:0;top:0;right:0;bottom:0;z-index:60;background:#141519;color:#f2f2f4;display:flex;flex-direction:column;padding:14px 22px;overflow:auto}
#gx .top{display:flex;align-items:center}#gx h1{margin:0 0 0 18px;font-size:30px;flex:1}
#gx button{font:inherit;border:0;color:#fff;background:#33343b;border-radius:18px;font-weight:700;cursor:pointer}
#gx .bt{font-size:24px;padding:14px 22px;margin:6px}#gx .go{background:#16a34a}
#gx .mid{flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
#gx .side{margin-left:40px;max-width:520px;text-align:center}
#gx .msg{font-size:30px;font-weight:800;margin:10px 0;min-height:40px}
#gx .gr{display:grid}
.gmg{grid-template-columns:repeat(5,1fr)!important}.gmi{padding:12px 4px 8px!important}.gmi span{width:84px!important;height:84px!important;font-size:46px!important}
</style>`);
  const close = () => { const e = document.getElementById('gx'); if (e) e.remove(); };
  const screen = (title, body, again) => {
    close(); const d = document.createElement('div'); d.id = 'gx';
    d.innerHTML = `<div class="top"><button class="bt" data-x>⌂</button><h1>${title}</h1>${again ? '<button class="bt" data-n>↻ Od nowa</button>' : ''}</div>${body}`;
    document.body.appendChild(d); d.querySelector('[data-x]').onclick = close; if (again) d.querySelector('[data-n]').onclick = again; return d;
  };
  const choose = (title, opts, cb) => { const d = screen(title, `<div class="mid">${opts.map((o, i) => `<button class="bt go" data-i="${i}" style="font-size:36px;padding:44px 40px;margin:14px">${o[0]}<div style="font-size:18px;font-weight:500">${o[1]}</div></button>`).join('')}</div>`); d.querySelectorAll('[data-i]').forEach(b => b.onclick = () => cb(opts[+b.dataset.i][2])); };

  // ---------- wyścig po kropkach ----------
  const DIR = { 1: [0, 1], 2: [1, -1], 3: [1, 1], 4: [-1, 0], 5: [-1, 1], 6: [0, 1] }, ARR = { 1: '↓', 2: '↗', 3: '↘', 4: '←', 5: '↙', 6: '↓' }, DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  window.gxDots = () => sheet(`<h2>Kto gra?</h2><p class="mut">Zaznacz od 2 do 4 osób. Kto pierwszy na dół, ten wygrywa.</p><div class="pk2">${gamerTiles('pickMax(this,4)', 1)}</div><div class="row2"><button class="b pri" style="font-size:22px;padding:14px 30px" onclick="gxDotsGo()">Start ▶</button></div>`);
  window.gxDotsGo = () => { const L = [...document.querySelectorAll('#sheet .pkb.sel')].map(b => b.dataset.id); if (L.length < 2) return toast('Zaznacz co najmniej 2 osoby'); closeSheet(); dots(L); };
  function dots(ids) {
    const n = ids.length;
    const W = 7, H = 9, C = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'], START = { 2: [2, 4], 3: [1, 3, 5], 4: [0, 2, 4, 6] }[n];
    const P = START.map((x, i) => ({ path: [[x, 0]], c: C[i], name: kidName(ids[i]) }));
    let turn = 0, won = null;
    const S = 62, pt = (x, y, i) => [40 + x * S + (i - (n - 1) / 2) * 5, 30 + y * S];
    screen('🎲 Wyścig po kropkach', `<div class="mid"><svg id="gxS" viewBox="0 0 ${80 + (W - 1) * S} ${60 + (H - 1) * S}" style="height:100%;background:#f8fafc;border-radius:20px"></svg>
      <div class="side"><div style="display:grid;grid-template-columns:repeat(6,70px);font-size:30px;font-weight:800">${[1, 2, 3, 4, 5, 6].map(k => `<div>${k}<br>${ARR[k]}</div>`).join('')}</div>
      <div id="gxD" style="font-size:150px;line-height:1.1">🎲</div><div class="msg" id="gxM"></div><button class="bt go" id="gxR" style="font-size:36px;padding:22px 50px">Rzuć kostką</button></div></div>`, () => dots(ids));
    const draw = () => {
      let h = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h += `<circle cx="${40 + x * S}" cy="${30 + y * S}" r="6" fill="#111"/>`;
      P.forEach((p, i) => { const L = p.path.map(([x, y]) => pt(x, y, i)), a = L[0], z = L[L.length - 1]; h += `<polyline points="${L.join(' ')}" fill="none" stroke="${p.c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${a[0]}" cy="${a[1]}" r="14" fill="none" stroke="${p.c}" stroke-width="4"/><circle cx="${z[0]}" cy="${z[1]}" r="11" fill="${p.c}"/>`; });
      $('#gxS').innerHTML = h;
    };
    const who = extra => { $('#gxM').innerHTML = (extra ? extra + '<br>' : '') + `Rzuca: <span style="color:${P[turn].c}">${esc(P[turn].name)}</span>`; };
    $('#gxR').onclick = () => {
      if (won) return;
      const k = 1 + R(6), p = P[turn], [x, y] = p.path[p.path.length - 1], nx = x + DIR[k][0], ny = y + DIR[k][1];
      $('#gxD').innerHTML = `${DIE[k]}<span style="font-size:80px"> ${ARR[k]}</span>`;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) { const s = esc(p.name) + ' traci kolejkę'; turn = (turn + 1) % n; who(s); return; }
      p.path.push([nx, ny]); draw();
      if (ny === H - 1) { won = p; $('#gxM').innerHTML = `🏆 Wygrywa <span style="color:${p.c}">${esc(p.name)}</span>!`; $('#gxR').style.display = 'none'; return; }
      turn = (turn + 1) % n; who();
    };
    draw(); who();
  }

  // ---------- sudoku ----------
  window.gxSud = () => choose('🔢 Sudoku', [['4 × 4', 'od 4 lat, obrazki', 4], ['6 × 6', 'od 6 lat', 6], ['9 × 9', 'od 8 lat', 9]], sudoku);
  function sudoku(N) {
    const bw = N === 4 ? 2 : 3, bh = N === 9 ? 3 : 2, SYM = N === 4 ? ['🐶', '🐱', '🐸', '🦁'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9'].slice(0, N);
    const grp = (size, count) => [].concat(...mix([...Array(count).keys()]).map(g => mix([...Array(size).keys()]).map(i => g * size + i)));
    const rows = grp(bh, N / bh), cols = grp(bw, N / bw), nums = mix([...Array(N).keys()].map(i => i + 1));
    const sol = rows.map(r => cols.map(c => nums[(bw * (r % bh) + Math.floor(r / bh) + c) % N])), g = sol.map(r => r.slice());
    const ok = (r, c, v) => { for (let i = 0; i < N; i++) if (g[r][i] === v || g[i][c] === v) return false; const r0 = r - r % bh, c0 = c - c % bw; for (let i = r0; i < r0 + bh; i++) for (let j = c0; j < c0 + bw; j++) if (g[i][j] === v) return false; return true; };
    const count = () => { let best = null; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!g[r][c]) { const L = []; for (let v = 1; v <= N; v++) if (ok(r, c, v)) L.push(v); if (!best || L.length < best[2].length) best = [r, c, L]; } if (!best) return 1; let s = 0; const [r, c, L] = best; for (const v of L) { g[r][c] = v; s += count(); g[r][c] = 0; if (s > 1) break; } return s; };
    let holes = { 4: 7, 6: 16, 9: 40 }[N];
    for (const i of mix([...Array(N * N).keys()])) { if (!holes) break; const r = Math.floor(i / N), c = i % N, v = g[r][c]; g[r][c] = 0; if (count() !== 1) g[r][c] = v; else holes--; }
    const given = g.map(r => r.map(v => !!v)), cs = { 4: 150, 6: 110, 9: 84 }[N];
    let sel = null;
    screen('🔢 Sudoku ' + N + ' × ' + N, `<div class="mid"><div class="gr" id="gxB" style="grid-template-columns:repeat(${N},${cs}px);background:#f8fafc;border:4px solid #111"></div>
      <div class="side"><div class="msg" id="gxM">Stuknij puste pole, potem znak</div><div class="gr" style="grid-template-columns:repeat(${N === 4 ? 2 : 3},110px);grid-gap:12px;justify-content:center">${SYM.map((s, i) => `<button class="bt" data-v="${i + 1}" style="font-size:52px;margin:0;height:100px">${s}</button>`).join('')}<button class="bt" data-v="0" style="margin:0;height:100px">⌫</button></div></div></div>`, () => sudoku(N));
    const draw = () => {
      $('#gxB').innerHTML = g.map((r, y) => r.map((v, x) => `<div data-y="${y}" data-x="${x}" style="width:${cs}px;height:${cs}px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:${cs * .55}px;font-weight:800;border-right:${(x + 1) % bw ? 1 : 4}px solid #111;border-bottom:${(y + 1) % bh ? 1 : 4}px solid #111;color:${given[y][x] ? '#111' : v && v !== sol[y][x] ? '#dc2626' : '#2563eb'};background:${sel && sel[0] === y && sel[1] === x ? '#fde68a' : v && v !== sol[y][x] ? '#fee2e2' : '#f8fafc'}">${v ? SYM[v - 1] : ''}</div>`).join('')).join('');
      $('#gxB').querySelectorAll('[data-x]').forEach(e => e.onclick = () => { const y = +e.dataset.y, x = +e.dataset.x; if (!given[y][x]) { sel = [y, x]; draw(); } });
    };
    document.querySelectorAll('#gx [data-v]').forEach(b => b.onclick = () => { if (!sel) return; g[sel[0]][sel[1]] = +b.dataset.v; draw(); if (g.every((r, y) => r.every((v, x) => v === sol[y][x]))) $('#gxM').textContent = '🏆 Brawo! Rozwiązane'; });
    draw();
  }

  // ---------- wykreślanka ----------
  const WDEF = ['KOT', 'PIES', 'DOM', 'LAS', 'RYBA', 'MAMA', 'TATA', 'AUTO', 'ŻABA', 'KOŃ', 'ŚNIEG', 'SŁOŃCE', 'RZEKA', 'JEZIORO', 'ROWER', 'PIŁKA', 'KSIĄŻKA', 'JABŁKO', 'CHOINKA', 'GWIAZDA', 'MIŚ', 'SOWA', 'ZAMEK', 'ŁÓDKA'];
  window.gxWs = () => choose('🔤 Wykreślanka', [['Łatwa', '8 × 8, poziomo i pionowo', 8], ['Średnia', '10 × 10, też na ukos', 10], ['Trudna', '12 × 12', 12]], wordsearch);
  function wordsearch(N) {
    const own = gxWords().filter(w => w.length <= N), pool = own.length ? mix(own).concat(own.length < 5 ? mix(WDEF) : []) : mix(WDEF);
    const dirs = N === 8 ? [[1, 0], [0, 1]] : [[1, 0], [0, 1], [1, 1], [1, -1]], g = [...Array(N)].map(() => Array(N).fill('')), words = [], want = { 8: 6, 10: 8, 12: 11 }[N];
    for (const w of pool) {
      if (words.length >= want) break; if (w.length > N || words.some(o => o.w === w)) continue;
      for (let t = 0; t < 200; t++) {
        const [dx, dy] = pick(dirs), x = R(N), y = R(N), ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
        if (ex >= N || ey >= N || ey < 0 || [...w].some((ch, i) => g[y + dy * i][x + dx * i] && g[y + dy * i][x + dx * i] !== ch)) continue;
        [...w].forEach((ch, i) => g[y + dy * i][x + dx * i] = ch); words.push({ w, cells: [...w].map((_, i) => (y + dy * i) + ',' + (x + dx * i)), ok: 0 }); break;
      }
    }
    const AB = 'ABCDEFGHIJKLŁMNOPRSTUWYZĄĘÓŚŻ'; g.forEach(r => r.forEach((v, i) => { if (!v) r[i] = AB[R(AB.length)]; }));
    const cs = Math.floor(820 / N); let first = null; const found = new Set();
    screen('🔤 Wykreślanka', `<div class="mid"><div class="gr" id="gxB" style="grid-template-columns:repeat(${N},${cs}px);grid-gap:3px"></div><div class="side"><div class="msg" id="gxM">Stuknij pierwszą i ostatnią literę</div><div id="gxL" style="font-size:30px;line-height:1.7;font-weight:700"></div></div></div>`, () => wordsearch(N));
    const draw = () => {
      $('#gxB').innerHTML = g.map((r, y) => r.map((v, x) => `<button data-k="${y},${x}" style="width:${cs}px;height:${cs}px;border-radius:10px;font-size:${cs * .55}px;padding:0;background:${found.has(y + ',' + x) ? '#16a34a' : first === y + ',' + x ? '#d97706' : '#2a2b31'}">${v}</button>`).join('')).join('');
      $('#gxL').innerHTML = words.map(o => `<div style="${o.ok ? 'text-decoration:line-through;opacity:.45' : ''}">${o.w}</div>`).join('');
      $('#gxB').querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = b.dataset.k; if (!first) { first = k; draw(); return; }
        const o = words.find(o => !o.ok && ((o.cells[0] === first && o.cells[o.cells.length - 1] === k) || (o.cells[0] === k && o.cells[o.cells.length - 1] === first)));
        if (o) { o.ok = 1; o.cells.forEach(c => found.add(c)); }
        first = o || first === k ? null : k; draw();
        if (words.every(o => o.ok)) $('#gxM').textContent = '🏆 Wszystkie znalezione!';
      });
    };
    draw();
  }

  // ---------- mastermind ----------
  window.gxMm = () => choose('🕵️ Mastermind', [['Łatwy', '3 kolory z 4', [3, 4]], ['Średni', '4 kolory z 6', [4, 6]], ['Trudny', '5 kolorów z 8', [5, 8]]], master);
  function master([n, k]) {
    const COL = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#fb923c', '#f9a8d4', '#f8fafc'].slice(0, k), code = [...Array(n)].map(() => R(k)), rows = [], max = 10;
    let cur = [], end = false;
    const dot = (c, s = 52) => `<span style="display:inline-block;width:${s}px;height:${s}px;border-radius:50%;margin:3px 6px;vertical-align:middle;background:${c == null ? '#2a2b31' : COL[c]}"></span>`;
    const small = c => `<span style="display:inline-block;width:20px;height:20px;border-radius:50%;margin:2px;background:${c};border:2px solid #888"></span>`;
    screen('🕵️ Mastermind', `<div class="mid"><div id="gxB" style="min-width:${n * 70 + 160}px"></div><div class="side"><div class="msg" id="gxM">Zgadnij ukryty układ</div><p style="font-size:19px;opacity:.75">${small('#22c55e')} dobry kolor i miejsce<br>${small('#fff')} dobry kolor, złe miejsce</p>
      <div>${COL.map((c, i) => `<button data-c="${i}" style="width:100px;height:100px;border-radius:50%;background:${c};margin:8px"></button>`).join('')}</div><button class="bt" id="gxDel">⌫ Cofnij</button><button class="bt go" id="gxOk">Sprawdź</button></div></div>`, () => master([n, k]));
    const draw = () => { $('#gxB').innerHTML = rows.map(r => `<div style="margin:4px 0">${r.g.map(c => dot(c)).join('')}<span style="margin-left:14px">${small('#22c55e').repeat(r.b)}${small('#fff').repeat(r.w)}</span></div>`).join('') + (end ? `<div style="margin-top:14px;font-size:22px">Układ: ${code.map(c => dot(c, 40)).join('')}</div>` : `<div style="margin:4px 0">${[...Array(n)].map((_, i) => dot(cur[i])).join('')}</div>`); };
    document.querySelectorAll('#gx [data-c]').forEach(b => b.onclick = () => { if (!end && cur.length < n) { cur.push(+b.dataset.c); draw(); } });
    $('#gxDel').onclick = () => { if (!end) { cur.pop(); draw(); } };
    $('#gxOk').onclick = () => {
      if (end || cur.length < n) return;
      const b = cur.filter((c, i) => c === code[i]).length, w = COL.reduce((s, _, c) => s + Math.min(cur.filter(x => x === c).length, code.filter(x => x === c).length), 0) - b;
      rows.push({ g: cur, b, w }); cur = [];
      if (b === n) { end = true; $('#gxM').textContent = '🏆 Brawo! Za ' + rows.length + ' razem'; } else if (rows.length >= max) { end = true; $('#gxM').textContent = 'Koniec prób'; }
      draw();
    };
    draw();
  }

  // ---------- dokończ wzór (4 / 6 / 8 lat) ----------
  window.gxPat = () => choose('🧩 Dokończ wzór', [['4 lata', 'dwa obrazki na zmianę', 4], ['6 lat', 'trudniejsze wzory', 6], ['8 lat', 'ciągi liczb', 8]], pattern);
  function question(age) {
    const E = mix(['🍎', '🍌', '🍓', '⭐', '🌙', '🐟', '🐞', '🌼', '🚗', '🎈', '⚽', '🐢']);
    if (age < 8) {
      const unit = age === 4 ? [E[0], E[1]] : pick([[E[0], E[0], E[1]], [E[0], E[1], E[2]], [E[0], E[1], E[1], E[0]]]), len = age === 4 ? 5 : 7 + R(2);
      const seq = [...Array(len + 1)].map((_, i) => unit[i % unit.length]), a = seq.pop();
      return { seq, a, o: mix([a].concat(mix([...new Set(unit.concat(E[3], E[4]))].filter(x => x !== a)).slice(0, 2))) };
    }
    const s = 1 + R(9), d = 2 + R(8), seq = pick([() => [0, 1, 2, 3, 4].map(i => s + i * d), () => [0, 1, 2, 3, 4].map(i => s * 2 ** i), () => [0, 1, 2, 3, 4].map(i => 60 + s - i * d), () => { const L = [s]; for (let i = 1; i < 6; i++) L.push(L[i - 1] + i); return L; }])(), a = seq.pop();
    return { seq, a, o: mix([...new Set([a, a + d, a - 1, a + 2, a + 1])].slice(0, 3)) };
  }
  function pattern(age, i = 0, score = 0) {
    if (i === 10) { screen('🧩 Dokończ wzór', `<div class="mid"><div class="msg" style="font-size:56px">🏆 ${score} / 10</div></div>`, () => pattern(age)); return; }
    const q = question(age); let miss = false;
    const d = screen(`🧩 Dokończ wzór – ${i + 1} z 10`, `<div class="mid" style="flex-direction:column"><div style="font-size:${age === 8 ? 90 : 86}px;font-weight:900">${q.seq.map(x => `<span style="margin:0 ${age === 8 ? 22 : 6}px">${x}</span>`).join('')}<span style="margin-left:14px;color:#f59e0b">?</span></div>
      <div style="margin-top:50px">${q.o.map((x, j) => `<button data-o="${j}" style="font-size:80px;min-width:200px;padding:20px;margin:14px">${x}</button>`).join('')}</div></div>`, () => pattern(age));
    d.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      if (q.o[+b.dataset.o] !== q.a) { miss = true; b.style.background = '#b91c1c'; return; }
      b.style.background = '#16a34a'; d.querySelectorAll('[data-o]').forEach(x => x.onclick = null); setTimeout(() => { if (document.body.contains(d)) pattern(age, i + 1, score + (miss ? 0 : 1)); }, 700);
    });
  }
})();
