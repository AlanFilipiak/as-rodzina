// ---------- Opcje: zwijane „belki”, najczęściej używane na górze, podłączenia i pliki na dole ----------
(() => {
  const PHONE = [/^Ja$/, /Sklepy/, /Moje produkty/, /Obowiązki/, /Urodziny/, /Wygląd/, /Ułatwienia/, /Rok szkolny/, /Wykreślanka/, /Samouczek/, /Co nowego/];
  const PHONE_DOWN = [/Przewodnik/, /Arkusz rodziny/, /Synchronizacja/, /Kalendarz/, /Aktualizacje/, /Kopia/, /Raport/];
  const FR = [/Motyw/, /Tryb nocny/, /Wygaszacz/, /Dzień dobry/, /gwiazd/i, /Pogoda/, /SOS/, /głosem/, /Co nowego/, /Samouczek/];
  const FR_DOWN = [/Połączenie z telefonami/, /Kalendarze/, /Aktualizacje/, /Ułożenie/, /Co potrafi/, /Połączenie z komputerem/];
  const RAM = [/^Ramka/, /Odliczanie do godziny/, /Karteczka/, /Niespodziank/, /^Osoby/, /Ile dni do/, /Wygaszacz/, /Wygląd/, /Blokada/, /śmieci/];
  const RAM_DOWN = [/Nowa ramka/, /Kalendarze/, /Wi-Fi/, /Smart Life/, /SOS/, /Aktualizac/];
  let OPEN = []; try { OPEN = JSON.parse(localStorage.getItem('rd_belki') || '[]'); } catch (e) { }
  const titleOf = c => { const h = c.querySelector('h2,h3,b,button'); return ((h || c).textContent || '').replace(/^[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/, '').trim().replace(/\s+/g, ' ').slice(0, 48); };
  function build(root, items, up, down) {
    if (!items.length) return;
    const rank = (t, L) => { const i = L.findIndex(r => r.test(t)); return i; };
    const list = items.map((el, n) => { const t = titleOf(el), d = rank(t, down), u = rank(t, up); return { el, t, g: d >= 0 ? 1 : 0, o: d >= 0 ? d : u >= 0 ? u : 50 + n }; })
      .sort((a, b) => a.g - b.g || a.o - b.o);
    const box = document.createElement('div'); box.className = 'belki';
    let sep = false;
    list.forEach(x => {
      if (x.g && !sep) { sep = true; box.insertAdjacentHTML('beforeend', '<div class="belsep">🔗 Połączenia, pliki i system</div>'); }
      const h = x.el.querySelector(':scope > h2, :scope > h3, :scope > div > h2');
      if (!h) { x.el.classList.add('belone'); box.appendChild(x.el); return; }   // pojedynczy przycisk / ptaszek – bez zwijania
      const d = document.createElement('details'); d.className = 'belka'; const key = x.t.replace(/\s*●.*/, ' (stan)'); d.open = OPEN.includes(key);
      const s = document.createElement('summary'); s.textContent = x.t; d.appendChild(s); h.classList.add('belh'); d.appendChild(x.el); box.appendChild(d);
      d.addEventListener('toggle', () => { OPEN = OPEN.filter(t => t !== key).concat(d.open ? [key] : []); try { localStorage.setItem('rd_belki', JSON.stringify(OPEN)); } catch (e) { } });
    });
    root.insertBefore(box, root.firstChild);
    root.querySelectorAll(':scope > details.mgrp').forEach(m => m.remove());
    const foot = [...root.children].find(c => c.classList.contains('mut') && /AS Rodzina/.test(c.textContent)); if (foot) root.appendChild(foot);
  }
  function scan() {
    const m = document.querySelector('#main');
    if (m && !window.FRAME && tab === 'more' && !pages.length && !m.querySelector(':scope > .belki')) {
      const items = [...m.querySelectorAll('.card')].filter(c => !c.parentElement.closest('.card'));
      build(m, items, PHONE, PHONE_DOWN);
    }
    const pg = pages[pages.length - 1];
    if (m && pg && pg.t === 'ramka' && !m.querySelector(':scope > .belki')) build(m, [...m.querySelectorAll('.card')].filter(c => !c.parentElement.closest('.card')), RAM, RAM_DOWN);
    const f = document.querySelector('#fr .vw');
    if (f && !f.querySelector(':scope > .belki')) {
      const items = [...f.querySelectorAll(':scope > .opt')];
      if (items.length > 5) build(f, items, FR, FR_DOWN);
    }
  }
  const obs = new MutationObserver(() => { scan(); obs.takeRecords(); });
  obs.observe(document.body, { childList: true, subtree: true });
  scan();
  document.head.insertAdjacentHTML('beforeend', `<style>.belki{grid-column:1/-1;width:100%}.belka{margin:0 0 8px}.belka>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-radius:16px;background:var(--card);border:1px solid rgba(128,140,170,.28);font-weight:700;font-size:16px}.belka>summary::-webkit-details-marker{display:none}.belka>summary:after{content:'▾';opacity:.6;margin-left:10px}.belka[open]>summary:after{content:'▴'}.belka>.card,.belka>.opt{margin:6px 0 4px!important}.belh{display:none!important}.belsep{margin:18px 2px 8px;font-weight:700;opacity:.65;font-size:14px}.belone{margin:0 0 8px!important}html.frame .belka>summary,#fr .belka>summary{font-size:22px;padding:18px 22px;background:rgba(128,140,170,.14)}#fr .belsep{font-size:19px}</style>`);
})();
