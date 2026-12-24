// ---------- Film od Mikołaja: telefon wysyła link, ramka pobiera po cichu i pokazuje kartkę ----------
(() => {
  const rec = () => byId('frame', 'santa') || { id: 'santa' };
  const stat = () => byId('frame', 'santa_state') || { id: 'santa_state' };
  const fileId = u => (String(u || '').match(/[-\w]{25,}/) || [''])[0];

  // ---- telefon (karta w ustawieniach ramki) ----
  window.santaCard = () => {
    const s = rec(), st = stat(), same = s.vid && st.vid === s.vid;
    const info = !s.vid ? '' : !same ? '⏳ Czekam, aż ramka odbierze film…' : st.state === 'ok' ? '✅ Film jest na ramce' : String(st.state).startsWith('err:') ? '❌ ' + esc(st.state.slice(4)) : '⏳ Ramka pobiera… ' + (String(st.state).split(':')[1] || 0) + ' MB';
    return `<div class="card"><h2>🎅 Film od Mikołaja</h2><p class="mut">1. Wgraj film na Dysk Google (dowolny folder poza zdjęciami).<br>2. Udostępnij go: „Każdy, kto ma link”.<br>3. Wklej link i wyślij. Dzieci nic nie zobaczą, dopóki nie pokażesz kartki.</p>
      <input id="snL" placeholder="https://drive.google.com/file/d/…" value="${esc(s.url || '')}">
      <button class="b" style="width:100%;margin-top:8px" onclick="santaSend()">1️⃣ Wyślij film na ramkę (po cichu)</button>
      ${info ? `<p>${info}</p>` : ''}
      ${s.vid ? `<button class="b pri" style="width:100%" onclick="santaShow(${s.show ? 0 : 1})">${s.show ? '🙈 Schowaj kartkę' : '2️⃣ 🎅 Pokaż kartkę dzieciom'}</button><button class="b" style="width:100%;margin-top:8px" onclick="santaRemove()">🗑️ Usuń film z ramki</button>` : ''}</div>`;
  };
  const save = o => { put('frame', o); sync(false); render(); };
  window.santaSend = () => {
    const url = $('#snL').value.trim(), vid = fileId(url);
    if (!vid || /\/folders\//.test(url)) return toast('Wklej link do samego filmu, nie do folderu');
    save(Object.assign(rec(), { url, vid, show: 0, ts: Date.now() })); toast('Wysłane. Ramka zacznie pobierać.');
  };
  window.santaShow = on => {
    const st = stat();
    if (on && !(st.vid === rec().vid && st.state === 'ok') && !confirm('Ramka jeszcze nie potwierdziła, że ma film. Pokazać kartkę, gdy tylko go pobierze?')) return;
    save(Object.assign(rec(), { show: on ? Date.now() : 0 }));
  };
  window.santaRemove = () => { if (confirm('Usunąć film i kartkę z ramki?')) save(Object.assign(rec(), { url: '', vid: '', show: 0 })); };

  if (!window.FRAME) return;
  // ---- ramka ----
  const V = () => window.__santa || (N && N.videoState ? N : null);
  let shown = 0, last = '', box = null;
  const ringBell = on => { const v = V(); if (v && v.santaRing) v.santaRing(on); };
  const hide = () => { if (box) { if (box.className === 'big') ringBell(false); box.remove(); box = null; } };
  function card(vid, big) {
    hide(); if (big && window.ssOff) ssOff(); box = document.createElement('div'); box.id = 'santa'; box.className = big ? 'big' : '';
    box.innerHTML = big ? `<div class="snw"><div class="sne">🎅</div><h1>Masz wiadomość od Świętego Mikołaja!</h1><button class="snp">▶ Otwórz</button></div>${[...Array(30)].map((_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${(i * 7) % 11}s;animation-duration:${7 + i % 5}s">❄</i>`).join('')}` : '<button class="snp">🎅 Film od Mikołaja</button>';
    box.querySelector('.snp').onclick = () => { card(vid, false); V().videoPlay(vid); };
    document.body.appendChild(box);
    if (big) ringBell(true);
  }
  function tick() {
    const v = V(); if (!v) return;
    const s = rec(), prev = stat();
    if (last && last !== s.vid) { v.videoDel(last); hide(); shown = 0; }
    last = s.vid || '';
    if (!s.vid) { hide(); return; }
    let state = v.videoState(s.vid);
    // po błędzie próbujemy znowu dopiero, gdy z telefonu przyjdzie nowe „Wyślij”
    if (state === 'no' || (state.startsWith('err') && prev.ts !== s.ts)) { v.videoGet(s.vid); state = v.videoState(s.vid); }
    if (prev.vid !== s.vid || prev.state !== state || prev.ts !== s.ts) { put('frame', { id: 'santa_state', vid: s.vid, state, ts: s.ts }); sync(false); }
    if (!s.show) { hide(); shown = 0; return; }
    if (state === 'ok' && shown !== s.show) { shown = s.show; card(s.vid, true); }
    else if (box && box.className === 'big' && window.ssOff) ssOff();   // nie wygaszaj, póki czeka na dziecko
  }
  window.santaTick = tick;
  setInterval(tick, 4000);
  setInterval(() => { if (S.url && !syncing) sync(false); }, 15000);
  document.head.insertAdjacentHTML('beforeend', `<style>#santa{position:fixed;right:20px;bottom:20px;z-index:120}#santa .snp{border:0;border-radius:40px;background:#c62828;color:#fff;font:inherit;font-size:24px;font-weight:800;padding:14px 28px;box-shadow:0 8px 30px #0008}
#santa.big{left:0;top:0;right:0;bottom:0;background:radial-gradient(circle at 50% 35%,#1d5c3a,#0b1f2e);display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff;text-align:center}#santa .snw{position:relative;z-index:2;padding:20px}#santa .sne{font-size:26vh;line-height:1.1;animation:snb 1.6s ease-in-out infinite}#santa h1{font-size:6.5vh;margin:2vh 0 4vh;text-shadow:0 3px 12px #000a}#santa.big .snp{font-size:6vh;padding:2.5vh 8vh}
#santa i{position:absolute;top:-8%;font-style:normal;font-size:28px;opacity:.75;animation:snf linear infinite}@keyframes snf{to{transform:translateY(120vh) rotate(360deg)}}@keyframes snb{50%{transform:translateY(-2vh) rotate(5deg)}}</style>`);
})();
