// ---------- Lista do zrobienia: priorytety, „kiedyś” za 20 pkt, punkty i dyktowanie wielu zadań naraz ----------
(() => {
  // prio: 3 pilne, 2 ważne, 1 zwykłe, 0 kiedyś (dla chętnych)
  const PR = { 3: ['Pilne', '#ff8a7a'], 2: ['Ważne', '#f5b064'], 1: ['Zwykłe', '#6fdcb4'], 0: ['Kiedyś', '#b3a4ff'] }, ORD = [3, 2, 1, 0];
  const pr = t => t.prio == null || t.prio === '' ? 1 : +t.prio, pts = t => pr(t) === 0 ? 20 : 5;
  window.todoPts = pts; window.todoPr = t => PR[pr(t)];
  window.todoOpen = id => live('todos').filter(t => t.who === id && !t.done).sort((a, b) => pr(b) - pr(a) || (a.at || 0) - (b.at || 0));
  const optP = v => ORD.map(p => `<option value="${p}"${p === v ? ' selected' : ''}>${PR[p][0]}${p ? '' : ' (+20 pkt)'}</option>`).join('');
  const add = (who, name, prio) => put('todos', { who, name, prio, at: Date.now() + Math.random(), done: 0 });

  window.todoTog = tid => {
    const t = byId('todos', tid); if (!t) return; const key = 'td_' + tid;   // stały identyfikator = punkty naliczą się tylko raz
    if (t.done) { t.done = 0; const d = byId('done', key); if (d) { d.del = 1; put('done', d); } }   // bez paska „Cofnij”, bo wystarczy odhaczyć jeszcze raz
    else { t.done = today(); put('done', { id: key, chore: 'todo_' + tid, who: t.who, date: today(), pts: pts(t) }); cheer(t.who, pts(t)); }
    put('todos', t); refreshAll();
  };
  window.todoAdd = id => { const e = $('#tdN'), n = e.value.trim(); if (!n) return toast('Wpisz, co jest do zrobienia'); add(id, n, +$('#tdP').value); render(); };
  window.todoPrio = (tid, v) => { const t = byId('todos', tid); t.prio = +v; put('todos', t); render(); };
  window.todoEdit = tid => { const t = byId('todos', tid); form('Zadanie', [{ k: 'name', l: 'Co jest do zrobienia', req: 1 }, { k: 'prio', l: 'Priorytet', t: 'sel', o: ORD.map(p => [p, PR[p][0]]) }], Object.assign({}, t, { prio: pr(t) }), v => { put('todos', Object.assign(t, { name: v.name, prio: +v.prio })); setTimeout(refreshAll, 0); }, { del: () => { del('todos', tid); setTimeout(refreshAll, 0); } }); };

  PAGES.todo.r = p => {
    const id = p.id, L = window.todoOpen(id), dn = live('todos').filter(t => t.who === id && t.done).sort((a, b) => String(b.done).localeCompare(String(a.done))).slice(0, 20);
    const row = t => `<div class="row tdr"><button class="ck${t.done ? ' on' : ''}" aria-label="Zrobione" onclick="todoTog('${t.id}')">${t.done ? '✓' : ''}</button><div class="grow" onclick="todoEdit('${t.id}')"><span style="${t.done ? 'text-decoration:line-through;opacity:.5' : ''}">${esc(t.name)}</span></div>${t.done ? '' : `<span class="mut">+${pts(t)} pkt</span><select class="tdp" aria-label="Priorytet" onchange="todoPrio('${t.id}',this.value)">${ORD.map(q => `<option value="${q}"${q === pr(t) ? ' selected' : ''}>${PR[q][0]}</option>`).join('')}</select>`}</div>`;
    return `<div class="card"><input id="tdN" placeholder="Co jest do zrobienia?" onkeydown="if(event.key==='Enter')todoAdd('${id}')"><div class="row" style="margin-top:8px"><select id="tdP" class="grow" aria-label="Priorytet">${optP(1)}</select><button class="b pri" style="white-space:nowrap;flex:none" onclick="todoAdd('${id}')">＋ Dodaj</button></div>
      <button class="b" style="width:100%;margin-top:10px" onclick="todoDlg('${id}')">🎤 Podyktuj kilka zadań</button></div>
      ${ORD.map(q => { const R = L.filter(t => pr(t) === q); return R.length ? `<div class="card tdc" style="--p:${PR[q][1]}"><h2><i></i>${PR[q][0]}</h2>${q ? '' : '<p class="mut" style="margin-top:-4px">Dla chętnych: kto zrobi, dostaje 20 punktów.</p>'}${R.map(row).join('')}</div>` : ''; }).join('') || '<div class="card"><p class="mut">Lista jest pusta.</p></div>'}
      ${dn.length ? `<details class="card"><summary>Zrobione (${dn.length})</summary>${dn.map(row).join('')}</details>` : ''}`;
  };

  // ---- dyktowanie: przecinek, „potem”, „następne”, nowa wypowiedź albo kolejny czasownik = nowe zadanie ----
  const VERB = 'posprzątaj|sprzątnij|wysprzątaj|uporządkuj|wynieś|przynieś|odnieś|zanieś|umyj|zmyj|pozmywaj|odkurz|pościel|pozbieraj|zbierz|wyrzuć|zrób|nakarm|spakuj|rozpakuj|wypakuj|zapakuj|ułóż|poukładaj|zetrzyj|wytrzyj|przetrzyj|powieś|rozwieś|złóż|poskładaj|schowaj|odłóż|odrób|przeczytaj|poczytaj|napraw|kup|oddaj|zadzwoń|nakryj|załaduj|rozładuj|opróżnij|wstaw|podlej|wyprowadź|zamieć|pozamiataj|naucz|poucz|powtórz|włóż|wyjmij|przygotuj|pomóż|wyczyść|zabierz|weź|podpisz|napisz|zmień|wymień|poszukaj|znajdź|sprawdź|ugotuj|upiecz|obierz|pokrój|zapisz|wypełnij|namaluj|narysuj|pograj|poćwicz|ćwicz|zaściel|wymyj|zagrab|odśnież|wytrzep|przebierz|wykąp|zaprowadź|odbierz';
  // \b nie zna polskich liter, dlatego granice słów sprawdzamy spacjami
  function split(text, def = 1) {
    const s = String(text || '').replace(/\s+(przecinek|kropka)(?=\s|$)/gi, ',').replace(/(^|[\s,.;])(?:i\s+)?(?:potem|następnie|następne(?:\s+zadanie)?|kolejne(?:\s+zadanie)?|dalej|oraz|a także|i jeszcze|jeszcze)(?=\s)/gi, '$1\n')
      .replace(new RegExp('(^|\\s)(?:i\\s+)?((?:(?:pilne|pilnie|ważne|zwykłe|kiedyś)\\s+)?(?:nie\\s+)?(?:' + VERB + ')(?=[\\s,.;]|$))', 'gi'), '$1\n$2');
    return s.split(/[,;\n]|\.(?=\s|$)/).map(x => x.trim()).filter(Boolean).reduce((A, x) => {
      let prio = def; const m = x.match(/(^|\s)(pilne|pilnie|ważne|kiedyś)(?=\s|$)/i);
      if (m) { prio = /^piln/i.test(m[2]) ? 3 : /^waż/i.test(m[2]) ? 2 : 0; x = x.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); }
      if (!x) { if (A.length) A[A.length - 1].prio = prio; return A; }   // samo „pilne” po przecinku dotyczy zadania przed nim
      A.push({ name: x.charAt(0).toUpperCase() + x.slice(1), prio }); return A;
    }, []);
  }
  window.todoSplit = split;
  window.todoDlg = id => {
    let L = [], pd = 1; const mic = !window.FRAME || (() => { try { return !!N.micExt(); } catch (e) { return false; } })();
    sheet(`<h2>Zadania – ${esc(kidName(id))}</h2><p class="mut">Powiedz lub wpisz kilka naraz, np. „posprzątaj pokój, wynieś śmieci, pilne odrób lekcje, kiedyś poukładaj książki”.</p>
      ${mic ? '<button class="b pri" id="tdMic" style="width:100%;margin-bottom:10px">🎤 Dyktuj</button>' : ''}<div class="lab">Jak ważne?</div><div class="tdq" id="tdQ">${ORD.map(q => `<button type="button" data-q="${q}" class="${q === 1 ? 'on' : ''}" style="--p:${PR[q][1]}">${PR[q][0]}<small>+${q ? 5 : 20} pkt</small></button>`).join('')}</div>
      <div class="row"><input id="tdT" class="grow" placeholder="albo wpisz, po przecinku"><button class="b" id="tdA">＋</button></div><div id="tdL"></div>
      <div class="btns" style="margin-top:14px"><span style="flex:1"></span><button class="b" onclick="closeSheet()">Anuluj</button><button class="b pri" id="tdOk">Zapisz</button></div>`);
    const draw = () => { if (!$('#tdL')) return; $('#tdL').innerHTML = L.map((x, i) => `<div class="row tdr"><input class="grow" data-i="${i}" value="${esc(x.name)}"><select class="tdp" data-i="${i}">${ORD.map(q => `<option value="${q}"${q === x.prio ? ' selected' : ''}>${PR[q][0]}</option>`).join('')}</select><button class="b" aria-label="Usuń" data-x="${i}">✕</button></div>`).join(''); $('#tdOk').textContent = L.length ? 'Zapisz (' + L.length + ')' : 'Zapisz'; };
    const take = t => { L = L.concat(split(t, pd)); draw(); };
    $('#tdQ').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; pd = +b.dataset.q; $$('#tdQ button').forEach(x => x.classList.toggle('on', x === b)); };
    $('#tdL').oninput = e => { const x = L[+e.target.dataset.i]; if (!x) return; if (e.target.tagName === 'SELECT') x.prio = +e.target.value; else x.name = e.target.value; };
    $('#tdL').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { L.splice(+b.dataset.x, 1); draw(); } };
    const type = () => { const e = $('#tdT'); if (e.value.trim()) { take(e.value); e.value = ''; } };
    $('#tdA').onclick = type; $('#tdT').onkeydown = e => { if (e.key === 'Enter') type(); };
    // na Androidzie po każdej wypowiedzi pyta o następne; cisza albo „wstecz” kończy
    const say = first => listen(first ? 'Jakie zadania?' : 'Następne zadanie? (cisza = koniec)', t => { if (!$('#tdL')) return; take(t); if (N && N.speech) setTimeout(() => { if ($('#tdL')) say(false); }, 500); });
    if (mic) $('#tdMic').onclick = () => say(true);
    $('#tdOk').onclick = () => { type(); const R = L.filter(x => x.name.trim()); if (!R.length) return toast('Najpierw podyktuj albo wpisz zadanie'); R.forEach(x => add(id, x.name.trim(), x.prio)); closeSheet(); refreshAll(); toast('Dodane zadania: ' + R.length); };
  };
  if (typeof TUTS !== 'undefined') TUTS.p_todo = [['#tdN', 'Wpisz zadanie i wybierz priorytet. Pilne trafiają na samą górę, a „Kiedyś” na dół.'], ['button[onclick^="todoDlg"]', 'Podyktuj kilka zadań naraz. Aplikacja rozdzieli je na osobne pozycje i pokaże do sprawdzenia.']];
  document.head.insertAdjacentHTML('beforeend', `<style>.tdq{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-gap:7px;margin:4px 0 12px}.tdq button{border:1px solid var(--ln);border-radius:16px;background:var(--chip);color:var(--tx);font:inherit;font-weight:700;padding:10px 2px}.tdq small{display:block;font-weight:400;font-size:.75em;opacity:.75}.tdq button.on{border-color:var(--p);box-shadow:inset 0 0 0 2px var(--p);color:var(--p)}.tdr{padding:8px 0;border-bottom:1px solid var(--ln)}.tdr:last-child{border-bottom:0}.tdr>*{margin:0!important}.tdr>*+*{margin-left:9px!important}.tdr .grow{flex:1;min-width:0}.tdr select.tdp{width:auto;flex:none;font-size:14px;padding:7px 8px}.tdr .mut{white-space:nowrap}.tdc h2 i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:9px;background:var(--p);box-shadow:0 0 10px var(--p)}</style>`);
})();
