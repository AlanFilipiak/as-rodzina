// ---------- Osoby na pulpicie, panel osoby i dziennik wypróżnień ----------
(() => {
  const K = [['bobki', '⚫⚫', 'Twarde bobki'], ['twarda', '🥖', 'Twarda'], ['ok', '🍌', 'Normalna'], ['luzna', '🥣', 'Luźna'], ['woda', '💧', 'Wodnista']];
  const C = [['brąz', '#8b5a2b'], ['żółty', '#e3b02c'], ['zielony', '#4d8b31'], ['czarny', '#111111'], ['czerwony', '#c62828'], ['biały/szary', '#d6d3cd']];
  const AL = ['czarny', 'czerwony', 'biały/szary'];
  const poops = id => live('poop').filter(x => x.child === id).sort((a, b) => b.dt.localeCompare(a.dt));
  const warn = x => x.blood || AL.includes(x.color);
  const txt = x => x.ok ? 'Wszystko OK' : [(K.find(k => k[0] === x.kind) || [])[2], x.color, x.amount, x.blood && 'KREW', x.slime && 'śluz', x.pain && 'ból', x.note].filter(Boolean).join(', ') || 'zapisane';
  const ago = dt => { const n = Math.round((new Date(today() + 'T12:00') - new Date(dt.slice(0, 10) + 'T12:00')) / 864e5); return n <= 0 ? 'dziś' : n === 1 ? 'wczoraj' : n + ' dni temu'; };
  const redraw = () => { closeSheet(); render(); };

  window.poopTxt = x => (warn(x) ? '⚠️ ' : '') + txt(x);
  window.poopDlg = (child, id) => {
    const x = id ? byId('poop', id) : { child, dt: nowLocal() };
    const chip = (g, v, html, on, st = '') => `<button type="button" class="pp${on ? ' on' : ''}" data-g="${g}" data-v="${v}" ${st}>${html}</button>`;
    sheet(`<h2>💩 Kupa – ${esc(kidName(x.child))}</h2><label>Kiedy<input id="ppT" type="datetime-local" value="${x.dt}"></label>
      <button class="b pri" id="ppOk" style="width:100%;font-size:17px;padding:14px">✅ Wszystko OK – zapisz</button>
      <p class="mut" style="margin:14px 0 4px">albo opisz dokładniej:</p><b>Jaka?</b><div class="ppr">${K.map(([v, e, t]) => chip('kind', v, `<i>${e}</i>${t}`, x.kind === v)).join('')}</div>
      <b>Kolor</b><div class="ppr">${C.map(([v, c]) => chip('color', v, `<i><span style="background:${c}"></span></i>${v}`, x.color === v)).join('')}</div>
      <b>Ile</b><div class="ppr">${['mało', 'średnio', 'dużo'].map(v => chip('amount', v, v, x.amount === v)).join('')}</div>
      <b>Coś jeszcze?</b><div class="ppr">${[['blood', '🩸 Krew'], ['slime', 'Śluz'], ['pain', 'Ból']].map(([v, t]) => chip(v, 1, t, x[v])).join('')}</div>
      <label>Notatka<input id="ppN" value="${esc(x.note || '')}"></label>
      <div class="btns"><button class="b pri" id="ppS">Zapisz opis</button><button class="b" onclick="closeSheet()">Anuluj</button>${id ? '<button class="b" id="ppD">🗑️ Usuń</button>' : ''}</div>`);
    $$('#sheet .pp').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); if (['kind', 'color', 'amount'].includes(b.dataset.g)) $$(`#sheet .pp[data-g="${b.dataset.g}"]`).forEach(o => o.classList.remove('on')); b.classList.toggle('on', on); });
    const save = ok => {
      const v = g => { const e = $(`#sheet .pp[data-g="${g}"].on`); return e ? e.dataset.v : ''; };
      const r = Object.assign(x, { dt: $('#ppT').value || nowLocal(), ok: ok ? 1 : 0, kind: ok ? '' : v('kind'), color: ok ? '' : v('color'), amount: ok ? '' : v('amount'), blood: !ok && v('blood') ? 1 : 0, slime: !ok && v('slime') ? 1 : 0, pain: !ok && v('pain') ? 1 : 0, note: ok ? '' : $('#ppN').value.trim() });
      if (!ok && !(r.kind || r.color || r.amount || r.blood || r.slime || r.pain || r.note)) return toast('Zaznacz coś albo stuknij „Wszystko OK”');
      put('poop', r); redraw();
      if (warn(r)) sheet(`<h2>⚠️ Zwróć na to uwagę</h2><p>${r.blood ? 'Zaznaczona krew. ' : ''}${AL.includes(r.color) ? 'Kolor: ' + r.color + '. ' : ''}Skontaktuj się z lekarzem.${r.color === 'czarny' ? ' Czarny kolor bywa też po żelazie lub jagodach.' : ''}</p><button class="b pri" onclick="closeSheet()">Rozumiem</button>`);
      else toast('Zapisano');
    };
    $('#ppOk').onclick = () => save(true); $('#ppS').onclick = () => save(false);
    if (id) $('#ppD').onclick = () => { if (confirm('Usunąć wpis?')) { del('poop', id); redraw(); } };
  };

  PAGES.person = {
    title: p => kidName(p.id),
    r: p => {
      const id = p.id, k = byId('children', id); if (!k || k.del) return '';
      const L = poops(id), grown = isAdult(k), m = live('measures').filter(x => x.child === id).length;
      const temp = live('symptoms').filter(s => s.child === id && s.temp).sort((a, b) => b.dt.localeCompare(a.dt))[0];
      const acts = actsOn(today()).filter(a => a.child === id);
      const B = [['🌡️', 'Temperatura', `tempDlg('${id}')`], ['💊', 'Podaj lek', `doseDlg({child:'${id}'})`], ['🤒', 'Objaw', `editSym(null,'${id}')`], ['💩', 'Kupa', `poopDlg('${id}')`],
        ['📈', 'Przebieg', `openP({t:'flow',id:'${id}'})`], ['📄', 'Raport', `reportDlg('${id}')`], ['🩺', 'Wizyta', `editVisit(null,'${id}')`], ['✅', 'Do zrobienia', `openP({t:'todo',id:'${id}'})`], ['🧹', 'Obowiązki', `openP({t:'pchores',id:'${id}'})`], ['🌟', 'Marzenia', `openP({t:'pwish',id:'${id}'})`], !grown && ['🎒', 'Lekcje', `lessonsDlg('${id}')`],
        ['🏃', 'Zajęcia dodatkowe', 'actEdit()'], ['📝', 'Kartka na ramkę', `noteDlg(${esc(JSON.stringify(k.name + ', '))})`], ['👤', 'Profil i pomiary', `openP({t:'child',id:'${id}'})`]].filter(Boolean);
      let h = `<div class="card"><div class="row">${avatar(k, 60)}<div class="grow"><div class="big">${esc(k.name)}</div><div class="mut">${esc(ageTxt(k.birth))}${temp ? ' · ostatnio ' + fmtN(temp.temp) + '° (' + ago(temp.dt) + ')' : ''}</div></div></div></div>
        <div class="ppg">${B.map(([e, t, on]) => `<button onclick="${on}"><i>${e}</i>${t}</button>`).join('')}</div>`;
      if (acts.length) h += `<div class="card"><h2>Dziś</h2>${acts.map(a => `<div>🏃 ${esc(a.time || '')} ${esc(a.name)}${a.place ? ' · ' + esc(a.place) : ''}</div>`).join('')}</div>`;
      h += `<div class="card"><h2>💩 Wypróżnienia</h2>${L.length ? `<div class="mut">Ostatnie: <b style="color:var(--tx)">${ago(L[0].dt)}</b></div><div class="list">${L.slice(0, 10).map(x => `<div class="it" onclick="poopDlg('${id}','${x.id}')"><div class="grow"><b>${warn(x) ? '⚠️ ' : ''}${esc(txt(x))}</b><div class="mut">${esc(fmtDT(x.dt))}</div></div></div>`).join('')}</div>` : '<div class="mut">Jeszcze nic nie zapisano.</div>'}</div>`;
      return h;
    }
  };
  window.personOpen = id => { S.person = id; saveAll(); openP({ t: 'person', id }); };

  if (!window.FRAME) {
    const d0 = TABS.dash.r;
    TABS.dash.r = function () {
      const sick = new Set(sickList().map(x => x.k.id)), ks = kids();
      const row = ks.length ? `<div class="ppl">${ks.map(k => `<button onclick="personOpen('${k.id}')"><span class="${sick.has(k.id) ? 'sk' : ''}">${avatar(k, 56)}</span>${esc(k.name)}</button>`).join('')}</div>` : '';
      return row + d0.apply(this, arguments);
    };
  }
  // raport dla lekarza: tabela wypróżnień z wybranego okresu
  const inRep = r => poops(r.k.id).filter(x => (!r.from || x.dt >= r.from) && (!r.to || x.dt.slice(0, r.to.length) <= r.to)).reverse();
  const h0 = repHtml, t0 = repText;
  repHtml = r => { const l = inRep(r); return h0(r) + (l.length ? `<h3>Wypróżnienia</h3><table><tr><th>Kiedy</th><th>Opis</th></tr>${l.map(x => `<tr><td style="width:30%">${esc(fmtDT(x.dt))}</td><td>${esc(txt(x))}</td></tr>`).join('')}</table>` : ''); };
  repText = r => { const l = inRep(r); return t0(r) + (l.length ? '\n\nWypróżnienia:\n' + l.map(x => `• ${fmtDT(x.dt)}: ${txt(x)}`).join('\n') : ''); };

  document.head.insertAdjacentHTML('beforeend', `<style>.ppl{display:flex;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.ppl button{flex:0 0 auto;width:74px;border:0;background:none;color:var(--tx);font:inherit;font-size:13px;font-weight:600;padding:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ppl span{display:block;width:max-content;margin:0 auto 2px;border:3px solid transparent;border-radius:50%;padding:2px}.ppl span.sk{border-color:var(--bad)}.ppl .av{margin:0 auto}
.ppg{display:grid;grid-template-columns:repeat(3,1fr);grid-gap:8px;margin-bottom:12px}.ppg button{background:var(--card);border:1px solid var(--ln);border-radius:18px;color:var(--tx);font:inherit;font-size:13px;font-weight:700;padding:12px 4px}.ppg i{display:block;font-style:normal;font-size:28px;margin-bottom:4px}
.ppr{display:flex;flex-wrap:wrap;margin:6px 0 10px}.pp{border:2px solid var(--ln);background:var(--chip);color:var(--tx);border-radius:14px;font:inherit;font-size:13px;padding:8px 10px;margin:0 6px 6px 0;min-width:62px}.pp i{display:block;font-style:normal;font-size:20px;line-height:26px}.pp i span{display:inline-block;width:24px;height:24px;border-radius:50%;border:1px solid #888}.pp.on{border-color:var(--pri);background:var(--mint)}</style>`);
})();
