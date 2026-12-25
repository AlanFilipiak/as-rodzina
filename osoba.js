// ---------- profil osoby: lista do zrobienia, obowiązki z powtarzaniem, marzenia ----------
(() => {
  const short = ds => { const d = toDate(ds); return RDOW[rDow(ds) - 1] + ' ' + d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
  const nextDay = c => { const d = toDate(today()); for (let i = 0; i < 400; i++, d.setDate(d.getDate() + 1)) { const ds = dstr(d); if (choresFor(ds).some(x => x.id === c.id) && !(i === 0 && doneOf(c.id, ds).length)) return ds; } return ''; };
  PAGES.todo = { title: p => 'Do zrobienia – ' + kidName(p.id), r: () => '' };   // treść: zadania.js

  PAGES.pchores = { title: p => 'Obowiązki – ' + kidName(p.id), r: p => {
    const id = p.id, k = byId('children', id), td = today();
    const L = live('chores').filter(c => c.who === id || c.who === 'all' || (c.who === 'adults' && k && isAdult(k)));
    return `<button class="b pri" style="width:100%;margin-bottom:12px" onclick="choreDlg(null,'${id}')">＋ Nowy obowiązek</button>${L.map(c => {
      const due = choresFor(td).some(x => x.id === c.id), ok = doneOf(c.id, td).length > 0, nx = due && !ok ? td : nextDay(c);
      return `<div class="card osl"><div class="row"><div class="grow" onclick="choreDlg('${c.id}')"><b>${c.ico || '⭐'} ${esc(c.name)}</b><div class="mut">${esc(repTxt(c))}${c.who !== id ? ' · ' + esc(whoName(c.who)) : ''}${ok ? ' · dziś zrobione ✅' : nx ? ' · ' + (nx === td ? '<b style="color:var(--pri)">na dziś</b>' : 'następnie ' + short(nx)) : ''}</div></div>
        ${due ? `<button class="b${ok ? '' : ' pri'}" onclick="tickChore('${c.id}','${td}')">${ok ? 'Cofnij' : '✓ Zrobione'}</button>` : ''}</div></div>`;
    }).join('') || '<div class="card"><p class="mut">Brak obowiązków. Dodaj np. „Posprzątaj pokój” co sobotę.</p></div>'}`;
  } };

  PAGES.pwish = { title: p => 'Marzenia – ' + kidName(p.id), r: p => {
    const W = live('wishes').filter(w => w.who === p.id).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
    return `<button class="b pri" style="width:100%;margin-bottom:12px" onclick="wishDlg('${p.id}')">＋ Nowe marzenie</button>${W.map(w => `<div class="card osl"><div class="row"><div class="grow" onclick="wishDlg('${p.id}','${w.id}')"><b>${w.done ? '✅' : '🌟'} ${esc(w.name)}</b>${w.note ? `<div class="mut">${esc(w.note)}</div>` : ''}</div>
      <button class="b" onclick="wishTog('${w.id}')">${w.done ? 'Cofnij' : 'Spełnione'}</button></div></div>`).join('') || '<div class="card"><p class="mut">Jeszcze nie ma marzeń.</p></div>'}`;
  } };
  document.head.insertAdjacentHTML('beforeend', `<style>.osl .grow{flex:1;min-width:0}.osl{margin-top:8px}.osl .row{gap:8px;align-items:center}</style>`);
})();
