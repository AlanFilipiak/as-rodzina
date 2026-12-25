// ---------- Odliczanie dla dzieci: włączane z telefonu, na ramce duży zegar, uprzedzenie i dzwonek ----------
// wpis w kolekcji frame: {id: cd_…, cd: 1, kt: 1, at, len, label}; ramka potwierdza wyświetlenie wpisem cda_<id>
(() => {
  const FR = () => !!window.FRAME, T = () => cdAll().filter(c => c.kt && c.at > Date.now()), ack = id => { const a = byId('frame', 'cda_' + id); return a && !a.del; };
  const kidMe = () => !FR() && kids().some(k => !isAdult(k) && (k.name || '').toLowerCase() === String(S.me || '').trim().toLowerCase());
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const LAB = ['Koniec zabawy', 'Koniec bajki', 'Koniec grania', 'Sprzątamy', 'Wychodzimy', 'Do łóżek'], MIN = [5, 10, 15, 20, 30, 45];
  let lab = 'Koniec zabawy';
  const send = (m, l) => { if (kidMe()) return toast('Odliczanie włącza mama albo tata'); m = Math.round(+m); if (!(m >= 1 && m <= 600)) return toast('Podaj od 1 do 600 minut'); put('frame', { id: 'cd_' + uid(), cd: 1, kt: 1, at: Date.now() + m * 6e4, len: m, label: l || 'Koniec!' }); sync(false); toast('Wysłane: ' + (l || 'Koniec!') + ' za ' + m + ' min'); render(); };
  window.odlGo = m => { const e = $('#odL'); send(m, e ? e.value.trim() : lab); };
  window.odlOwn = () => { const v = $('#odM').value; if (!v) return toast('Wpisz liczbę minut'); odlGo(v); };
  window.odlLab = i => { lab = LAB[i]; if ($('#odL')) $('#odL').value = lab; $$('.odlb button').forEach((b, j) => b.classList.toggle('on', j === i)); };
  window.odlTyp = v => { lab = v; $$('.odlb button').forEach((b, j) => b.classList.toggle('on', LAB[j] === v)); };
  window.odlAdd = (id, m) => { const c = byId('frame', id); if (kidMe() || !c || c.del || c.at <= Date.now()) return render(); c.at = Math.max(Date.now() + 5000, c.at + m * 6e4); c.len = Math.max(1, (c.len || 0) + m); put('frame', c); sync(false); render(); };
  window.odlStop = id => { if (kidMe()) return; cdRm(id); sync(false); render(); toast('Odliczanie wyłączone'); };
  // „za 10 minut koniec bajki”, „kwadrans i sprzątamy”
  window.odlParse = t => { let s = ' ' + String(t || '').toLowerCase() + ' ', m = 0; const W = { jedn: 1, dwie: 2, trzy: 3, cztery: 4, 'pięć': 5, 'dziesięć': 10, 'piętnaście': 15, 'dwadzieścia': 20, 'trzydzieści': 30 };
    const cut = (re, f) => { const x = s.match(re); if (x) { m += f(x); s = s.replace(x[0], ' '); } };
    cut(/(?:za )?pół godziny/, () => 30); cut(/(?:za )?kwadrans/, () => 15); cut(/(?:za )?(\d+)\s*(?:godzin\S*|h )/, x => x[1] * 60); cut(/(?:za )?godzin[ęy]/, () => 60); cut(/(?:za )?(\d+)\s*min\S*/, x => +x[1]);
    if (!m) cut(new RegExp('(?:za )?(' + Object.keys(W).join('|') + ')\\S*\\s*min\\S*'), x => W[x[1]]);
    s = s.replace(/^\s*(no|ustaw|włącz|odliczanie|minutnik|timer|i|to|,|\s)+(?=\s|$)/, ' ').replace(/[\s,.]+$/, '').replace(/^[\s,.]+/, '').replace(/^(i|na)\s+/, ''); return { m, l: s ? s.charAt(0).toUpperCase() + s.slice(1) : '' }; };
  window.odlSay = () => listen('Za ile i co, np. „za 10 minut koniec bajki”', t => { const r = odlParse(t); if (!r.m) return toast('Nie usłyszałem liczby minut: ' + t, 5000); send(r.m, r.l || lab); });

  const cont = () => { const p = Object.assign({}, frPing()); return p.seen ? Date.now() - p.seen : Infinity; };
  const run = c => `<div class="odr"><div class="odc"><div><b>${esc(c.label)}</b><span>${ack(c.id) ? 'widać na ramce ✓' : 'czekam, aż ramka to pokaże…'}</span></div><strong data-odl="${c.at}">${mmss(c.at - Date.now())}</strong></div><div class="btns"><button class="b" onclick="event.stopPropagation();odlAdd('${c.id}',5)">+5 min</button><button class="b" onclick="event.stopPropagation();odlAdd('${c.id}',-1)">−1 min</button><span style="flex:1"></span><button class="b danger" onclick="event.stopPropagation();odlStop('${c.id}')">Wyłącz</button></div></div>`;
  PAGES.odl = { title: () => 'Odliczanie na ramce', r: () => { const L = T(), far = cont() > 5 * 6e4 && !L.some(c => ack(c.id));
    return `${L.length ? `<div class="card odon"><h2>Trwa odliczanie</h2>${L.map(run).join('')}</div>` : ''}
      <div class="card odnew"><h2>Nowe odliczanie</h2>${far ? `<p class="odw">Ramka nie odzywa się od ponad 5 minut. Sprawdź, czy jest włączona i ma Wi-Fi.</p>` : ''}
      <div class="odlb">${LAB.map((l, i) => `<button class="${l === lab ? 'on' : ''}" onclick="odlLab(${i})">${l}</button>`).join('')}</div>
      <label>Co się wtedy stanie<input id="odL" value="${esc(lab)}" maxlength="40" oninput="odlTyp(this.value)"></label>
      <div class="odm">${MIN.map(m => `<button class="b pri" onclick="odlGo(${m})"><b>${m}</b>min</button>`).join('')}</div>
      <div class="odo"><input id="odM" type="number" inputmode="numeric" min="1" max="600" placeholder="inna liczba minut"><button class="b" onclick="odlOwn()">Włącz</button></div>
      <button class="b" style="width:100%;margin-top:10px" onclick="odlSay()">🎤 Powiedz, np. „za 10 minut koniec bajki”</button></div>
      <p class="mut">Ramka pokaże duży zegar w ciągu około 20 sekund. Uprzedzi dzieci 5 minut i minutę przed końcem, a na koniec zadzwoni.</p>`; } };
  window.cdMin = m => { const e = $('#cdPl'); send(m, e ? e.value.trim() : ''); };

  if (!FR()) {
    if (typeof TILES !== 'undefined') TILES.push({ k: 'odl', ic: '⏱️', c: '#6fdcb4', t: 'Odliczanie', on: "openP({t:'odl'})" });
    if (window.dashSub) { const s0 = window.dashSub; window.dashSub = () => { const o = s0() || {}, L = T(); o.odl = [L.length ? 'trwa: ' + L[0].label : 'za 10 minut koniec', L.length ? 1 : 0]; return o; }; }
    const d0 = TABS.dash.r; TABS.dash.r = function () { const h = d0.apply(this, arguments), L = T(); if (!L.length || kidMe()) return h; const c = `<div class="card warm odD" onclick="openP({t:'odl'})"><h2>⏱️ Odliczanie na ramce</h2>${L.map(run).join('')}</div>`, i = h.indexOf('<div class="secs"'); return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i); };
    let on = 0, k = 0; setInterval(() => { $$('[data-odl]').forEach(e => { e.textContent = mmss(+e.dataset.odl - Date.now()); }); const L = T();
      if (L.length < on && !$('#ov.on') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) render(); on = L.length;
      if (L.some(c => !ack(c.id)) && ++k % 5 === 0 && document.visibilityState === 'visible') sync(false); }, 1000);   // szybciej czekamy na potwierdzenie z ramki
  } else {
    // ---- ramka: duży zegar na cały ekran, po dotknięciu „Schowaj” mały w rogu ----
    let hid = {}, was = {}, ac = null, cur = '';
    const chime = n => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); for (let i = 0; i < n; i++) [660, 880].forEach((f, j) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .9 + j * .28; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .65); }); } catch (e) { } };
    document.addEventListener('touchstart', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }, { once: true, capture: true });
    const wake = () => { if (typeof ssOff === 'function') ssOff(); };
    window.odlHide = () => { hid[cur] = 1; if (frView === 'home') frRender(); tick(); }; window.odlBig = () => { delete hid[cur]; tick(); };
    const say = min => min + ' ' + plural(min, 'minuta', 'minuty', 'minut');
    const tick = () => {
      let e = $('#odl'); const c = T()[0]; if (!c) { if (e) e.remove(); cur = ''; return; }
      const left = c.at - Date.now(), mins = left / 6e4, w = was[c.id] || (was[c.id] = { five: mins <= 5, one: mins <= 1 });
      if (cur !== c.id) { cur = c.id; if (e) e.remove(); e = null; if (!w.shown) { w.shown = 1; wake(); chime(1); if (!ack(c.id)) { put('frame', { id: 'cda_' + c.id, ack: 1 }); sync(false); } } }
      if (mins > 5.1) w.five = false; if (mins > 1.1) w.one = false;   // ktoś dołożył minut
      if (!w.five && mins <= 5) { w.five = true; delete hid[c.id]; wake(); chime(2); } if (!w.one && mins <= 1) { w.one = true; delete hid[c.id]; wake(); chime(3); }
      if (!e) { e = document.createElement('div'); e.id = 'odl'; e.innerHTML = `<div class="obig"><div class="oring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" class="obg"/><circle cx="100" cy="100" r="92" class="ofg" transform="rotate(-90 100 100)"/></svg><div class="otx"><b></b><span></span></div></div><h1></h1><button class="hb" onclick="odlHide()">Schowaj</button></div><button class="osm" onclick="odlBig()"><b></b><span></span></button>`; document.body.appendChild(e); }
      const p = Math.max(0, Math.min(1, left / ((c.len || 1) * 6e4))), col = mins <= 1 ? '#ff7b6b' : mins <= 5 ? '#f5b064' : '#6fdcb4', tx = mmss(left);
      const clk = $('#fr .cds'), ss = $('#ss'), dup = clk && clk.offsetWidth && !(ss && ss.style.display === 'block');   // na pulpicie czas stoi już obok zegara
      e.className = (hid[c.id] ? 'sm' + (dup ? ' dup' : '') : '') + (mins <= 1 ? ' last' : ''); e.querySelector('.obig h1').textContent = c.label; e.querySelector('.osm span').textContent = c.label; $$('#odl .otx b,#odl .osm b').forEach(b => { b.textContent = tx; });
      e.querySelector('.otx span').textContent = mins <= 1 ? 'ostatnia minuta!' : 'jeszcze ' + say(Math.ceil(mins)); const f = e.querySelector('.ofg'); f.style.stroke = col; f.style.strokeDasharray = 578; f.style.strokeDashoffset = 578 * (1 - p); e.querySelector('.osm b').style.color = col;
    };
    setInterval(tick, 500); tick();
    // po końcu: sprzątamy potwierdzenie, a dzwonek sam cichnie po minucie
    const r0 = window.ring; let nx = 0; window.ring = function () { const x = r0.apply(this, arguments), a = String(arguments[0] || ''); if (/^⏳/.test(a)) { clearTimeout(nx); const el = $('#ring'); nx = setTimeout(() => { if (el && el === $('#ring')) ringStop(); }, 6e4); } return x; };
    setInterval(() => { live('frame').filter(a => a.ack).forEach(a => { const c = byId('frame', a.id.slice(4)); if (!c || c.del) { a.del = 1; put('frame', a); } }); }, 3e4);
    document.addEventListener('click', e => { if (cur && e.target.closest && e.target.closest('#fr .cds')) { e.stopPropagation(); e.preventDefault(); odlBig(); } }, true);   // dotknięcie odliczania przy zegarze pokazuje duży
  }
  if (typeof TUTS !== 'undefined') TUTS.p_odl = [['.odlb', 'Wybierz, co ma się wydarzyć, albo wpisz własny tekst poniżej.'], ['.odm', 'Stuknij liczbę minut. Odliczanie od razu leci na ramkę.'], ['.odnew .b[onclick="odlSay()"]', 'Możesz też powiedzieć: za 10 minut koniec bajki.'], ['.odon', 'Gdy odliczanie trwa, tu dołożysz 5 minut albo je wyłączysz.']];
  document.head.insertAdjacentHTML('beforeend', `<style>.odc{display:flex;align-items:center}.odc>div{flex:1;min-width:0}.odc b{display:block;font-size:18px}.odc span{color:var(--mut);font-size:13.500px}.odc strong{font-size:38px;font-variant-numeric:tabular-nums;color:#6fdcb4;margin-left:12px}:root[data-theme=light] .odc strong{color:#17805c}.odr+.odr{border-top:1px solid var(--ln);margin-top:12px;padding-top:12px}.odr .btns{margin-top:8px}.odw{color:#f5b064}
.odlb{display:flex;flex-wrap:wrap;margin-bottom:6px}.odlb button{border:1px solid var(--ln);background:rgba(127,140,170,.14);color:var(--tx);font:inherit;font-size:15px;border-radius:99px;padding:10px 16px;margin:0 8px 8px 0}.odlb .on{background:#6fdcb4;color:#06231a;border-color:#6fdcb4;font-weight:700}.odm{display:grid;grid-template-columns:repeat(3,1fr);grid-gap:10px;margin-top:12px}.odm .b{padding:14px 4px;display:block;text-align:center}.odm .b b{display:block;font-size:30px;line-height:1.1}.odo{display:flex;margin-top:12px}.odo input{flex:1;min-width:0;margin:0 10px 0 0}
#odl{position:fixed;left:0;top:0;right:0;bottom:0;z-index:98;background:radial-gradient(circle at 50% 35%,#1b2a44,#0a0f1c 70%);color:#f4f6fb;font-family:PJS,sans-serif}#odl .obig{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center}#odl .osm{display:none}#odl .oring{position:relative;width:62vh;height:62vh}#odl svg{width:100%;height:100%;display:block}#odl circle{fill:none;stroke-width:12;stroke-linecap:round}#odl .obg{stroke:rgba(255,255,255,.1)}#odl .ofg{transition:stroke-dashoffset .5s linear}#odl .otx{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center}#odl .otx b{font-size:15vh;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}#odl .otx span{font-size:3.600vh;margin-top:1vh;color:#c9d2e6}#odl h1{font-size:7vh;margin:2.500vh 20px;text-align:center;line-height:1.1}#odl .hb{border:0;border-radius:99px;background:rgba(255,255,255,.14);color:#f4f6fb;font:inherit;font-size:22px;padding:14px 34px}
#odl.last .oring{animation:odP 1s infinite}@keyframes odP{50%{transform:scale(1.03)}}#odl.sm{left:50%;right:auto;top:10px;bottom:auto;background:none;transform:translateX(-50%)}#odl.sm .obig{display:none}#odl.sm.dup{display:none}#odl.sm .osm{display:flex;align-items:center;border:1px solid rgba(255,255,255,.25);border-radius:99px;background:#18243a;color:#f4f6fb;font:inherit;padding:9px 24px;box-shadow:0 8px 26px rgba(0,0,0,.45)}#odl .osm b{font-size:30px;margin-right:14px;font-variant-numeric:tabular-nums}#odl .osm span{font-size:19px}</style>`);
})();
