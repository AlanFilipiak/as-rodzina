'use strict';
/* AS Rodzina – nowy interfejs: pulpit, osoby u góry, parametry życiowe, opieka, jasny / ciemny motyw */

document.head.insertAdjacentHTML('beforeend', `<style>
@font-face{font-family:PJS;src:url(fonts/plus-jakarta-sans-latin-ext-400-normal.woff2) format('woff2');font-weight:400;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:PJS;src:url(fonts/plus-jakarta-sans-latin-400-normal.woff2) format('woff2');font-weight:400;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
${[600, 700, 800].map(w => `@font-face{font-family:PJS;src:url(fonts/plus-jakarta-sans-latin-ext-${w}-normal.woff2) format('woff2');font-weight:${w};unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+2C60-2C7F,U+A720-A7FF}@font-face{font-family:PJS;src:url(fonts/plus-jakarta-sans-latin-${w}-normal.woff2) format('woff2');font-weight:${w};unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+2212}`).join('')}
:root[data-theme=light]{--bg:#f3f5f7;--card:#fff;--tx:#121826;--mut:#6b7280;--ln:#e8ebef;--chip:#f0f2f5;--pri:#2f9e78;--pri2:#47a99b;--acc:#ef6c5a;--ok:#2f9e78;--warn:#d97706;--bad:#e5484d;--ink:#111827;--ink-tx:#fff;--mint:#dff3ea;--shadow:0 1px 2px rgba(17,24,39,.04),0 8px 24px rgba(17,24,39,.06);color-scheme:light}
:root[data-theme=dark]{--bg:#0e1014;--card:#171a20;--tx:#f2f4f7;--mut:#9aa3b2;--ln:#262b33;--chip:#20242b;--pri:#4cc39a;--pri2:#5fb8ad;--acc:#f07a68;--ok:#4cc39a;--warn:#f0a43a;--bad:#f2666a;--ink:#f2f4f7;--ink-tx:#111827;--mint:#183a2f;--shadow:0 1px 2px rgba(0,0,0,.4);color-scheme:dark}
html,body{background:var(--bg);color:var(--tx);font-family:PJS,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header,:root[data-theme] header{background:var(--bg);color:var(--tx);box-shadow:none;padding:calc(14px + env(safe-area-inset-top)) 16px 10px;gap:12px;align-items:center}
header h1{font-size:21px;font-weight:800;letter-spacing:-.3px;color:var(--tx)}
.ttl{flex:1;min-width:0}#sub{font-size:13px;color:var(--mut);margin-top:1px}
.logo{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-weight:800;color:#fff;background:linear-gradient(135deg,#4fb38a,#2f8f73);box-shadow:0 6px 14px rgba(47,158,120,.3);flex:none;font-size:16px}
#back{display:none;color:var(--tx);padding:0}#back svg{display:block}
body.sub .logo{display:none}
#theme{width:42px;height:42px;border-radius:14px;border:0;background:var(--card);box-shadow:var(--shadow);color:var(--tx);display:grid;place-items:center;flex:none}
#theme svg,#nav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#nav button b svg circle{fill:currentColor;stroke:none}
#dot{width:9px;height:9px;border:0}
#people{display:flex;gap:8px;overflow-x:auto;padding:2px 16px 10px;scrollbar-width:none;position:sticky;top:calc(66px + env(safe-area-inset-top));z-index:4;background:var(--bg)}
#people::-webkit-scrollbar{display:none}#people:empty{display:none}
.pchip{display:flex;align-items:center;gap:8px;border:1px solid var(--ln);background:var(--card);color:var(--tx);border-radius:999px;padding:5px 14px 5px 5px;font:inherit;font-weight:600;font-size:14px;white-space:nowrap;flex:none}
.pchip .pa{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:11px;font-weight:800}
.pchip.on{background:var(--ink);color:var(--ink-tx);border-color:var(--ink);box-shadow:0 6px 14px rgba(17,24,39,.18)}
#main{padding:4px 16px calc(150px + env(safe-area-inset-bottom))}
.card,:root[data-theme] .card{background:var(--card);border-radius:22px;border:1px solid var(--ln);box-shadow:var(--shadow);padding:16px}
h2{font-size:17px;font-weight:800;letter-spacing:-.2px}
.b{border-radius:14px;font-weight:700;background:var(--chip);color:var(--tx)}
.b.pri,:root[data-theme] .b.pri{background:var(--pri);color:#fff;box-shadow:0 6px 14px rgba(47,158,120,.25)}
.b.ink{background:var(--ink);color:var(--ink-tx)}
.chip{border-radius:999px;background:var(--card);border-color:var(--ln);font-weight:600}
.chip.on,:root[data-theme] .chip.on{background:var(--pri);border-color:var(--pri);color:#fff}
.tag{background:var(--chip);color:var(--mut);font-weight:600}
.tag.red{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}.tag.grn{background:var(--mint);color:var(--pri)}.tag.yel{background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)}
input,select,textarea{border-radius:14px;background:var(--card);border-color:var(--ln)}
#sheet{border-radius:26px 26px 0 0;background:var(--card)}
.ck{border-color:var(--pri)}.ck.on{background:var(--pri);border-color:var(--pri)}
.ck.rnd{width:30px;height:30px;border-radius:50%;border:2px solid var(--ln)}
nav,:root[data-theme] nav{left:16px;right:16px;bottom:calc(12px + env(safe-area-inset-bottom));border:1px solid var(--ln);border-radius:30px;background:color-mix(in srgb,var(--card) 94%,transparent);backdrop-filter:blur(12px);box-shadow:0 10px 30px rgba(17,24,39,.12);padding:6px}
nav button{border-radius:24px;padding:7px 0 6px;font-weight:600;font-size:11.5px;color:var(--mut)}
nav button b{display:grid;place-items:center;height:26px;position:relative}
nav button.on,:root[data-theme] nav button.on{background:var(--mint);color:var(--pri)}
#shopBadge{position:absolute;top:-6px;right:calc(50% - 22px);background:var(--pri);color:#fff;font-style:normal;font-size:10px;font-weight:800;border-radius:999px;min-width:17px;height:17px;display:grid;place-items:center;padding:0 4px;border:2px solid var(--card)}
#shopBadge:empty{display:none}
.hero{border-radius:26px;padding:20px;color:#fff;background:linear-gradient(135deg,#55b98f,#3f9a86 60%,#3a7d68);box-shadow:0 12px 28px rgba(47,158,120,.28);margin-bottom:14px}
.hero.alert{background:linear-gradient(135deg,#f0745e,#d9485f);box-shadow:0 12px 28px rgba(217,72,95,.28)}
.hero.due{background:linear-gradient(135deg,#6d6ae8,#4f46e5);box-shadow:0 12px 28px rgba(79,70,229,.28)}
.hero h3{text-transform:none;color:#fff}.hero small{opacity:.9;font-size:14px}.hero h3{font-size:26px;font-weight:800;letter-spacing:-.5px;margin:6px 0}.hero p{margin:0;opacity:.92;font-size:14.5px;line-height:1.5}
.qt{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
.qt button{background:var(--card);border:1px solid var(--ln);box-shadow:var(--shadow);border-radius:22px;padding:18px 6px;font:inherit;font-weight:700;color:var(--tx);display:flex;flex-direction:column;align-items:center;gap:8px}
.qt button i{font-style:normal;font-size:24px;font-weight:400;line-height:1}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.stat{background:var(--card);border:1px solid var(--ln);box-shadow:var(--shadow);border-radius:22px;padding:16px;display:flex;flex-direction:column;min-height:150px}
.stat .top{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13px}
.stat .big{font-size:32px;font-weight:800;letter-spacing:-1px;margin-top:auto}.stat .lbl{color:var(--mut);font-size:13.5px}
.pbar{height:7px;border-radius:9px;background:var(--chip);overflow:hidden;margin-top:10px}.pbar i{display:block;height:100%;background:var(--pri);border-radius:9px}
.next{display:flex;gap:14px;align-items:center}
.next .ico{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,#5b5bd6 14%,transparent);color:#5b5bd6;font-size:20px;flex:none}
.eyebrow{font-size:12px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:#5b5bd6}
.vit{display:flex;align-items:center;gap:12px}
.vit .v{font-size:34px;font-weight:800;letter-spacing:-1px;line-height:1.1}.vit .u{font-size:15px;color:var(--mut);font-weight:600;margin-left:4px}
.st{font-size:13px;font-weight:700}.st.ok{color:var(--pri)}.st.bad{color:var(--bad)}.st.w{color:var(--warn)}
.sec{display:flex;align-items:center;justify-content:space-between;margin:6px 2px 12px}.sec h2{margin:0;font-size:21px}
.sitem{background:var(--card);border:1px solid var(--ln)!important;border-radius:20px;padding:14px!important;margin-bottom:10px;box-shadow:var(--shadow)}
.shoplist{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
.sitem .nm{font-weight:700;font-size:16px}.sitem .meta{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--mut);margin-top:4px;flex-wrap:wrap}
.ctag{color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent);border-radius:8px;padding:2px 8px;font-weight:700;font-size:12px}
.links{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.links button{background:var(--card);border:1px solid var(--ln);border-radius:16px;padding:10px 4px;font:inherit;font-size:12.5px;font-weight:600;color:var(--tx)}
.links button i{display:block;font-style:normal;font-size:20px;margin-bottom:2px}
@media (min-width:900px){:root[data-theme] body{padding-left:0}:root[data-theme] nav{left:50%;right:auto;transform:translateX(-50%);width:560px;top:auto;bottom:18px;flex-direction:row;padding:6px;border-right:1px solid var(--ln)}:root[data-theme] nav button{flex:1;display:block;padding:7px 0 6px;font-size:12px;text-align:center}:root[data-theme] nav button b{display:grid}:root[data-theme] #main{max-width:860px;margin:0 auto;padding:8px 16px 120px}:root[data-theme] header,:root[data-theme] #people{max-width:892px;margin:0 auto}:root[data-theme] #toast{left:50%}}
</style>`);

