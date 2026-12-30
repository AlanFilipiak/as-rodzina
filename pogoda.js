// ---------- Ramka: kafel pogody (radar, księżyc, 7 dni) i pełny ekran z parametrami ----------
(() => {
  if (!window.FRAME) return;
  const $q = s => document.querySelector(s), r0 = Math.round, pad = n => String(n).padStart(2, '0');
  const ds = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const DOW = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'], num1 = x => (Math.round(x * 10) / 10).toLocaleString('pl-PL');
  // --- jeden komplet ikon pogody ---
  const CL = (x, y, s, f) => `<path transform="translate(${x} ${y}) scale(${s})" d="M14 34a10 10 0 0 1-.6-20A14 14 0 0 1 40 11a11.500 11.500 0 0 1 2 23Z" fill="${f}"/>`;
  const SUN = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#ffc84a"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0 ${-r - 3.500}V${-r - 7.500}" stroke="#ffc84a" stroke-width="2.600" stroke-linecap="round" transform="rotate(${a})"/>`).join('')}</g>`;
  const MOO = (x, y) => `<path transform="translate(${x} ${y})" d="M9 4A11 11 0 1 1-3-11 9 9 0 0 0 9 4Z" fill="#f1e3b4"/>`;
  const DR = (n, c) => (n === 1 ? [30] : n === 2 ? [23, 36] : [18, 29, 40]).map(x => `<path d="M${x} 46l-3 8" stroke="${c}" stroke-width="3.400" stroke-linecap="round"/>`).join('');
  const SN = n => (n === 1 ? [29] : n === 2 ? [22, 36] : [17, 29, 41]).map((x, i) => `<g transform="translate(${x} ${i % 2 ? 53 : 49})" stroke="#e8f3ff" stroke-width="2" stroke-linecap="round"><path d="M0-4V4M-3.500-2L3.500 2M-3.500 2L3.500-2"/></g>`).join('');
  const icon = (c, px, night) => { const S0 = night ? MOO(22, 22) : SUN(22, 22, 9), hi = '#c9d6ee', lo = '#8fa3c7'; let g;
    if (c === 0) g = night ? `<g transform="translate(30 31) scale(1.700)">${MOO(0, 0)}</g>` : SUN(30, 30, 13); else if (c === 1) g = (night ? `<g transform="translate(26 26) scale(1.300)">${MOO(0, 0)}</g>` : SUN(26, 26, 11)) + CL(22, 28, .7, hi); else if (c === 2) g = S0 + CL(8, 16, .95, hi);
    else if (c === 3) g = CL(20, 6, .75, lo) + CL(4, 14, 1, hi); else if (c === 45 || c === 48) g = CL(6, 2, .95, hi) + '<path d="M12 42H48M17 49H43M22 56H38" stroke="#aab9d6" stroke-width="3" stroke-linecap="round"/>';
    else if (c >= 95) g = CL(4, 4, 1, lo) + '<path d="M31 37l-8 11h7l-3 10 11-14h-7l4-7z" fill="#ffc84a"/>'; else { const snow = c >= 71 && c <= 77 || c === 85 || c === 86, n = [51, 61, 71, 80, 85, 77, 56, 66].includes(c) ? 1 : [53, 63, 73, 81].includes(c) ? 2 : 3, mix = [56, 57, 66, 67].includes(c);
      g = ([51, 53, 80, 85].includes(c) ? S0 : '') + CL(4, 6, 1, n > 2 ? lo : hi) + (snow ? SN(n) : DR(n, mix ? '#bfe6ff' : '#4ea1ff')); }
    return `<svg class="wxi" viewBox="0 0 60 60" style="width:${px};height:${px}" aria-hidden="true">${g}</svg>`; };
  const u = x => `calc(var(--u)*${x})`, W = () => window.frWx && frWx(), nm = c => (window.frWX[c] || ['', ''])[1];
  const isN = t => { const w = W(), d = w && w.daily, k = t.slice(0, 10), i = d && d.sunrise ? d.time.indexOf(k) : -1; return i >= 0 ? t < d.sunrise[i] || t > d.sunset[i] : false; };
  const nowH = () => { const n = new Date(); return ds(n) + 'T' + pad(n.getHours()) + ':00'; }, nowM = () => { const n = new Date(); return ds(n) + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes()); };
  // średnie zachmurzenie dnia (7–19) z prognozy godzinowej
  const cloud = day => { const h = W().hourly; if (!h || !h.cloud_cover) return null; const L = h.time.map((t, i) => t.slice(0, 10) === day && +t.slice(11, 13) >= 7 && +t.slice(11, 13) <= 19 ? h.cloud_cover[i] : null).filter(x => x != null); return L.length ? r0(L.reduce((a, b) => a + b, 0) / L.length) : null; };
  // kiedy zacznie / przestanie padać (prognoza co 15 minut)
  let near, nearT = 0;
  // radar pokazuje, co jest teraz; prognoza – co będzie. Napis nie może przeczyć mapce obok.
  const rain = () => { const f = model(); if (near === undefined || Date.now() - nearT > 30 * 6e4) return f; const wet = /^(Pada|Przest)/.test(f);
    if (near && near.km <= 3) return wet ? f : 'Pada w okolicy'; if (/^Opady/.test(f)) return f; return near ? `Deszcz ${near.km} km · ${near.dir}` : 'Bez opadów'; };
  const model = () => { const m = W() && W().minutely_15; if (!m || !m.time) return ''; const n = Date.now(), P = m.time.map((t, i) => [new Date(t).getTime(), +m.precipitation[i] || 0]).filter(x => x[0] > n - 9e5); if (!P.length) return '';
    const wet = P[0][1] >= .1, j = P.findIndex(x => wet ? x[1] < .1 : x[1] >= .1), min = j < 0 ? 0 : Math.max(5, r0((P[j][0] - n) / 3e5) * 5), t = min >= 120 ? '~' + r0(min / 60) + ' h' : '~' + min + ' min';
    return wet ? (j < 0 ? 'Pada, bez przerwy' : 'Przestanie za ' + t) : j < 0 ? 'Bez opadów' : 'Opady za ' + t; };

  // --- mały radar: jedna mapa przenoszona między odświeżeniami ekranu ---
  let el = null, map = null, lay = null, mark = null, at = 0, at0 = '';
  async function radar(force) {
    if (!map || !force && Date.now() - at < 9 * 6e4) return; at = Date.now();
    try { const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json(), f = j.radar.past[j.radar.past.length - 1];
      const l = radarLayer(j.host + f.path, { opacity: .85, maxZoom: 9 }).addTo(map); if (lay) map.removeLayer(lay); lay = l;
      const d = new Date(f.time * 1000); at0 = pad(d.getHours()) + ':' + pad(d.getMinutes()); document.querySelectorAll('.wxrt').forEach(e => { e.textContent = at0; });
      near = await radarNear(j.host + f.path, S.rCity.lat, S.rCity.lon); nearT = f.time * 1000; document.querySelectorAll('.wxrb span').forEach(e => { e.textContent = rain(); });
    } catch (e) { at = Date.now() - 8 * 6e4; } }
  function mini(slot, z) { if (!slot || !window.L) return; const c = S.rCity;
    if (!el) { el = document.createElement('div'); el.className = 'wxmap'; slot.insertBefore(el, slot.firstChild);
      map = L.map(el, { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false, fadeAnimation: false, zoomAnimation: false }).setView([c.lat, c.lon], z);
      mapBase(map, 0); mark = L.circleMarker([c.lat, c.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#4ea1ff', fillOpacity: 1 }).addTo(map); }
    else if (el.parentNode !== slot) slot.insertBefore(el, slot.firstChild);
    map.invalidateSize(false); map.setView([c.lat, c.lon], z, { animate: false }); mark.setLatLng([c.lat, c.lon]); radar(); }
  setInterval(() => radar(), 6e4);
  const sunT = () => { const d = W() && W().daily; return d && d.sunrise ? `<span>↑ ${d.sunrise[0].slice(11, 16)}</span><span>↓ ${d.sunset[0].slice(11, 16)}</span>` : ''; };
  const slot = cls => `<div class="wxr ${cls}"><div class="wxrs">${sunT()}</div><div class="wxrb"><span>${rain()}</span><small class="wxrt">${at0}</small></div></div>`;

  // --- kafel na ekranie głównym ---
  function tile() {
    const k = $q('#fr .wxk'), w = W(), c = w && w.current; if (!k) return; k.setAttribute('onclick', 'wxOpen()');
    const n = Date.now(), m = window.moonNow ? moonNow(n) : null, moon = m ? `<button class="mnk" onclick="event.stopPropagation();moonOpen()">${moonSvg(m.e, 58)}<b>${m.name}</b><small>${moonLine(m, n)}</small></button>` : '';
    const d = w && w.daily, i0 = d ? Math.max(0, d.time.indexOf(ds(new Date()))) : 0;
    k.innerHTML = `<div class="wxt"><div class="wxn">${c ? `<div class="wxc">${esc(S.rCity.n)}</div><div class="wxg"><b>${r0(c.temperature_2m)}°</b>${icon(c.weather_code, u(4), isN(nowM()))}</div><div class="wxd">${nm(c.weather_code)}</div><div class="wxf">odczuwalna ${r0(c.apparent_temperature)}° · ${r0(c.wind_speed_10m)} km/h</div>` : `<div class="wxc">${esc(S.rCity.n)}</div><div class="wxf">pogoda się wczytuje…</div>`}</div>${moon}${slot('')}</div>`
      + (d ? `<div class="wx7">${d.time.slice(i0 + 1, i0 + 8).map((t, i) => { const j = i0 + 1 + i, cl = cloud(t); return `<div><span>${DOW[new Date(t + 'T12:00').getDay()]}</span>${icon(d.weather_code[j], u(2.1))}<b>${r0(d.temperature_2m_max[j])}°</b><i>${r0(d.temperature_2m_min[j])}°</i>${cl == null ? '' : `<em>${CLI}${cl}%</em>`}</div>`; }).join('')}</div>` : '');
    if (!$q('#wxO')) mini(k.querySelector('.wxr'), 7);
  }
  const CLI = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M7 19a5 5 0 0 1-.4-10A7 7 0 0 1 20 10.500 4.500 4.500 0 0 1 18.500 19Z"/></svg>';
  // duży zegar ma się zmieścić w swoim kaflu, niezależnie od ustawionej wielkości
  function fitClk() { const k = $q('#fr .clkk'), c = k && k.querySelector('.clk'); if (!c) return; c.style.fontSize = ''; let f = parseFloat(getComputedStyle(c).fontSize);
    const bad = () => { let h = 0; [...k.children].forEach(e => { const s = getComputedStyle(e); if (s.position !== 'absolute') h += e.offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom); }); const p = getComputedStyle(k); return h > k.clientHeight - parseFloat(p.paddingTop) - parseFloat(p.paddingBottom) + 2 || c.parentNode.scrollWidth > k.clientWidth - 16; };
    for (let i = 0; i < 30 && f > 60 && bad(); i++) c.style.fontSize = (f *= .95) + 'px'; }
  { const f0 = window.frRender; window.frRender = function () { const x = f0.apply(this, arguments); try { tile(); fitClk(); } catch (e) { console.log('pogoda', e.message); } return x; }; }
  setTimeout(() => { try { tile(); fitClk(); } catch (e) { } }, 0);

  // --- pełny ekran ---
  let air = null, airAt = 0, idle = 0;
  const WD = ['płn.', 'płn.-wsch.', 'wsch.', 'pd.-wsch.', 'pd.', 'pd.-zach.', 'zach.', 'płn.-zach.'], AQ = x => x == null ? '' : x <= 20 ? 'dobre' : x <= 40 ? 'zadowalające' : x <= 60 ? 'umiarkowane' : x <= 80 ? 'złe' : 'bardzo złe', UV = x => x < 3 ? 'niski' : x < 6 ? 'umiarkowany' : x < 8 ? 'wysoki' : 'bardzo wysoki';
  async function loadAir() { if (Date.now() - airAt < 18e5) return; airAt = Date.now(); const c = S.rCity;
    try { const j = await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.lat}&longitude=${c.lon}&current=european_aqi,pm2_5,pm10&timezone=Europe%2FWarsaw`)).json(); if (j.current) { air = j.current; if ($q('#wxO')) draw(); } } catch (e) { airAt = 0; } }
  const par = (t, v, s, col) => `<div class="wxp"><span>${t}</span><b${col ? ` style="color:${col}"` : ''}>${v}</b><small>${s || '&nbsp;'}</small></div>`;
  function draw() {
    const o = $q('#wxO'), w = W(), c = w && w.current, d = w && w.daily, h = w && w.hourly; if (!o) return;
    const tabs = `<div class="wxh"><h2>${esc(S.rCity.n)}</h2><small>${w && w.at ? 'dane z ' + new Date(w.at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : ''}</small><span></span><button onclick="rainOpen()">Radar na cały ekran</button><button onclick="wxWeb('info')">InfoMeteo</button><button onclick="wxWeb('par')">Pogoda &amp; Radar</button><button class="wxx" onclick="wxClose()">⌂ Ramka</button></div>`;
    if (!c || !d || !h) { o.innerHTML = tabs + '<div class="wxe">Pogoda się jeszcze nie pobrała. Sprawdź internet, spróbuję ponownie sam.</div>'; if (window.frLoadWx) frLoadWx().then(() => { if ($q('#wxO') && (W() || {}).hourly) draw(); }); return; }
    const i = Math.max(0, h.time.indexOf(nowH())), i0 = Math.max(0, d.time.indexOf(ds(new Date()))), dp = i >= 3 ? h.pressure_msl[i] - h.pressure_msl[i - 3] : null, m = window.moonNow ? moonNow(Date.now()) : null, has = x => x != null && !isNaN(x);
    const P = [par('Wiatr', r0(c.wind_speed_10m) + ' km/h', has(c.wind_direction_10m) ? `<i class="wxa" style="transform:rotate(${c.wind_direction_10m + 180}deg)">↑</i> ${WD[r0(c.wind_direction_10m / 45) % 8]} · porywy ${r0(c.wind_gusts_10m)}` : ''),
      par('Ciśnienie', r0(c.pressure_msl) + ' hPa', dp == null ? '' : `${dp > .3 ? '↑ rośnie' : dp < -.3 ? '↓ spada' : '→ stałe'} ${dp > 0 ? '+' : ''}${num1(dp)} / 3 h`), par('Zachmurzenie', r0(c.cloud_cover) + '%', 'dziś średnio ' + cloud(d.time[i0]) + '%'), par('Wilgotność', r0(c.relative_humidity_2m) + '%', 'punkt rosy ' + r0(c.dew_point_2m) + '°'),
      par('Opady dziś', num1(d.precipitation_sum[i0]) + ' mm', 'szansa ' + r0(d.precipitation_probability_max[i0]) + '%', '#8cc4ff'), par('Widoczność', c.visibility >= 1e4 ? r0(c.visibility / 1000) + ' km' : num1(c.visibility / 1000) + ' km', c.visibility < 1000 ? 'mgła' : ''),
      par('Indeks UV', num1(d.uv_index_max[i0]), UV(d.uv_index_max[i0])), par('Powietrze', air ? AQ(air.european_aqi) : '–', air ? `PM2.5 ${r0(air.pm2_5)} · PM10 ${r0(air.pm10)}` : 'pobieram…', air && air.european_aqi <= 40 ? '#7ee0c0' : air ? '#ffc46b' : ''),
      par('Słońce', d.sunrise[i0].slice(11, 16) + ' – ' + d.sunset[i0].slice(11, 16), 'świeci dziś ' + num1((d.sunshine_duration[i0] || 0) / 3600) + ' h', '#ffd98a'), m ? par('Księżyc', m.name, moonLine(m, Date.now()), '#f0dfa8') : ''];
    const mx = Math.max(...d.temperature_2m_max.slice(i0, i0 + 8)), mn = Math.min(...d.temperature_2m_min.slice(i0, i0 + 8)), sp = Math.max(1, mx - mn);
    o.innerHTML = tabs + `<div class="wxA"><div class="wxB wxq">${icon(c.weather_code, u(8), isN(nowM()))}<div><b>${r0(c.temperature_2m)}°</b><p>${nm(c.weather_code)}</p><small>odczuwalna ${r0(c.apparent_temperature)}°</small></div></div><div class="wxG">${P.join('')}</div><div class="wxB wxm" onclick="rainOpen()">${slot('big')}</div></div>
      <div class="wxB wxC"><div class="wxl"><b>Najbliższe 48 godzin</b><span><i style="background:#ffc46b"></i>temperatura</span><span><i style="background:#4ea1ff"></i>opady (mm/h)</span><span><i style="background:rgba(201,214,238,.5)"></i>zachmurzenie</span></div><div id="wxS"></div></div>
      <div class="wxD">${d.time.slice(i0, i0 + 8).map((t, k) => { const j = i0 + k, a = d.temperature_2m_min[j], b = d.temperature_2m_max[j]; return `<div class="wxB${k ? '' : ' on'}"><span>${k ? DOW[new Date(t + 'T12:00').getDay()] + ' ' + (+t.slice(8, 10)) + '.' + t.slice(5, 7) : 'dziś'}</span>${icon(d.weather_code[j], u(3))}<b>${r0(b)}° <i>${r0(a)}°</i></b><div class="wxz"><i style="left:${(a - mn) / sp * 100}%;right:${(mx - b) / sp * 100}%"></i></div><small>${CLI} ${cloud(t)}%</small><small class="r">${num1(d.precipitation_sum[j])} mm · ${r0(d.precipitation_probability_max[j])}%</small><small>wiatr ${r0(d.wind_speed_10m_max[j])} / ${r0(d.wind_gusts_10m_max[j])}</small></div>`; }).join('')}</div>`;
    chart(h, i); mini(o.querySelector('.wxr.big'), 7);
  }
  function chart(h, i) { const box = $q('#wxS'), w = box.clientWidth, H = box.clientHeight, n = Math.min(48, h.time.length - i - 1), T = h.temperature_2m.slice(i, i + n + 1), f = Math.max(11, innerWidth * .0085), mx = Math.max(...T), mn = Math.min(...T), sp = Math.max(4, mx - mn), top = f * 3.8, bot = H - f * 1.9, x = k => 14 + k / n * (w - 28), y = t => top + (mx - t) / sp * (bot - top) * .72, pr = h.precipitation.slice(i, i + n + 1), pm = Math.max(1, ...pr);
    let g = '', bw = (w - 28) / n;
    for (let k = 0; k <= n; k++) { const t = h.time[i + k], hr = +t.slice(11, 13); g += `<rect x="${x(k) - bw / 2}" y="0" width="${bw + .5}" height="${f * .45}" fill="#c9d6ee" opacity="${(h.cloud_cover[i + k] / 100 * .75).toFixed(2)}"/>`;
      if (pr[k] > 0) { const ph = Math.max(2, pr[k] / pm * (bot - top) * .5); g += `<rect x="${x(k) - bw * .36}" y="${bot - ph}" width="${bw * .72}" height="${ph}" rx="2" fill="#4ea1ff" opacity=".8"/>`; }
      if (hr === 0) g += `<path d="M${x(k)} ${f}V${bot}" stroke="#fff" opacity=".22" stroke-dasharray="3 5"/>`;
      if (k % 3 === 0 && k && k < n) g += `<text x="${x(k)}" y="${H - f * .4}" text-anchor="middle" fill="#b6bfd3">${hr === 0 ? DOW[new Date(t).getDay()] : hr + ':00'}</text><text x="${x(k)}" y="${y(T[k]) - f * .75}" text-anchor="middle" fill="#fff" font-weight="600">${r0(T[k])}°</text>`; }
    const pts = T.map((t, k) => x(k).toFixed(1) + ' ' + y(t).toFixed(1));
    box.innerHTML = `<svg width="${w}" height="${H}" style="display:block;font-size:${f}px;font-family:inherit"><defs><linearGradient id="wxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc46b" stop-opacity=".28"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></linearGradient></defs><path d="M${pts.join('L')}L${x(n)} ${bot}L${x(0)} ${bot}Z" fill="url(#wxg)"/>${g}<path d="M${pts.join('L')}" fill="none" stroke="#ffc46b" stroke-width="3" stroke-linejoin="round"/><circle cx="${x(0)}" cy="${y(T[0])}" r="6" fill="#ffc46b" stroke="#141b30" stroke-width="3"/></svg>`; }
  const arm = () => { clearTimeout(idle); idle = setTimeout(() => window.wxClose(), 5 * 6e4); };
  window.wxOpen = () => { if ($q('#wxO')) return; const o = document.createElement('div'); o.id = 'wxO'; document.body.appendChild(o); o.addEventListener('touchstart', arm); o.addEventListener('mousedown', arm); arm(); draw(); loadAir(); };
  window.wxClose = () => { clearTimeout(idle); const o = $q('#wxO'); if (!o) return; if (el && o.contains(el)) el.remove(); o.remove(); tile(); };
  // prawdziwe strony serwisów – w okienku ramki (Android) albo w nowej karcie
  window.wxWeb = k => { const c = S.rCity, giz = /^gi[żz]ycko$/i.test(c.n), slug = c.n.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-');
    const url = k === 'info' ? 'https://infometeo.pl/' + slug + '?v=full' : giz ? 'https://www.pogodairadar.pl/pogoda/gizycko/4083029' : 'https://www.pogodairadar.pl/';
    if (window.A && A.webPage) A.webPage(url, k === 'info' ? 'InfoMeteo' : 'Pogoda & Radar'); else window.open(url, '_blank'); };
  document.head.insertAdjacentHTML('beforeend', `<style>:root{--u:1vw}@media(orientation:portrait){:root{--u:1.75vw}}
    #fr .wxk{padding:${u(.7)} ${u(.8)}!important;display:flex;flex-direction:column;justify-content:space-between;min-height:0}.wxi{flex:none;display:block}
    .wxt{display:flex;flex:1;min-height:0;align-items:stretch}.wxn{flex:1.15;min-width:0;display:flex;flex-direction:column;justify-content:center}.wxc{font-size:${u(.95)};color:#b6bfd3}.wxg{display:flex;align-items:center}.wxg b{font-family:Roboto,sans-serif;font-weight:300;font-size:${u(4.6)};line-height:1.050;letter-spacing:-.03em;margin-right:${u(.5)}}.wxn>*{flex:none}.wxd{font-size:${u(1.2)};font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wxf{font-size:${u(.92)};color:#b6bfd3;white-space:nowrap}
    #fr .wxk .mnk{flex:.75;display:flex;flex-direction:column;justify-content:center;align-items:center}#fr .wxk .mnk .mnS{width:${u(3.2)};height:${u(3.2)};margin-bottom:${u(.35)}}#fr .wxk .mnk b{font-size:${u(.9)};max-width:100%}#fr .wxk .mnk small{font-size:${u(.88)};max-width:100%}
    .wxr{position:relative;flex:1.25;border-radius:${u(.9)};overflow:hidden;background:#10151f;min-width:0}.wxmap{position:absolute!important;left:0;top:0;right:0;bottom:0;background:#10151f!important;z-index:0}.wxrs,.wxrb{position:absolute;left:${u(.35)};right:${u(.35)};z-index:2;display:flex;justify-content:space-between;align-items:center;background:rgba(12,16,26,.68);border-radius:${u(.6)};padding:${u(.2)} ${u(.6)};font-size:${u(.98)};white-space:nowrap}.wxrs{top:${u(.35)};color:#ffd98a}.wxrb{bottom:${u(.35)};color:#a9d2ff}.wxrs:empty{display:none}.wxrt{color:#b6bfd3;font-size:.85em}
    .wx7{flex:none;display:flex;margin-top:${u(.5)};padding-top:${u(.4)};border-top:1px solid rgba(255,255,255,.13)}.wx7>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;line-height:1.18;font-size:${u(1)}}.wx7 span{color:#b6bfd3}.wx7 b{font-size:${u(1.15)};font-weight:600}.wx7 i{font-style:normal;color:#9fb0d0}.wx7 em,#wxO em{font-style:normal;color:#b6bfd3;font-size:${u(.86)};display:flex;align-items:center}.wx7 em svg{margin-right:.2em;opacity:.7}
    #wxO{position:fixed;left:0;top:0;right:0;bottom:0;z-index:58;display:flex;flex-direction:column;padding:${u(.9)};box-sizing:border-box;color:#f4f6fb;background:radial-gradient(55% 60% at 12% 0%,#24406e,transparent),radial-gradient(45% 50% at 95% 100%,#2b2f63,transparent),#0b1020;font-size:${u(.95)}}
    .wxh{flex:none;display:flex;align-items:center}.wxh h2{margin:0 ${u(.8)} 0 ${u(.3)};font-size:${u(1.8)}}.wxh small{color:#b6bfd3}.wxh span{flex:1}.wxh button{border:1px solid rgba(255,255,255,.16);background:rgba(62,76,108,.5);color:#f4f6fb;font:inherit;font-size:${u(1)};border-radius:${u(1)};padding:${u(.65)} ${u(1.1)};margin-left:${u(.5)}}.wxh .wxx{background:#4ec39a;color:#06251a;font-weight:700;border-color:transparent}.wxe{margin:auto;font-size:${u(1.4)}}
    .wxB{background:rgba(62,76,108,.38);border:1px solid rgba(255,255,255,.12);border-radius:${u(1.1)};box-sizing:border-box}.wxA{display:flex;flex:1.25;min-height:0;margin-top:${u(.7)}}.wxq{width:22%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.wxq b{font-family:Roboto,sans-serif;font-weight:300;font-size:${u(5.4)};line-height:1}.wxq p{margin:${u(.2)} 0;font-size:${u(1.35)};font-weight:600}.wxq small{color:#b6bfd3}
    .wxG{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;grid-gap:${u(.6)};margin:0 ${u(.7)};min-width:0}.wxp{background:rgba(62,76,108,.38);border:1px solid rgba(255,255,255,.12);border-radius:${u(.9)};padding:${u(.4)} ${u(.8)};display:flex;flex-direction:column;justify-content:center;min-width:0}.wxp:nth-child(n+9){grid-column:span 2}.wxp span,.wxp small{color:#b6bfd3;font-size:${u(.85)};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wxp b{font-size:${u(1.45)};font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.wxa{display:inline-block;font-style:normal;color:#7ee0c0}
    .wxm{width:27%;padding:${u(.45)};display:flex}.wxC{flex:.95;min-height:0;display:flex;flex-direction:column;margin-top:${u(.7)};padding:${u(.6)} ${u(.8)}}.wxl{display:flex;align-items:center;margin-bottom:${u(.4)};color:#b6bfd3;font-size:${u(.85)}}.wxl b{color:#f4f6fb;font-size:${u(1)};margin-right:auto}.wxl span{margin-left:${u(1.2)};display:flex;align-items:center}.wxl i{width:${u(.9)};height:${u(.4)};border-radius:9px;margin-right:${u(.4)}}#wxS{flex:1;min-height:0;overflow:hidden}
    .wxD{flex:none;display:grid;grid-template-columns:repeat(8,1fr);grid-gap:${u(.6)};margin-top:${u(.7)}}.wxD>div{display:flex;flex-direction:column;align-items:center;padding:${u(.5)} ${u(.5)};min-width:0}.wxD .on{border-color:#7ee0c0}.wxD span{color:#d5dcec;font-weight:600}.wxD b{font-size:${u(1.3)};font-weight:600}.wxD b i{font-style:normal;color:#9fb0d0;font-weight:400}.wxD small{color:#b6bfd3;font-size:${u(.82)};white-space:nowrap;line-height:1.450}.wxD small svg{vertical-align:-.1em;opacity:.7}.wxD .r{color:#8cc4ff}.wxz{position:relative;width:80%;height:${u(.3)};border-radius:9px;background:rgba(255,255,255,.12);margin:${u(.3)} 0}.wxz i{position:absolute;top:0;bottom:0;border-radius:9px;background:linear-gradient(90deg,#6fb4ff,#ffc46b)}
    @media(orientation:landscape){#fr .wxk{margin-right:-5.500vw!important}#fr .clkk{margin-left:5.500vw!important}#fr .wxr{flex:1.6}}
    @media(max-height:800px){.wxc{display:none}}
    @media(orientation:portrait){.wxA{flex-wrap:wrap;flex:2.2}.wxq{width:48%;order:1}.wxm{width:50%;margin-left:2%;order:2}.wxG{order:3;flex:none;width:100%;margin:${u(.6)} 0 0}#fr .dash{grid-template-rows:auto auto auto 1fr auto!important}#fr .wxk,#fr .clkk{grid-column:1/4!important}#fr .wxr{min-height:220px}}
    </style>`);
  if (typeof TUTS !== 'undefined' && TUTS.f_home && TUTS.f_home[0]) TUTS.f_home[0] = ['.wxk', 'Pogoda: temperatura, radar opadów, księżyc i 7 dni z zachmurzeniem. Stuknij, żeby zobaczyć wszystkie parametry na cały ekran.'];
})();
