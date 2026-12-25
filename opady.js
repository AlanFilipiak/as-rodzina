// ---------- Ramka: pełnoekranowa mapa opadów (radar RainViewer, mapa CARTO/OpenStreetMap) ----------
(() => {
  if (!window.FRAME || !window.L) return;
  let box = null, map = null, layers = [], frames = [], cur = 0, play = null, reload = null, idle = null;
  const hhmm = t => new Date(t * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  const show = i => { if (!frames.length) return; cur = (i + frames.length) % frames.length; layers.forEach((l, j) => l.setOpacity(j === cur ? 0.75 : 0));
    box.querySelector('#rnT').textContent = 'radar ' + hhmm(frames[cur].time) + (cur === frames.length - 1 ? ' (najnowszy)' : ''); box.querySelector('#rnR').value = cur; };
  const stop = () => { clearInterval(play); play = null; if (box) box.querySelector('#rnP').textContent = '▶ Odtwórz'; };
  async function load() {
    try {
      const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json();
      if (!map) return;
      layers.forEach(l => map.removeLayer(l));
      frames = j.radar.past;
      // darmowe kafle radaru są do powiększenia 7 – dalej mapa tylko je rozciąga
      layers = frames.map(f => L.tileLayer(j.host + f.path + '/256/{z}/{x}/{y}/2/1_1.png', { opacity: 0, maxNativeZoom: 7, maxZoom: 12, zIndex: 5 }).addTo(map));
      box.querySelector('#rnR').max = frames.length - 1; show(frames.length - 1);
    } catch (e) { if (box) box.querySelector('#rnT').textContent = 'Brak internetu – nie pobrałem radaru'; }
  }
  window.rainClose = () => { stop(); clearInterval(reload); clearTimeout(idle); if (map) map.remove(); if (box) box.remove(); map = box = null; layers = []; frames = []; };
  const touch = () => { clearTimeout(idle); idle = setTimeout(window.rainClose, 5 * 60000); };   // po 5 min bez dotyku wraca ekran główny
  window.rainOpen = () => {
    if (box) return;
    box = document.createElement('div'); box.id = 'rain';
    box.innerHTML = `<div id="rnM"></div><button class="rnx" onclick="rainClose()">⌂ Ramka</button><div class="rnb"><button id="rnP">▶ Odtwórz</button><input id="rnR" type="range" min="0" max="0" value="0"><span id="rnT">pobieram radar…</span></div>`;
    document.body.appendChild(box);
    const c = S.rCity;
    map = L.map('rnM', { zoomControl: true, minZoom: 4, maxZoom: 12 }).setView([c.lat, c.lon], 8);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap, © CARTO · radar: RainViewer', maxZoom: 12 }).addTo(map);
    L.circleMarker([c.lat, c.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#4ea1ff', fillOpacity: 1 }).addTo(map);
    box.querySelector('#rnP').onclick = () => { if (play) return stop(); box.querySelector('#rnP').textContent = '⏸ Pauza'; play = setInterval(() => show(cur + 1), 600); };
    box.querySelector('#rnR').oninput = e => { stop(); show(+e.target.value); };
    box.addEventListener('touchstart', touch); box.addEventListener('mousedown', touch); touch();
    load(); reload = setInterval(load, 5 * 60000);
  };
  document.head.insertAdjacentHTML('beforeend', `<style>#rain{position:fixed;top:0;left:0;right:0;bottom:0;z-index:60;background:#14161b}#rnM{position:absolute;top:0;left:0;right:0;bottom:0;background:#14161b}
#rain button{border:0;border-radius:18px;background:#2a2b31;color:#f2f2f4;font:inherit;font-size:20px;padding:14px 22px}#rain .rnx{position:absolute;top:14px;right:14px;z-index:1000;background:#4ec39a;color:#06251a;font-weight:700}
#rain .rnb{position:absolute;left:50%;transform:translateX(-50%);bottom:28px;z-index:1000;display:flex;align-items:center;background:rgba(27,28,32,.92);border-radius:24px;padding:10px 18px;width:min(720px,90%)}#rain .rnb input{flex:1;margin:0 16px}#rain .rnb span{color:#f2f2f4;white-space:nowrap;font-size:18px}</style>`);
})();