// ---------- motyw ----------
const IC_MOON = '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>', IC_SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const mqDark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
function applyTheme() {
  const m = S.theme || 'auto', dark = m === 'dark' || (m === 'auto' && mqDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const t = $('#theme'); if (t) { t.innerHTML = dark ? IC_SUN : IC_MOON; t.title = 'Motyw: ' + ({ auto: 'automatyczny', light: 'jasny', dark: 'ciemny' })[m]; }
  const mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = dark ? '#0e1014' : '#f3f5f7';
  if (N && N.bars) try { N.bars(dark ? '#0e1014' : '#f3f5f7', !dark); } catch (e) { }
  if (N && N.widgetTheme) try { N.widgetTheme(dark ? 'dark' : 'light'); } catch (e) { }
}
$('#theme').onclick = () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; saveAll(); applyTheme(); };
if (mqDark.addEventListener) mqDark.addEventListener('change', () => { if ((S.theme || 'auto') === 'auto') applyTheme(); });
applyTheme();

// ---------- osoby u góry ----------
const ini = n => (n || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
const curP = () => { const k = S.person && byId('children', S.person); return k && !k.del ? k : (kids()[0] || null); };
function setPerson(id) { S.person = id; saveAll(); pages = []; render(); window.scrollTo(0, 0); }
function peopleBar() {
  const ks = kids(), cur = curP();
  return ks.map(k => `<button class="pchip${cur && cur.id === k.id ? ' on' : ''}" onclick="setPerson('${k.id}')"><span class="pa" style="background:${k.color || COLORS[0]}">${esc(ini(k.name))}</span>${esc(k.name)}</button>`).join('') + `<button class="pchip" onclick="editChild()"><span class="pa" style="background:var(--pri)">＋</span>Osoba</button>`;
}
const DAYS = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
const dateLine = () => { const d = new Date(); return DAYS[d.getDay()] + ', ' + d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }); };
const plural = (n, a, b, c) => n === 1 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;

