// ---------- Niespodzianka na ramce: kartka (Mikołaj, Zajączek, wiadomość…) z dzwonkiem, filmem i/lub tekstem ----------
(() => {
  const rec = () => byId('frame', 'santa') || { id: 'santa' };
  const stat = () => byId('frame', 'santa_state') || { id: 'santa_state' };
  const fileId = u => (String(u || '').match(/[-\w]{25,}/) || [''])[0];

  // id rekordów zostały 'santa' – zgodność z tym, co już jest w arkuszu
  const KINDS = {
    mikolaj: { e: '🎅', n: 'Mikołaj', t: 'Masz wiadomość od Świętego Mikołaja!', bg: '#1d5c3a,#0b1f2e', f: '❄', b: '#c62828' },
    zajac: { e: '🐰', n: 'Zajączek', t: 'Zajączek zostawił Ci wiadomość!', bg: '#5aa84f,#1f4d2b', f: '🌷', b: '#ef6c00' },
    wrozka: { e: '🧚', n: 'Wróżka Zębuszka', t: 'Wróżka Zębuszka ma dla Ciebie wiadomość!', bg: '#7b4fb0,#22123d', f: '✨', b: '#d81b60' },
    urodziny: { e: '🎂', n: 'Urodziny', t: 'Wszystkiego najlepszego!', bg: '#d0568a,#4a1637', f: '🎈', b: '#6a1b9a' },
    wiadomosc: { e: '💌', n: 'Zwykła wiadomość', t: 'Masz nową wiadomość!', bg: '#2f6fa8,#0e2038', f: '💛', b: '#ef6c00' },
    wlasne: { e: '🎁', n: 'Własna', t: 'Niespodzianka!', bg: '#00796b,#062b27', f: '⭐', b: '#c62828' } };
  const kindOf = s => KINDS[s.kind] || KINDS.mikolaj;
  const has = s => !!(s.vid || s.text || s.kind);

  // ---- telefon (karta w ustawieniach ramki) ----
  let draft = null;   // to, co wpisane, nie znika przy odświeżeniu ekranu
  const form = () => draft || (s => ({ kind: s.kind || 'mikolaj', title: s.title || '', text: s.text || '', url: s.url || '', ring: s.ring === 0 ? 0 : 1 }))(rec());
  window.santaSet = (k, v) => { draft = Object.assign(form(), { [k]: v }); if (k === 'kind') render(); };
  window.santaCard = () => {
    const s = rec(), st = stat(), d = form(), same = has(s) && st.ts === s.ts && (st.vid || '') === (s.vid || '');
    const info = !has(s) ? '' : !same ? '⏳ Czekam, aż ramka odbierze…' : st.state === 'ok' ? '✅ Ramka ma już wszystko' : String(st.state).startsWith('err:') ? '❌ ' + esc(st.state.slice(4)) : '⏳ Ramka pobiera film… ' + (String(st.state).split(':')[1] || 0) + ' MB';
    return `<div class="card"><h2>${KINDS[d.kind].e} Niespodzianka na ramce</h2><p class="mut">Od kogo lub jaka to kartka?</p>
      <div style="display:flex;flex-wrap:wrap">${Object.entries(KINDS).map(([k, x]) => `<button class="b${k === d.kind ? ' pri' : ''}" style="margin:0 6px 6px 0" onclick="santaSet('kind','${k}')">${x.e} ${x.n}</button>`).join('')}</div>
      <input id="snT" maxlength="80" placeholder="${esc(KINDS[d.kind].t)}" value="${esc(d.title)}" oninput="santaSet('title',this.value)">
      <textarea id="snX" rows="3" style="width:100%;margin-top:8px" placeholder="Treść wiadomości (można pominąć, gdy jest film)" oninput="santaSet('text',this.value)">${esc(d.text)}</textarea>
      <input id="snL" style="margin-top:8px" placeholder="Link do filmu na Dysku (można pominąć)" value="${esc(d.url)}" oninput="santaSet('url',this.value)">
      <p class="mut">Film: udostępnij go na Dysku „Każdy, kto ma link” i wklej link do pliku, nie do folderu.</p>
      <label style="display:block;margin:6px 0"><input type="checkbox" style="width:auto" ${d.ring ? 'checked' : ''} onchange="santaSet('ring',this.checked?1:0)"> 🔔 Głośny dzwonek</label>
      <button class="b" style="width:100%;margin-top:8px" onclick="santaSend()">1️⃣ Wyślij na ramkę (po cichu)</button>
      ${info ? `<p>${info}</p>` : ''}
      ${has(s) ? `<button class="b pri" style="width:100%" onclick="santaShow(${s.show ? 0 : 1})">${s.show ? '🙈 Schowaj kartkę' : '2️⃣ ' + kindOf(s).e + ' Pokaż kartkę dzieciom'}</button><button class="b" style="width:100%;margin-top:8px" onclick="santaRemove()">🗑️ Usuń z ramki</button>` : ''}</div>`;
  };
  const save = o => { put('frame', o); sync(false); render(); };
  window.santaSend = () => {
    const d = form(), url = d.url.trim(), vid = url ? fileId(url) : '';
    if (url && (!vid || /\/folders\//.test(url))) return toast('Wklej link do samego filmu, nie do folderu');
    if (!vid && !d.text.trim()) return toast('Wpisz treść wiadomości albo wklej link do filmu');
    draft = null;
    save(Object.assign(rec(), { kind: d.kind, title: d.title.trim(), text: d.text.trim(), url, vid, ring: d.ring, show: 0, ts: Date.now() })); toast('Wysłane. Kartka czeka, aż ją pokażesz.');
  };
  window.santaShow = on => {
    const s = rec(), st = stat();
    if (on && s.vid && !(st.vid === s.vid && st.state === 'ok') && !confirm('Ramka jeszcze nie potwierdziła, że ma film. Pokazać kartkę, gdy tylko go pobierze?')) return;
    save(Object.assign(s, { show: on ? Date.now() : 0 }));
  };
  window.santaRemove = () => { if (confirm('Usunąć kartkę (i film) z ramki?')) { draft = null; save(Object.assign(rec(), { kind: '', title: '', text: '', url: '', vid: '', show: 0, ts: Date.now() })); } };

  if (!window.FRAME) return;
  // ---- ramka ----
  const V = () => window.__santa || (N && N.videoState ? N : null);
  let shown = 0, last = '', box = null, sig = 0;
  const ringBell = on => { const v = V(); if (v && v.santaRing) v.santaRing(on); };
  const hide = () => { if (box) { if (box.dataset.ring) ringBell(false); box.remove(); box = null; } };
  // mode: 'big' = czeka na dotknięcie, 'read' = otwarta, 'small' = przycisk w rogu
  function card(mode) {
    const s = rec(), k = kindOf(s), title = s.title || k.t;
    hide(); if (mode !== 'small' && window.ssOff) ssOff();
    box = document.createElement('div'); box.id = 'santa'; box.className = mode === 'small' ? '' : 'big ' + mode;
    box.style.setProperty('--b', k.b); if (mode !== 'small') box.style.background = `radial-gradient(circle at 50% 35%,${k.bg})`;
    const fall = [...Array(30)].map((_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${(i * 7) % 11}s;animation-duration:${7 + i % 5}s">${k.f}</i>`).join('');
    box.innerHTML = mode === 'small' ? `<button class="snp">${k.e} ${esc(k.n === 'Własna' ? title : k.n)}</button>`
      : mode === 'big' ? `<div class="snw"><div class="sne">${k.e}</div><h1>${esc(title)}</h1><button class="snp">▶ Otwórz</button></div>${fall}`
      : `<div class="snw"><h1>${k.e} ${esc(title)}</h1>${s.text ? `<div class="snx">${esc(s.text)}</div>` : ''}${s.vid ? '<button class="snp">▶ Obejrzyj film</button> ' : ''}<button class="snc">Zamknij</button></div>${fall}`;
    const play = () => V().videoPlay(s.vid);
    const p = box.querySelector('.snp');
    if (p) p.onclick = mode === 'read' ? play : () => { const txt = !!s.text || !s.vid; card(txt ? 'read' : 'small'); if (s.vid) play(); };
    const c = box.querySelector('.snc'); if (c) c.onclick = () => card('small');
    document.body.appendChild(box);
    if (mode === 'big' && s.ring !== 0) { box.dataset.ring = 1; ringBell(true); }
  }
  function tick() {
    const v = V(); if (!v) return;
    const s = rec(), prev = stat();
    if (last && last !== (s.vid || '')) v.videoDel(last);
    last = s.vid || '';
    if (sig !== s.ts) { sig = s.ts; hide(); shown = 0; }   // nowa treść z telefonu
    if (!has(s)) { hide(); return; }
    let state = 'ok';
    if (s.vid) {
      state = v.videoState(s.vid);
      // po błędzie próbujemy znowu dopiero, gdy z telefonu przyjdzie nowe „Wyślij”
      if (state === 'no' || (state.startsWith('err') && prev.ts !== s.ts)) { v.videoGet(s.vid); state = v.videoState(s.vid); }
    }
    if ((prev.vid || '') !== (s.vid || '') || prev.state !== state || prev.ts !== s.ts) { put('frame', { id: 'santa_state', vid: s.vid || '', state, ts: s.ts }); sync(false); }
    if (!s.show) { hide(); shown = 0; return; }
    if (state === 'ok' && shown !== s.show) { shown = s.show; card('big'); }
    else if (box && box.classList.contains('big') && window.ssOff) ssOff();   // nie wygaszaj, póki kartka jest na wierzchu
  }
  window.santaTick = tick;
  setInterval(tick, 4000);
  setInterval(() => { if (S.url && !syncing) sync(false); }, 15000);
  document.head.insertAdjacentHTML('beforeend', `<style>#santa{position:fixed;right:20px;bottom:20px;z-index:120}#santa .snc{border:2px solid #fff8;border-radius:40px;background:transparent;color:#fff;font:inherit;font-size:3.5vh;padding:1.5vh 5vh}#santa .snx{white-space:pre-wrap;font-size:5vh;max-height:50vh;overflow:auto;margin:0 auto 4vh;max-width:85vw}#santa .snp{border:0;border-radius:40px;background:var(--b,#c62828);color:#fff;font:inherit;font-size:24px;font-weight:800;padding:14px 28px;box-shadow:0 8px 30px #0008}
#santa.big{left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff;text-align:center}#santa .snw{position:relative;z-index:2;padding:20px}#santa .sne{font-size:26vh;line-height:1.1;animation:snb 1.6s ease-in-out infinite}#santa h1{font-size:6.5vh;margin:2vh 0 4vh;text-shadow:0 3px 12px #000a}#santa.big .snp{margin:0 1vw;font-size:6vh;padding:2.5vh 8vh}
#santa i{position:absolute;top:-8%;font-style:normal;font-size:28px;opacity:.75;animation:snf linear infinite}@keyframes snf{to{transform:translateY(120vh) rotate(360deg)}}@keyframes snb{50%{transform:translateY(-2vh) rotate(5deg)}}</style>`);
})();
