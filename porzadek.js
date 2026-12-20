// AS Rodzina – porządek: grupy w „Więcej”, cofanie usunięć, margines pod paskiem
if (!window.FRAME) {
  // 1) Więcej w 4 grupach
  const MG = [
    ['rodz', '👨‍👩‍👧 Rodzina i codzienność', /Obowiązki|Urodziny|Sklepy|Moje produkty|^Ja$/],
    ['conn', '🔗 Połączenia i synchronizacja', /Arkusz rodziny|Synchronizacja|Kalendarz Google|Przewodnik|Połącz ramkę|Skrypt|GS|wersja skryptu/i],
    ['look', '🎨 Wygląd i pomoc', /Wygląd|Samouczek|Co nowego/],
    ['upd', '🛠 Aktualizacje i kopia', /Aktualizacje|Kopia zapasowa/]];
  const vmG = vMore;
  vMore = function () {
    const t = document.createElement('div'); t.innerHTML = vmG.apply(this, arguments);
    $$('button', t).forEach(b => { if (/Utwórz arkusz na moim koncie/.test(b.textContent)) b.remove(); });
    $$('.card p', t).forEach(q => { if (/Kreator założy/.test(q.textContent)) q.textContent = 'Nie masz jeszcze arkusza. Otwórz „Przewodnik” powyżej – przeprowadzi Cię krok po kroku – albo wklej konfigurację od drugiego rodzica.'; });
    const out = { rodz: [], conn: [], look: [], upd: [], other: [] };
    [...t.children].forEach(c => {
      const h = ((c.querySelector('h2') || {}).textContent || '').trim(), all = c.textContent;
      if (!S.url && /Sprawdź/.test(all) && !h) return;                     // status GS tylko gdy połączone
      const g = MG.find(m => m[2].test(h)) || MG.find(m => m[2].test(all.slice(0, 80)));
      out[g ? g[0] : 'other'].push(c.outerHTML);
    });
    const open = k => k === 'rodz' || (k === 'conn' && !S.url) ? ' open' : '';
    return MG.map(m => out[m[0]].length ? `<details class="mgrp"${open(m[0])}><summary>${m[1]}<span class="mut">▾</span></summary>${out[m[0]].join('')}</details>` : '').join('') + out.other.join('');
  };
  document.head.insertAdjacentHTML('beforeend', `<style>.mgrp{margin:0 0 12px}.mgrp>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-radius:16px;background:var(--card);font-weight:700;font-size:16px;margin-bottom:8px}.mgrp>summary::-webkit-details-marker{display:none}.mgrp[open]>summary span{transform:rotate(180deg)}
  .hero.alert{background:var(--card);color:var(--tx);box-shadow:none;border:1px solid rgba(217,72,95,.35);border-left:5px solid #e5484d;padding:10px 14px 12px;border-radius:18px}
  .hero.alert small{display:none}.hero.alert h3{color:#e5484d;font-size:16px;margin:0 0 2px;letter-spacing:0}
  .hero.alert .sick{background:transparent;padding:6px 0;margin-top:4px;gap:10px;border-radius:0;border-top:1px solid var(--chip)}.hero.alert .sick:first-of-type{border-top:0}
  .hero.alert .sick img,.hero.alert .sick .av{width:32px!important;height:32px!important}.hero.alert .sick b{font-size:15px}.hero.alert .sick div div{font-size:12.5px!important;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hero.alert .sick>div:not(.t):not(.av){min-width:0;flex:1}.hero.alert .sick .av{flex:none;font-size:14px!important}
  .hero.alert .sick .t{font-size:20px!important;font-weight:800;color:#e5484d;flex:none}
  #main{padding-bottom:calc(170px + env(safe-area-inset-bottom))!important}
  #undoBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom));z-index:99;background:#1f2937;color:#fff;border-radius:14px;padding:10px 12px 10px 16px;display:none;align-items:center;gap:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:92vw;font-size:14px}#undoBar button{background:#facc15;color:#111;border:0;border-radius:10px;padding:8px 12px;font-weight:700}</style>`);

  // 2) ↶ Cofnij po każdym usunięciu
  const NAMES = { children: 'osobę', stock: 'pozycję apteczki', doses: 'podanie leku', symptoms: 'wpis zdrowia', shop: 'zakup', acts: 'zajęcia', terms: 'termin', trips: 'wyjazd', notes: 'notatkę' };
  let undoQ = [], undoT = 0;
  const del0 = del;
  del = function (c, id) {
    const o = byId(c, id); del0(c, id); if (!o) return;
    undoQ.push([c, id]); clearTimeout(undoT);
    let b = document.getElementById('undoBar');
    if (!b) { document.body.insertAdjacentHTML('beforeend', '<div id="undoBar"><span></span><button>↶ Cofnij</button></div>'); b = document.getElementById('undoBar');
      b.querySelector('button').onclick = () => { undoQ.forEach(([c2, id2]) => { const x = byId(c2, id2); if (x) { x.del = 0; put(c2, x); } }); undoQ = []; b.style.display = 'none'; render(); toast('Przywrócono'); }; }
    b.querySelector('span').textContent = undoQ.length > 1 ? `Usunięto ${undoQ.length} pozycje` : 'Usunięto ' + (NAMES[c] || 'wpis') + ((o.name || o.med || o.title) ? ': ' + String(o.name || o.med || o.title).slice(0, 24) : '');
    b.style.display = 'flex';
    undoT = setTimeout(() => { b.style.display = 'none'; undoQ = []; }, 7000);
  };
}