// ---------- zadania i przypomnienia ----------
function careToday(persons) {
  const ids = new Set(persons.map(k => k.id)), now = Date.now(), d0 = today(), L = [];
  live('courses').filter(c => !c.stop && ids.has(c.child)).forEach(c => slots(c).forEach(k => { if (k.slice(0, 10) === d0) L.push({ t: toDate(k).getTime(), k, c, done: isDone(c, k) }); }));
  return L.sort((a, b) => a.t - b.t);
}
function nextReminder(persons) {
  const ids = new Set(persons.map(k => k.id)), now = Date.now(), L = [];
  live('courses').filter(c => !c.stop && ids.has(c.child)).forEach(c => slots(c).forEach(k => { const t = toDate(k).getTime(); if (!isDone(c, k) && t > now - 36e5) L.push({ t, ico: '💊', title: c.med + ' ' + fmtN(c.amt) + ' ' + c.unit, who: kidName(c.child), on: `openP({t:'course',id:'${c.id}'})` }); }));
  live('visits').filter(v => ids.has(v.child) && toDate(v.dt).getTime() > now).forEach(v => L.push({ t: toDate(v.dt).getTime(), ico: '🩺', title: v.spec || 'Wizyta', who: kidName(v.child), on: `openP({t:'visit',id:'${v.id}'})` }));
  live('vaccines').filter(v => ids.has(v.child) && v.next && v.next >= today()).forEach(v => L.push({ t: toDate(v.next + 'T09:00').getTime(), ico: '💉', title: 'Szczepienie', who: kidName(v.child), on: `vacEdit('${v.id}')` }));
  persons.forEach(k => { const b = nextBday(k.birth); if (b && b.days <= 30) L.push({ t: b.date.getTime() + 8 * 36e5, ico: '🎂', title: 'Urodziny – ' + b.age + ' ' + plural(b.age, 'rok', 'lata', 'lat'), who: k.name, on: `setPerson('${k.id}')` }); });
  return L.sort((a, b) => a.t - b.t)[0];
}
const whenTxt = t => { const d = new Date(t), td = new Date(); td.setHours(0, 0, 0, 0); const diff = Math.floor((new Date(d).setHours(0, 0, 0, 0) - td) / 864e5); return (diff === 0 ? '' : diff === 1 ? 'jutro, ' : d.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ') + pad(d.getHours()) + ':' + pad(d.getMinutes()); };

// ---------- pulpit ----------
function vDash() {
  const cur = curP(), ps = cur ? [cur] : kids(), all = live('shop'), todo = all.filter(x => !x.done).length, done = all.filter(x => x.done).length;
  const pct = all.length ? Math.round(done / all.length * 100) : 0, now = Date.now();
  const fever = ps.map(k => ({ k, t: lastTemp(k.id) })).filter(x => x.t && +x.t.temp >= 38 && now - toDate(x.t.dt).getTime() < 12 * 36e5);
  const ct = careToday(ps), due = ct.filter(x => !x.done && x.t < now + 36e5 && x.t > now - 3 * 36e5);
  const tasks = ct.filter(x => !x.done).length + live('visits').filter(v => ps.some(k => k.id === v.child) && v.dt.slice(0, 10) === today() && v.dt >= nowLocal()).length;
  const h0 = new Date().getHours(), hi = (h0 >= 18 || h0 < 4 ? 'Dobry wieczór' : 'Dzień dobry') + (S.me ? ', ' + esc(S.me) : '') + ' 👋';
  let cls = '', head = 'Wszystko pod kontrolą';
  if (fever.length) { cls = 'alert'; head = 'Gorączka: ' + fever.map(x => esc(x.k.name) + ' ' + fmtN(x.t.temp) + '°').join(', '); }
  else if (due.length) { cls = 'due'; head = 'Czas na dawkę: ' + esc(due[0].c.med) + ' – ' + esc(kidName(due[0].c.child)); }
  let h = `<div class="hero ${cls}" onclick="${fever.length ? `openP({t:'flow',id:'${fever[0].k.id}'})` : due.length ? `openP({t:'course',id:'${due[0].c.id}'})` : ''}"><small>${hi}</small><h3>${head}</h3><p>Masz <b>${todo}</b> ${plural(todo, 'rzecz', 'rzeczy', 'rzeczy')} na liście zakupów oraz <b>${tasks}</b> ${plural(tasks, 'zadanie', 'zadania', 'zadań')} opieki na dziś.</p></div>`;
  h += `<div class="qt"><button onclick="dashTemp()"><i style="color:var(--bad)">＋</i>Pomiar</button><button onclick="go('shop');setTimeout(()=>$('#aName')&&$('#aName').focus(),150)"><i style="color:var(--pri)">＋</i>Zakup</button><button onclick="doseDlg(${cur ? `{child:'${cur.id}'}` : ''})"><i style="color:#5b5bd6">＋</i>Lek</button></div>`;
  // statystyki
  let vit = '';
  if (cur) {
    const bp = cur.bpOn ? vits(cur.id, 'bp')[0] : null, lt = lastTemp(cur.id);
    if (bp && (!lt || bp.dt >= lt.dt)) vit = `<div class="top"><span style="color:var(--bad)">♡</span>${rng(cur).sysMax ? `<span class="st ${vitBad(bp, cur) ? 'bad' : 'ok'}">${vitBad(bp, cur) ? 'Poza zakresem' : 'W zakresie'}</span>` : ''}</div><div class="big">${bp.sys}/${bp.dia}</div><div class="lbl">${bp.pulse ? 'Tętno ' + bp.pulse + ' bpm' : 'mmHg'}${bp.by ? ' • ' + esc(bp.by) : ''}</div>`;
    else if (lt) vit = `<div class="top"><span>🌡</span><span class="st ${+lt.temp >= 38 ? 'bad' : 'ok'}">${+lt.temp >= 38 ? 'Gorączka' : 'Bez gorączki'}</span></div><div class="big" style="color:${tCol(+lt.temp)}">${fmtN(lt.temp)}°</div><div class="lbl">${esc(whenTxt(toDate(lt.dt).getTime()))}${lt.by ? ' • ' + esc(lt.by) : ''}</div>`;
    else vit = `<div class="top"><span>🌡</span></div><div class="big">–</div><div class="lbl">Brak pomiarów</div>`;
  } else {
    const ill = ps.filter(k => { const t = lastTemp(k.id); return t && +t.temp >= 38 && now - toDate(t.dt).getTime() < 24 * 36e5; }), eps = ps.filter(k => activeEp(k.id));
    vit = `<div class="top"><span style="color:var(--bad)">♡</span><span class="st ${ill.length ? 'bad' : 'ok'}">${ill.length ? 'Gorączka' : 'Bez gorączki'}</span></div><div class="big">${ps.length - eps.length}/${ps.length}</div><div class="lbl">${eps.length ? 'choruje: ' + eps.map(k => esc(k.name)).join(', ') : 'zdrowych osób'}</div>`;
  }
  h += `<div class="stats"><div class="stat" onclick="go('shop')"><div class="top"><span style="color:var(--pri)">🛍</span><span class="st ok">${pct}%</span></div><div class="big">${todo}</div><div class="lbl">Do kupienia</div><div class="pbar"><i style="width:${pct}%"></i></div></div><div class="stat" onclick="${cur ? `go('kids')` : `go('kids')`}">${vit}</div></div>`;
  const nx = nextReminder(ps);
  h += `<div class="card next" onclick="${nx ? nx.on : ''}"><div class="ico">🕑</div><div class="grow"><div class="eyebrow">Następne przypomnienie</div><b style="font-size:17px">${nx ? nx.ico + ' ' + esc(nx.title) : 'Wszystkie zadania wykonane!'}</b>${nx ? `<div class="mut">${esc(whenTxt(nx.t))} • ${esc(nx.who)}</div>` : ''}</div><span class="mut" style="font-size:22px">›</span></div>`;
  if (ct.length) h += `<div class="card"><h2>Opieka dziś</h2><div class="list">${ct.map(x => `<div class="it ${x.done ? 'done' : ''}"><button class="ck rnd ${x.done ? 'on' : ''}" onclick="slotTog('${x.c.id}','${x.k}')">${x.done ? '✓' : ''}</button><div class="grow nm"><b>${esc(x.k.slice(11))}</b> ${esc(x.c.med)} ${esc(fmtN(x.c.amt) + ' ' + x.c.unit)}<div class="mut">${esc(kidName(x.c.child))}</div></div>${!x.done && x.t < now - 36e5 ? '<span class="tag red">spóźniona</span>' : ''}</div>`).join('')}</div></div>`;
  const trip = live('trips').filter(t => t.start && (toDate(t.start) - now) < 14 * 864e5 && (toDate(t.start) - now) > -(+t.days || 1) * 864e5).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (trip) { const it = trip.items || [], dn = it.filter(x => x.d).length, p2 = it.length ? Math.round(dn / it.length * 100) : 0; h += `<div class="card" onclick="openP({t:'trip',id:'${trip.id}'})"><div class="row"><div class="grow"><div class="eyebrow" style="color:var(--pri)">Pakowanie</div><b style="font-size:17px">${esc(trip.name)}</b><div class="mut">${esc(fmtD(trip.start))} · spakowano ${dn}/${it.length}</div></div><b style="font-size:22px">${p2}%</b></div><div class="pbar"><i style="width:${p2}%"></i></div></div>`; }
  h += `<div class="links"><button onclick="go('pack')"><i>🎒</i>Pakowanie</button><button onclick="openP({t:'stock'})"><i>🧰</i>Apteczka</button><button onclick="openP({t:'vacc'})"><i>💉</i>Szczepienia</button></div>`;
  const bd = bdayRows(); if (bd) h += `<div class="card"><h2>Najbliżej</h2><div class="list">${bd}</div></div>`;
  if (!kids().length) h += `<div class="card empty">Zacznij od dodania rodziny: <button class="b pri" onclick="editChild()">＋ Osoba</button></div>`;
  return h;
}
function dashTemp() { const cur = curP(); if (cur) { tempDlg(cur.id); return; } pickPerson('Pomiar temperatury – kto?', id => tempDlg(id)); }
function pickPerson(title, cb) {
  window.__pp = cb;
  sheet(`<h2>${esc(title)}</h2><div class="list">${kids().map(k => `<div class="it" onclick="closeSheet();__pp('${k.id}')">${avatar(k, 38)}<b class="grow">${esc(k.name)}</b><span class="mut">›</span></div>`).join('')}</div>`);
}
TABS.dash = { r: vDash, title: 'AS Rodzina' };

// ---------- Zdrowie: parametry życiowe osoby ----------
function spark(vals, col) {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), r = (hi - lo) || 1, W = 110, H = 44;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${vals.map((v, i) => (i * (W - 6) / (vals.length - 1) + 3).toFixed(1) + ',' + (H - 6 - (v - lo) / r * (H - 12)).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function last5(list, f) { const lim = Date.now() - 5 * 864e5; return list.filter(x => toDate(x.dt || x.date).getTime() > lim).sort((a, b) => (a.dt || a.date).localeCompare(b.dt || b.date)).map(f).filter(v => v !== '' && v != null && !isNaN(v)).map(Number); }
function vitCards(k) {
  const temps = live('symptoms').filter(s => s.child === k.id && s.temp !== '' && s.temp != null), lt = lastTemp(k.id), C = [];
  if (lt) C.push(`<div class="card vit" onclick="openP({t:'flow',id:'${k.id}'})"><div class="grow"><div class="row" style="gap:10px"><b class="mut" style="font-size:15px">Temperatura</b>${lt ? `<span class="st ${+lt.temp >= 38 ? 'bad' : 'ok'}">${+lt.temp >= 38 ? 'Gorączka' : 'Bez gorączki'}</span>` : ''}</div><div><span class="v" style="color:${lt ? tCol(+lt.temp) : 'inherit'}">${lt ? fmtN(lt.temp) : '–'}</span><span class="u">°C</span></div>${lt ? `<div class="mut" style="font-size:12px">${esc(whenTxt(toDate(lt.dt).getTime()))}${lt.by ? ' • ' + esc(lt.by) : ''}</div>` : ''}</div><div style="text-align:right">${spark(last5(temps, x => x.temp), '#f59e0b')}<div class="mut" style="font-size:12px">${temps.length ? 'Ostatnie 5 dni' : ''}</div></div></div>`);
  if (k.bpOn) {
    const bp = vits(k.id, 'bp'), b = bp[0];
    C.push(`<div class="card vit" onclick="openP({t:'vit',id:'${k.id}',v:'bp'})"><div class="grow"><div class="row" style="gap:10px"><b class="mut" style="font-size:15px">Ciśnienie krwi</b>${b && rng(k).sysMax ? `<span class="st ${vitBad(b, k) ? 'bad' : 'ok'}">${vitBad(b, k) ? 'Poza zakresem' : 'W zakresie'}</span>` : ''}</div><div><span class="v">${b ? b.sys + '/' + b.dia : '–'}</span><span class="u">mmHg</span></div></div><div style="text-align:right">${spark(last5(bp, x => x.sys), '#e5484d')}<div class="mut" style="font-size:12px">${bp.length ? 'Ostatnie 5 dni' : ''}</div></div></div>`);
    const pl = bp.filter(x => x.pulse);
    if (pl.length) C.push(`<div class="card vit" onclick="openP({t:'vit',id:'${k.id}',v:'bp'})"><div class="grow"><b class="mut" style="font-size:15px">Tętno</b><div><span class="v">${pl[0].pulse}</span><span class="u">bpm</span></div></div><div style="text-align:right">${spark(last5(pl, x => x.pulse), '#db2777')}<div class="mut" style="font-size:12px">Ostatnie 5 dni</div></div></div>`);
  }
  if (k.gluOn) { const gl = vits(k.id, 'glu'), g = gl[0]; C.push(`<div class="card vit" onclick="openP({t:'vit',id:'${k.id}',v:'glu'})"><div class="grow"><div class="row" style="gap:10px"><b class="mut" style="font-size:15px">Glukoza</b>${g && (rng(k).gluMax || rng(k).gluMin) ? `<span class="st ${vitBad(g, k) ? 'bad' : 'ok'}">${vitBad(g, k) ? 'Poza zakresem' : 'W zakresie'}</span>` : ''}</div><div><span class="v">${g ? fmtN(g.val) : '–'}</span><span class="u">mg/dl</span></div>${g && g.ctx ? `<div class="mut" style="font-size:12px">${esc(g.ctx)}</div>` : ''}</div><div style="text-align:right">${spark(last5(gl, x => x.val), '#7c3aed')}<div class="mut" style="font-size:12px">${gl.length ? 'Ostatnie 5 dni' : ''}</div></div></div>`); }
  const m = live('measures').filter(x => x.child === k.id && x.w).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (m) C.push(`<div class="card vit" onclick="editMeasure(null,'${k.id}')"><div class="grow"><b class="mut" style="font-size:15px">Waga</b><div><span class="v">${fmtN(m.w)}</span><span class="u">kg</span></div><div class="mut" style="font-size:12px">${esc(fmtD(m.date))}${m.h ? ' · ' + fmtN(m.h) + ' cm' : ''}</div></div></div>`);
  return C.join('');
}
function addMeasureDlg(id) {
  const k = byId('children', id);
  sheet(`<h2>Dodaj pomiar – ${esc(k.name)}</h2><div class="list">
  <div class="it" onclick="closeSheet();tempDlg('${id}')"><span style="font-size:22px">🌡</span><b class="grow">Temperatura</b></div>
  ${k.bpOn ? `<div class="it" onclick="closeSheet();vitDlg('${id}','bp')"><span style="font-size:22px">🩺</span><b class="grow">Ciśnienie i tętno</b></div>` : ''}
  ${k.gluOn ? `<div class="it" onclick="closeSheet();vitDlg('${id}','glu')"><span style="font-size:22px">🩸</span><b class="grow">Glukoza</b></div>` : ''}
  <div class="it" onclick="closeSheet();editMeasure(null,'${id}')"><span style="font-size:22px">📏</span><b class="grow">Waga i wzrost</b></div></div>
  ${!k.bpOn || !k.gluOn ? `<p class="mut">Ciśnienie i glukozę włączysz w edycji osoby.</p>` : ''}`);
}
const vKids2 = vKids;
vKids = function () {
  const cur = curP(); if (!cur) return `<div class="sec"><h2>Rodzina</h2><button class="b ink" onclick="editChild()">＋ Osoba</button></div>` + vKids2().replace(/<div class="btns"><button class="b pri" onclick="editChild\(\)">＋ Osoba<\/button>/, '<div class="btns">');
  return `<div class="sec"><div><h2>Parametry życiowe</h2><div class="mut">Profil: <b style="color:var(--tx)">${esc(cur.name)}</b> ${esc(ageTxt(cur.birth))}</div></div></div><button class="addm" onclick="addMeasureDlg('${cur.id}')"><i>＋</i>Dodaj pomiar</button>` + vitCards(cur) + pChild(cur.id);
};

// ---------- Opieka: leki osoby ----------
const vMeds2 = vMeds;
TABS.meds.title = 'Opieka';
const CARE_P = [['1', '24 h', 1], ['7', 'Tydzień', 7], ['30', 'Miesiąc', 30], ['365', 'Rok', 365]];
const careP = v => { ST.set('careP', v); render(); };
// dawki pogrupowane per lek: ile razy i ile łącznie (wg jednostek)
function doseSum(ds) {
  const M = {};
  ds.forEach(d => { const k = d.med || '?'; const m = M[k] || (M[k] = { med: k, n: 0, u: {}, last: d.dt }); m.n++; if (+d.amt > 0) m.u[d.unit || ''] = (m.u[d.unit || ''] || 0) + +d.amt; if (d.dt > m.last) m.last = d.dt; });
  return Object.values(M).sort((a, b) => b.n - a.n || a.med.localeCompare(b.med, 'pl'));
}
// kiedy można podać kolejną dawkę (per substancja, wg odstępu z bazy leków)
function careNext(id) {
  const now = Date.now(), seen = new Set(), R = [];
  live('doses').filter(d => d.child === id && now - toDate(d.dt).getTime() < 864e5).sort((a, b) => b.dt.localeCompare(a.dt)).forEach(d => {
    const sb = subOf(d); if (seen.has(sb)) return; seen.add(sb);
    const nm = (d.med + ' ' + sb).toLowerCase();
    // brak odstępu w bazie → minimalny odstęp z ulotek dla najczęstszych substancji
    const gap = Math.max(0, ...medsAll().filter(x => String(x.s || x.n).toLowerCase() === sb).map(x => +x.gap || 0)) || (/ibuprofen|nurofen|ibufen|ibum|ibuprom|ibutrixen/.test(nm) ? 6 : /paracetamol|apap|panadol|codipar/.test(nm) ? 4 : 0);
    const nx = gap ? toDate(d.dt).getTime() + gap * 36e5 : 0, left = nx - now;
    R.push(`<div class="it"><span style="font-size:20px">${!nx ? '💊' : left > 0 ? '⏳' : '✅'}</span><div class="grow"><b>${esc(d.med)}</b><div class="mut">ostatnio ${esc(d.dt.slice(11, 16))} (${esc(fmtN(d.amt) + ' ' + (d.unit || ''))})${nx ? left > 0 ? ' · następna za ' + Math.floor(left / 36e5) + ' h ' + Math.round(left % 36e5 / 6e4) + ' min (' + msToLocal(nx).slice(11, 16) + ')' : ' · <b style="color:var(--pri)">można podać</b>' : ''}</div></div></div>`);
  });
  return R.join('');
}
TABS.meds.r = function () {
  const cur = curP(); if (!cur) return vMeds2();
  const id = cur.id, now = Date.now(), ep = activeEp(id), lt = lastTemp(id), ltOk = lt && now - toDate(lt.dt).getTime() < 24 * 36e5;
  const ct = careToday([cur]), cs = live('courses').filter(c => c.child === id && courseActive(c));
  const per = ST.get('careP', '1'), P = CARE_P.find(x => x[0] === per) || CARE_P[0];
  const ds = live('doses').filter(d => d.child === id && now - toDate(d.dt).getTime() < P[2] * 864e5).sort((a, b) => b.dt.localeCompare(a.dt));
  let h = `<div class="sec"><div><h2>Opieka</h2><div class="mut">Profil: <b style="color:var(--tx)">${esc(cur.name)}</b> ${esc(ageTxt(cur.birth))}</div></div></div>`;
  // 1. główne akcje
  h += `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px">
    <button class="b pri" style="padding:14px 6px;flex-direction:column" onclick="doseDlg({child:'${id}'})"><span style="font-size:24px">💊</span><br>Podaj lek</button>
    <button class="b" style="padding:14px 6px" onclick="addMeasureDlg('${id}')"><span style="font-size:24px">🌡</span><br>Pomiar</button>
    <button class="b" style="padding:14px 6px${ep ? ';border:2px solid var(--bad)' : ''}" onclick="epEdit(${ep ? `'${ep.id}'` : `null,'${id}'`})"><span style="font-size:24px">🤒</span><br>${ep ? 'Choroba trwa' : 'Choroba'}</button></div>`;
  // 2. teraz
  const nxt = careNext(id);
  if (ep || nxt || ltOk) h += `<div class="card"><h2>Teraz</h2><div class="list">${ep ? `<div class="it" onclick="epEdit('${ep.id}')"><span style="font-size:20px">🤒</span><div class="grow"><b>${esc(ep.name)}</b><div class="mut">od ${esc(fmtD(ep.start))} · ${epDays(ep)} dzień · stuknij, aby zakończyć</div></div></div>` : ''}${ltOk ? `<div class="it" onclick="openP({t:'flow',id:'${id}'})"><span style="font-size:20px">🌡</span><div class="grow"><b style="color:${+lt.temp >= 38 ? 'var(--bad)' : 'inherit'}">${esc(fmtN(lt.temp))} °C</b><div class="mut">${esc(fmtDT(lt.dt))}</div></div></div>` : ''}${nxt}</div></div>`;
  if (ct.length) h += `<div class="card"><h2>Dziś według planu</h2><div class="list">${ct.map(x => `<div class="it ${x.done ? 'done' : ''}"><button class="ck rnd ${x.done ? 'on' : ''}" onclick="slotTog('${x.c.id}','${x.k}')">${x.done ? '✓' : ''}</button><div class="grow nm"><b>${esc(x.k.slice(11))}</b> ${esc(x.c.med)} ${esc(fmtN(x.c.amt) + ' ' + x.c.unit)}</div></div>`).join('')}</div></div>`;
  // 3. okres: 24 h / tydzień / miesiąc / rok + podsumowanie
  const sm = doseSum(ds);
  h += `<div class="card"><div class="chips" style="margin:0 0 10px">${CARE_P.map(x => `<button class="chip${x[0] === P[0] ? ' on' : ''}" onclick="careP('${x[0]}')">${x[1]}</button>`).join('')}</div>
    <div class="mut" style="margin-bottom:6px">${ds.length ? `Podano ${ds.length} ${plural(ds.length, 'dawkę', 'dawki', 'dawek')} · ${sm.length} ${plural(sm.length, 'lek', 'leki', 'leków')}` : 'Nic nie podano w tym okresie.'}</div>
    ${sm.length ? `<div class="list">${sm.map(m => `<div class="it"><b style="min-width:34px;font-size:18px;color:var(--pri)">${m.n}×</b><div class="grow"><b>${esc(m.med)}</b><div class="mut">razem ${esc(Object.entries(m.u).map(([u, v]) => fmtN(Math.round(v * 100) / 100) + ' ' + u).join(' + ') || '—')} · ostatnio ${esc(fmtD(m.last.slice(0, 10)))} ${esc(m.last.slice(11, 16))}</div></div></div>`).join('')}</div>` : ''}
    ${P[0] === '1' && ds.length ? `<h3 style="margin-top:12px">Po kolei</h3><div class="list">${ds.map(d => doseRow(d)).join('')}</div>` : ''}
    <div class="btns" style="margin-top:10px"><button class="b sm" onclick="doseF='${id}';openP({t:'doses'})">📜 Wszystkie podania</button><button class="b sm" onclick="openP({t:'flow',id:'${id}'})">📈 Przebieg</button></div></div>`;
  if (cs.length) h += `<div class="card"><h2>Plany leczenia</h2><div class="list">${cs.map(c => `<div class="it" onclick="openP({t:'course',id:'${c.id}'})"><span style="font-size:22px">📅</span><div class="grow"><b>${esc(c.med)}</b><div class="mut">${slots(c).filter(x => isDone(c, x)).length}/${slots(c).length} dawek</div></div></div>`).join('')}</div></div>`;
  // 4. reszta
  h += `<div class="grid2"><button class="b" onclick="courseDlg(null,'${id}')">📅 Plan leczenia<br><small class="mut">np. antybiotyk 2×/dzień</small></button><button class="b" onclick="openP({t:'stock'})">🧰 Apteczka</button><button class="b" onclick="openP({t:'vacc'})">💉 Szczepienia</button><button class="b" onclick="openP({t:'medbase'})">📚 Baza leków</button></div>`;
  return h;
};

// ---------- Zakupy: karta postępu ----------
const vShop2 = vShop;
vShop = function () {
  const all = live('shop'), dn = all.filter(x => x.done).length, pct = all.length ? Math.round(dn / all.length * 100) : 0;
  return `<div class="card"><div class="row"><div class="grow"><h2 style="margin:0">Lista zakupów</h2><div class="mut">${dn} z ${all.length} produktów w koszyku</div></div><b style="font-size:22px;color:var(--pri)">${pct}%</b></div><div class="pbar"><i style="width:${pct}%"></i></div></div>` + vShop2().replace('<div class="card list">', '<div class="card list shoplist">');
};
const CAT_COL = ['#2f9e78', '#b45309', '#a16207', '#16a34a', '#ea580c', '#dc2626', '#0891b2', '#db2777', '#0e7490', '#7c3aed', '#64748b', '#2563eb', '#e5484d'];
function catColor(c) { const i = CAT_ORDER.indexOf(c || 'Inne'); return CAT_COL[(i < 0 ? CAT_ORDER.length - 1 : i) % CAT_COL.length]; }

// ---------- Więcej: motyw ----------
const vMore3 = vMore;
vMore = function () {
  const m = S.theme || 'auto';
  return `<div class="card"><h2>🎨 Wygląd</h2><div class="chips">${[['auto', 'Jak w telefonie'], ['light', '☀️ Jasny'], ['dark', '🌙 Ciemny']].map(([v, l]) => `<button class="chip${m === v ? ' on' : ''}" onclick="S.theme='${v}';saveAll();applyTheme();render()">${l}</button>`).join('')}</div></div>` + vMore3();
};

// ---------- widgety osób (Android) ----------
let pwT = 0;
function pushPeople() {
  if (!N || !N.personWidgets) return;
  const L = kids().map(k => {
    const lt = lastTemp(k.id), o = { id: k.id, name: k.name, color: k.color || '#2f9e78', child: !isAdult(k), sex: k.sex || '', ep: live('episodes').some(e => e.child === k.id && !e.end) };
    if (lt) { o.temp = fmtN(lt.temp) + '°'; o.tcol = tCol(+lt.temp); o.tago = whenTxt(toDate(lt.dt).getTime()); o.tat = toDate(lt.dt).getTime(); o.hot = +lt.temp >= 37.5; } else { o.temp = '–'; o.tcol = '#6b7280'; }
    const d = live('doses').filter(x => x.child === k.id && Date.now() - toDate(x.dt).getTime() < 864e5).sort((a, b) => b.dt.localeCompare(a.dt))[0];
    if (d) {
      o.dose = '💊 ' + d.med + ' ' + fmtN(d.amt) + ' ' + d.unit + ' · ' + d.dt.slice(11, 16);
      const sub = subOf(d), gap = Math.max(0, ...medsAll().filter(x => String(x.s || x.n).toLowerCase() === sub).map(x => +x.gap || 0)), nx = gap ? toDate(d.dt).getTime() + gap * 36e5 : 0;
      o.next = nx ? (nx > Date.now() ? 'następna od ' + msToLocal(nx).slice(11, 16) : 'można podać') : '';
    }
    return o;
  });
  try { N.personWidgets(JSON.stringify(L)); } catch (e) { }
}

// ---------- render ----------
let tab0 = tab; if (tab0 === 'kids') tab = 'dash';
const render3 = render;
render = function () {
  render3();
  const p = pages[pages.length - 1];
  document.body.classList.toggle('sub', !!p);
  if (!p) { $('#title').textContent = 'AS Rodzina'; $('#sub').textContent = dateLine(); } else $('#sub').textContent = '';
  $('#people').innerHTML = !p && ['kids', 'meds'].includes(tab) && kids().length ? peopleBar() : '';
  const b = $('#shopBadge'); if (b) { const n = live('shop').filter(x => !x.done).length; b.textContent = n ? n : ''; }
  clearTimeout(pwT); pwT = setTimeout(pushPeople, 800);
};
const back0 = App.back;
App.back = function () { if (!$('#ov').classList.contains('on') && !pages.length && tab !== 'dash') { go('dash'); return true; } return back0(); };
