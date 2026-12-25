// ---------- Opcje: zwijane „belki”, najczęściej używane na górze, podłączenia i pliki na dole ----------
(() => {
  const PHONE = [/^Aktualizacje/, /Co nowego/, /Samouczek/, /^Ja$/, /Sklepy/, /Moje produkty/, /Obowiązki/, /Urodziny/, /Wygląd/, /Ułatwienia/, /Dodatkowe działy/, /Rok szkolny/, /Wykreślanka/];
  const PHONE_DOWN = [/Przewodnik/, /Arkusz rodziny/, /Synchronizacja/, /Kalendarz/, /Kopia zapasowa/, /Automatyczna kopia/, /Skrypt arkusza/, /Raport/];
  const FR = [/^Aktualizacje/, /Co nowego/, /Samouczek/, /Motyw/, /Tryb nocny/, /Wygaszacz/, /Dzień dobry/, /gwiazd/i, /Pogoda/, /SOS/, /głosem/];
  const FR_DOWN = [/Połączenie z telefonami/, /Kalendarze/, /Ułożenie/, /Co potrafi/, /Połączenie z komputerem/];
  const RAM = [/^Ramka/, /Odliczanie do godziny/, /Karteczka/, /Niespodziank/, /^Osoby/, /Ile dni do/, /Wygaszacz/, /Wygląd/, /Blokada/, /śmieci/];
  const RAM_DOWN = [/Nowa ramka/, /Kalendarze/, /Wi-Fi/, /Smart Life/, /SOS/, /Aktualizac/];
  let OPEN = []; try { OPEN = JSON.parse(localStorage.getItem('rd_belki') || '[]'); } catch (e) { }
  const titleOf = c => { if (/Skrypt arkusza:/.test(c.textContent) && !c.querySelector('h2')) return 'Skrypt arkusza'; const h = c.querySelector('h2,h3,b,button'); return ((h || c).textContent || '').replace(/^[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/, '').trim().replace(/\s+/g, ' ').slice(0, 48); };
  function build(root, items, up, down) {
    if (!items.length) return;
    const rank = (t, L) => { const i = L.findIndex(r => r.test(t)); return i; };
    const list = items.map((el, n) => { const t = titleOf(el), d = rank(t, down), u = rank(t, up); return { el, t, g: d >= 0 ? 1 : 0, o: d >= 0 ? d : u >= 0 ? u : 50 + n }; })
      .sort((a, b) => a.g - b.g || a.o - b.o);
    const box = document.createElement('div'); box.className = 'belki';
    let sep = false;
    list.forEach(x => {
      if (x.g && !sep) { sep = true; box.insertAdjacentHTML('beforeend', '<div class="belsep">🔗 Połączenia, pliki i system</div>'); }
      let h = x.el.querySelector(':scope > h2, :scope > h3, :scope > div > h2');
      if (!h && x.t === 'Skrypt arkusza') { h = document.createElement('h2'); h.textContent = '🔧 Skrypt arkusza'; x.el.insertBefore(h, x.el.firstChild); }
      const cb = !h && x.el.querySelector('#tutChk'), bs = x.el.querySelectorAll('button');
      if (cb) { x.el.className = 'belr'; x.el.innerHTML = `<label id="tutChk"><span class="bt">🎓 Samouczek<small>objaśnienia na każdym ekranie</small></span><input type="checkbox" ${S.tutOn ? 'checked' : ''} onchange="tutSet(this.checked)"></label>`; box.appendChild(x.el); return; }
      if (!h && bs.length === 1 && !x.el.querySelector('input,select')) { x.el.className = 'belr'; bs[0].className = 'bt'; bs[0].insertAdjacentHTML('beforeend', '<i>›</i>'); box.appendChild(x.el); return; }   // jeden przycisk = cała belka jest przyciskiem
      if (!h) { x.el.classList.add('belone'); box.appendChild(x.el); return; }
      const d = document.createElement('details'); d.className = 'belka'; const key = x.t.replace(/\s*●.*/, ' (stan)'); d.open = OPEN.includes(key);
      const s = document.createElement('summary'); s.innerHTML = '<span class="bt">' + h.innerHTML + '</span>'; s.querySelectorAll('button,input').forEach(e => e.remove());
      if (/^Aktualizacje/.test(x.t) && typeof checkUpd === 'function' && ((typeof N !== 'undefined' && N) || (typeof DESK !== 'undefined' && DESK))) { const u = document.createElement('button'); u.className = 'b belu'; u.textContent = 'Sprawdź'; u.onclick = e => { e.preventDefault(); e.stopPropagation(); toast('Sprawdzam…'); checkUpd(true); }; s.appendChild(u); }
      d.appendChild(s); h.classList.add('belh'); d.appendChild(x.el); box.appendChild(d);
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
  document.head.insertAdjacentHTML('beforeend', `<style>.belka .bt,.belr .bt{flex:1;min-width:0;display:block;text-align:left}.belu{margin:-6px 0!important;flex:none}.belr{margin:0 0 8px;border-radius:22px;background:var(--card);border:1px solid var(--ln);font-weight:700;font-size:16px}.belr button.bt,.belr label{display:flex;align-items:center;width:100%;margin:0;padding:14px 16px;border:0;background:none;color:var(--tx);font:inherit;cursor:pointer}.belr button.bt i{margin-left:auto;font-style:normal;opacity:.6}.belr small{display:block;font-weight:400;font-size:12.500px;color:var(--mut)}.belr input{width:26px;height:26px;margin:0 0 0 10px;flex:none}#fr .belr{font-size:22px}#fr .belr button.bt,#fr .belr label{padding:18px 22px}#fr .belr small{font-size:16px}.tlf{margin:0 0 6px 34px;padding-left:8px;border-left:2px solid var(--ln)}#tlL .it{padding:7px 0;display:flex;align-items:center;border:0}#tlL .it .grow{flex:1;min-width:0}.tlg{border-bottom:1px solid var(--ln)}.belr .lic{margin-right:7px}#tlL .b{padding:8px 13px;margin-left:6px}.belki{grid-column:1/-1;width:100%}.belka{margin:0 0 8px}.belka>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-radius:16px;background:var(--card);border:1px solid rgba(128,140,170,.28);font-weight:700;font-size:16px}.belka>summary::-webkit-details-marker{display:none}.belka>summary:after{content:'▾';opacity:.6;margin-left:10px}.belka[open]>summary:after{content:'▴'}.belka>.card,.belka>.opt{margin:6px 0 4px!important}.belh{display:none!important}.belsep{margin:18px 2px 8px;font-weight:700;opacity:.65;font-size:14px}.belone{margin:0 0 8px!important}html.frame .belka>summary,#fr .belka>summary{font-size:22px;padding:18px 22px;background:rgba(128,140,170,.14)}#fr .belsep{font-size:19px}</style>`);
})();
