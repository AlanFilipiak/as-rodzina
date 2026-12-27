// ---------- Jadłospis jak plan lekcji: telefon – dni w wierszach, ramka – dni w kolumnach ----------
(() => {
  const SKR = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
  window.menuCell = (date, meal) => menuAdd(date, null, meal);
  function cell(M, d, meal) {
    const L = M.filter(m => m.date === d && m.meal === meal), td = d === today() ? ' now' : d < today() ? ' old' : '';
    return L.length ? `<div class="jc full${td}">${L.map(m => `<button${m.out ? ' class="out"' : ''} onclick="menuEdit('${m.id}')">${esc(m.dish)}</button>`).join('')}<button class="more" onclick="menuCell('${d}','${meal}')" aria-label="Dodaj">＋</button></div>`
      : `<div class="jc${td}"><button class="empty" onclick="menuCell('${d}','${meal}')">＋</button></div>`;
  }
  window.menuGrid = (W, wide) => {
    const M = live('menu'), head = (d, i) => `<div class="jh${d === today() ? ' now' : ''}"><b>${SKR[i]}</b><small>${+d.slice(8)}.${d.slice(5, 7)}</small></div>`;
    return wide
      ? `<div class="jg wide"><div></div>${W.map(head).join('')}${MEALS.map(meal => `<div class="jm">${meal}</div>` + W.map(d => cell(M, d, meal)).join('')).join('')}</div>`
      : `<div class="jg"><div></div>${MEALS.map(m => `<div class="jm">${m}</div>`).join('')}${W.map((d, i) => head(d, i) + MEALS.map(meal => cell(M, d, meal)).join('')).join('')}</div>`;
  };
  PAGES.menu.r = function () {
    const W = weekDays(menuWk);
    return `<div class="card"><div class="row"><button class="b sm" onclick="menuWk--;render()">‹</button><div class="grow" style="text-align:center"><b>${fmtD(W[0])} – ${fmtD(W[6])}</b>${menuWk === 0 ? '<div class="mut">ten tydzień</div>' : ''}</div><button class="b sm" onclick="menuWk++;render()">›</button></div></div>
      <div class="card jcard">${menuGrid(W, false)}</div>
      <div class="btns"><button class="b pri" onclick="menuShop()">🛒 Zakupy na ten tydzień</button><button class="b" onclick="dishList()">🍲 Dania i składniki</button></div><button class="b" id="mnCp" style="width:100%;margin-top:8px" onclick="menuCopy()">Skopiuj poprzedni tydzień w puste miejsca</button>`;
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
.card.jcard{padding:8px}.jg{display:grid;grid-template-columns:40px repeat(3,minmax(0,1fr));grid-gap:4px}.jg.wide{grid-template-columns:104px repeat(7,minmax(0,1fr))}
.jm{font-size:11px;font-weight:700;color:var(--mut);align-self:center;text-align:center}.wide .jm{font-size:17px;text-align:left}
.jh{display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:10px;font-size:13px}.jh small{font-size:10px;color:var(--mut)}.jh.now{background:var(--pri);color:#06231a}.jh.now small{color:#06231a}
.wide .jh{font-size:20px;padding:6px 0}.wide .jh small{font-size:14px}
.jc{display:flex;flex-direction:column;min-width:0;min-height:46px;border:1px solid var(--ln);border-radius:10px;overflow:hidden}.jc.full{background:rgba(240,164,58,.14);border-color:rgba(240,164,58,.4)}.jc.now{box-shadow:inset 0 0 0 2px var(--pri)}.jc.old{opacity:.5}
.jc button{border:0;background:none;color:var(--tx);font:inherit;font-size:11.5px;line-height:1.2;font-weight:700;padding:4px 3px;overflow-wrap:break-word;hyphens:auto}
.jc button.empty{flex:1;color:var(--mut);opacity:.45;font-size:16px;font-weight:400}.jc button:first-child:not(.empty){flex:1}.jc button.more{font-size:11px;opacity:.4;padding:0 0 2px}
.jc button.out{color:#7db8ff}:root[data-theme=light] .jc button.out{color:#1d5fae}
.mnh{display:flex;align-items:center}.mnh h2{flex:1;margin:0 10px 0 0}.mnt{display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0 8px;border:1px solid var(--ln);border-radius:16px;overflow:hidden}.mnt button{border:0;background:none;color:var(--tx);font:inherit;font-weight:700;padding:12px 4px}.mnt .on{background:var(--pri);color:#06231a}
.mnw7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-gap:4px;margin-bottom:10px}.mnw7 button{min-width:0;border:1px solid var(--ln);border-radius:12px;background:none;color:var(--tx);font:inherit;padding:7px 2px;text-align:center;min-height:58px;overflow:hidden}.mnw7 b,.mnw7 small{display:block}.mnw7 small{font-size:10px;line-height:1.15;color:var(--mut);max-height:24px;overflow:hidden;overflow-wrap:anywhere}.mnw7 .has{background:rgba(240,164,58,.16);border-color:rgba(240,164,58,.45)}.mnw7 .has small{color:var(--tx)}.mnw7 .on{box-shadow:inset 0 0 0 2px var(--pri)}
.mnc{border:1px solid rgba(240,164,58,.45);background:rgba(240,164,58,.1);border-radius:14px;padding:8px 12px;margin-bottom:10px}.mnc>div:not(.btns){display:flex;align-items:center;padding:4px 0}.mnc b{flex:1;min-width:0}.mnc .b{margin-left:8px}.mni{display:flex;align-items:center;margin-bottom:6px}.mni input{flex:1;min-width:0;margin:0}.mni .b{flex:none;margin-left:8px}.mnl{font-weight:700;font-size:14px;margin:14px 0 6px}#mnS .chips{margin:0}#mnS .chip{padding:11px 15px;font-size:15px}#mnS .chip.mno:not(.on){background:rgba(125,184,255,.16)}#mnS .chip.mnw{background:var(--pri);color:#06231a;font-weight:700}.mnd{margin-top:14px}.mnd summary{padding:10px 0;font-weight:700}
#fr~#ov .mnw7 small,html.ramka .mnw7 small{font-size:14px;max-height:34px}
.wide .jc{min-height:84px}.wide .jc button{font-size:17px}.wide .jc button.empty{font-size:26px}
</style>`);
})();
