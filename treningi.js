// ---------- Treningi: ręczny dziennik (gotowy na późniejsze pobieranie z zegarka) ----------
// workouts: {who, kind, dt, min, km, kcal, note, src: 'ręcznie' | nazwa źródła, ext: identyfikator z zewnątrz (żeby nie dublować)}
(() => {
  const KIND = ['Bieganie', 'Spacer', 'Rower', 'Siłownia', 'Pływanie', 'Piłka nożna', 'Rozciąganie', 'Taniec', 'Narty / łyżwy', 'Inne'];
  const of = id => live('workouts').filter(w => w.who === id).sort((a, b) => String(b.dt).localeCompare(String(a.dt)));
  const mins = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
  const sum = (L, k) => L.reduce((a, w) => a + (+w[k] || 0), 0);
  const week = (id, off) => { const W = weekDays(off); return of(id).filter(w => W.includes(String(w.dt).slice(0, 10))); };
  window.trWeek = id => { const L = week(id, 0), last = of(id)[0]; return { n: L.length, min: sum(L, 'min'), txt: mins(sum(L, 'min')), last }; };
  window.trEdit = (who, id) => {
    const w = id ? byId('workouts', id) : { who, dt: nowLocal(), src: 'ręcznie' };
    form(id ? 'Trening' : 'Nowy trening – ' + kidName(who), [
      { k: 'kind', l: 'Rodzaj', t: 'chips', o: KIND, single: 1, req: 1 }, { k: 'dt', l: 'Kiedy', t: 'datetime-local', req: 1 },
      { k: 'min', l: 'Czas (minuty)', t: 'number', req: 1 }, { k: 'km', l: 'Dystans (km, można puste)', t: 'number' },
      { k: 'kcal', l: 'Kalorie (z zegarka, można puste)', t: 'number' }, { k: 'note', l: 'Notatka' }
    ], w, v => { put('workouts', Object.assign(w, v)); setTimeout(refreshAll, 0); }, id ? { del: () => del('workouts', id) } : {});
  };
  window.trGoal = id => { const k = byId('children', id); form('Cel na tydzień', [{ k: 'trGoal', l: 'Ile minut ruchu w tygodniu (puste = bez celu)', t: 'number' }], k, v => { put('children', Object.assign(k, v)); }); };
  PAGES.treningi = { title: p => 'Treningi – ' + kidName(p.id), r: p => {
    const id = p.id, k = byId('children', id); if (!k) return '';
    const L = of(id), T = week(id, 0), m = sum(T, 'min'), km = sum(T, 'km'), g = +k.trGoal || 0;
    const B = [-7, -6, -5, -4, -3, -2, -1, 0].map(o => ({ d: weekDays(o)[0], m: sum(week(id, o), 'min') })), mx = Math.max(1, ...B.map(x => x.m));
    return `<div class="card warm"><div class="row"><div class="grow"><div class="mut">Ten tydzień</div><div class="trbig">${mins(m)}</div><div class="mut">${T.length} ${plural(T.length, 'trening', 'treningi', 'treningów')}${km ? ' · ' + fmtN(Math.round(km * 10) / 10) + ' km' : ''}</div></div><button class="b pri" onclick="trEdit('${id}')">＋ Trening</button></div>
      ${g ? `<div class="bar" style="margin-top:12px"><i style="width:${Math.min(100, Math.round(m / g * 100))}%"></i></div><div class="mut" style="margin-top:6px" onclick="trGoal('${id}')">Cel: ${mins(g)} · ${m >= g ? 'osiągnięty' : 'zostało ' + mins(g - m)}</div>` : `<button class="b sm" style="margin-top:10px" onclick="trGoal('${id}')">Ustaw cel na tydzień</button>`}</div>
      ${L.length ? `<div class="card"><h2>Ostatnie 8 tygodni</h2><div class="trb">${B.map(x => `<div><span>${x.m || ''}</span><i style="height:${Math.round(x.m / mx * 84) + 3}px" class="${x.m ? '' : 'z'}"></i><small>${+x.d.slice(8)}.${x.d.slice(5, 7)}</small></div>`).join('')}</div><div class="mut">minuty w tygodniu od podanego dnia</div></div>` : ''}
      <div class="card"><h2>Dziennik</h2><div class="list">${L.slice(0, 60).map(w => `<div class="it" onclick="trEdit('${id}','${w.id}')"><div class="grow"><b>${esc(w.kind)}</b><div class="mut">${esc(fmtDT(w.dt))}${w.note ? ' · ' + esc(w.note) : ''}${w.src && w.src !== 'ręcznie' ? ' · ' + esc(w.src) : ''}</div></div><div style="text-align:right"><b>${mins(+w.min || 0)}</b><div class="mut">${[w.km ? fmtN(w.km) + ' km' : '', w.kcal ? w.kcal + ' kcal' : ''].filter(Boolean).join(' · ')}</div></div></div>`).join('') || '<p class="mut">Jeszcze nie ma treningów.</p>'}</div></div>`;
  } };
  document.head.insertAdjacentHTML('beforeend', `<style>.trbig{font-size:34px;font-weight:800;letter-spacing:-1px;line-height:1.2;font-variant-numeric:tabular-nums}.trb{display:flex;align-items:flex-end;height:126px;margin-bottom:6px}.trb>div{flex:1;text-align:center;min-width:0}.trb i{display:block;margin:3px auto;width:62%;border-radius:7px 7px 3px 3px;background:linear-gradient(#7fe3be,#3aa884)}.trb i.z{background:var(--chip)}.trb span,.trb small{font-size:11px;color:var(--mut);font-variant-numeric:tabular-nums}</style>`);
})();
