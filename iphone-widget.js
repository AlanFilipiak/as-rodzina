// AS-RODZINA-WIDGET 1 – skrypt dla aplikacji Scriptable na iPhonie (widżety, Siri/Skróty, szybkie otwieranie aplikacji).
// Uruchamia go mały program startowy z danymi rodziny (CFG); ten plik jest publiczny i nie zawiera żadnych haseł.
const APP = (typeof CFG !== 'undefined' && CFG.web) || 'https://alanfilipiak.github.io/as-rodzina/';
const fm = FileManager.local(), DBF = fm.joinPath(fm.documentsDirectory(), 'as-rodzina-dane.json');
const KEEP = ['children', 'shop', 'doses', 'symptoms', 'episodes', 'msgs', 'frame'], DAY = 864e5;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const p2 = n => String(n).padStart(2, '0'), low = s => String(s || '').trim().toLowerCase();
const ms = s => { const m = String(s || '').match(/^(\d+)-(\d+)-(\d+)(?:T(\d+):(\d+))?/); return m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime() : 0; };
const isoD = t => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const hm = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const DN = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const when = t => { const d = new Date(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY); return (n === 0 ? 'dziś' : n === 1 ? 'wczoraj' : DN[d.getDay()]) + ' ' + p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + ', ' + hm(t); };

// ---------- dane: kopia w telefonie + pobieranie samych zmian ----------
let DB = { rev: 0, at: 0, rows: {} }, err = '';
try { if (fm.fileExists(DBF)) { const x = JSON.parse(fm.readString(DBF)); if (x && x.rows && x.k === CFG.k.slice(-6)) DB = x; } } catch (e) { }
const all = c => Object.keys(DB.rows).filter(k => k.startsWith(c + '|')).map(k => DB.rows[k]).filter(r => !r.del).map(r => r.d);
async function sync(changes) {
  try {
    const r = new Request(CFG.u); r.method = 'POST'; r.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; r.timeoutInterval = 20;
    r.body = JSON.stringify({ key: CFG.k, rev: DB.rev || 0, changes: changes || [] });
    const j = await r.loadJSON(); if (!j || !j.ok) throw new Error((j && j.err) || 'zła odpowiedź');
    (j.rows || []).forEach(w => {
      if (!KEEP.includes(w.c) || (w.c === 'frame' && !/^(cyw|pr_)/.test(w.id))) return;
      if ((w.c === 'doses' || w.c === 'symptoms') && ms((w.d || {}).dt) < Date.now() - 10 * DAY) { delete DB.rows[w.c + '|' + w.id]; return; }
      DB.rows[w.c + '|' + w.id] = { u: w.u, del: w.del ? 1 : 0, d: Object.assign({}, w.d, { id: w.id }) };
    });
    DB.rev = j.rev || DB.rev; DB.at = Date.now(); DB.k = CFG.k.slice(-6); fm.writeString(DBF, JSON.stringify(DB)); err = ''; return true;
  } catch (e) { err = String(e.message || e); return false; }
}
const chg = (c, d) => { const o = DB.rows[c + '|' + d.id]; d.by = d.by || CFG.me || ''; const u = Math.max(Date.now(), o ? o.u + 1 : 0); return { c, id: d.id, u, del: d.del ? 1 : 0, d }; };

const kids = () => all('children').filter(k => !k.adult && ms(k.birth) > Date.now() - 18 * 365.25 * DAY).sort((a, b) => (a.birth || '9').localeCompare(b.birth || '9'));
const nameOf = id => (all('children').find(k => k.id === id) || {}).name || '?';
const shop = () => all('shop').filter(x => !x.done).sort((a, b) => (a.shop || 'żż').localeCompare(b.shop || 'żż', 'pl') || (a.cat || '').localeCompare(b.cat || '', 'pl') || a.name.localeCompare(b.name, 'pl'));
const msgs = () => all('msgs').filter(m => !m.sn && m.kid && Array.isArray(m.to)).sort((a, b) => b.at - a.at);
const readBy = id => all('msgs').some(s => s.sn && s.m === id && s.who === CFG.who);

// ---------- wygląd ----------
const C = h => new Color(h), TX = C('#f4f6fb'), MU = C('#9fb0cc'), MINT = C('#6fdcb4'), AMB = C('#f5b064'), RED = C('#ff7b6b');
const act = o => { const b = URLScheme.forRunningScript(); return b + (b.includes('?') ? '&' : '?') + Object.keys(o).map(k => k + '=' + encodeURIComponent(o[k])).join('&'); };
const go = t => act({ co: 'app', go: t });
function base() { const w = new ListWidget(), g = new LinearGradient(); g.colors = [C('#1b2a44'), C('#0a0f1c')]; g.locations = [0, 1]; w.backgroundGradient = g; w.setPadding(14, 14, 12, 14); w.refreshAfterDate = new Date(Date.now() + 15 * 6e4); return w; }
function txt(p, s, size, col, bold, lines) { const t = p.addText(String(s)); t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size); t.textColor = col || TX; t.lineLimit = lines || 1; t.minimumScaleFactor = 0.8; return t; }
function head(w, sym, title, right, url) { const s = w.addStack(); s.centerAlignContent(); if (url) s.url = url; const i = s.addImage(SFSymbol.named(sym).image); i.imageSize = new Size(16, 16); i.tintColor = MINT; s.addSpacer(6); txt(s, title, 14, TX, true); s.addSpacer(); if (right) txt(s, right, 12, err ? AMB : MU); w.addSpacer(8); }
const stamp = () => err ? (DB.at ? 'z ' + hm(DB.at) : 'brak sieci') : '';
function pill(p, sym, label, col, url) { const s = p.addStack(); s.centerAlignContent(); s.backgroundColor = new Color(col, 0.22); s.cornerRadius = 12; s.setPadding(7, 9, 7, 9); s.url = url; const i = s.addImage(SFSymbol.named(sym).image); i.imageSize = new Size(15, 15); i.tintColor = C(col); if (label) { s.addSpacer(5); txt(s, label, 13, TX, true); } return s; }

function wShop(f) {
  const w = base(), L = shop(); w.url = act({ co: 'lista' });
  if (f === 'small') { head(w, 'cart.fill', 'Zakupy', stamp()); txt(w, L.length || 'Nic', 34, L.length ? TX : MINT, true); w.addSpacer(2); L.slice(0, 3).forEach(x => txt(w, x.name, 13, MU)); w.addSpacer(); return w; }
  head(w, 'cart.fill', 'Zakupy: ' + L.length, stamp()); const n = f === 'large' ? 11 : 4;
  L.slice(0, n).forEach(x => { const s = w.addStack(); s.centerAlignContent(); s.url = act({ co: 'kupione', id: x.id }); const i = s.addImage(SFSymbol.named('circle').image); i.imageSize = new Size(17, 17); i.tintColor = MINT; s.addSpacer(9); txt(s, x.name, 15); s.addSpacer(); txt(s, [x.qty, x.shop].filter(Boolean).join(' · '), 12, MU); w.addSpacer(f === 'large' ? 7 : 5); });
  if (!L.length) txt(w, 'Lista jest pusta', 15, MU); w.addSpacer();
  if (f === 'large') { const b = w.addStack(); pill(b, 'plus', 'Dodaj', '#6fdcb4', act({ co: 'dodaj' })); b.addSpacer(8); pill(b, 'mic.fill', 'Podyktuj', '#7db8ff', act({ co: 'mow' })); b.addSpacer(); if (L.length > n) txt(b, 'i jeszcze ' + (L.length - n), 12, MU); }
  return w;
}
const lastT = id => all('symptoms').filter(s => s.child === id && +s.temp > 0 && ms(s.dt) > Date.now() - 2 * DAY).sort((a, b) => b.dt.localeCompare(a.dt))[0];
const lastD = id => all('doses').filter(d => d.child === id && ms(d.dt) > Date.now() - DAY).sort((a, b) => b.dt.localeCompare(a.dt))[0];
function wKids(f) {
  const w = base(), K = kids(), n = f === 'small' ? 3 : f === 'large' ? 6 : 3; w.url = go('dash');
  // na średnim najpierw chorzy, bo nie mieści się cała gromadka
  const sick = id => all('episodes').some(e => e.child === id && !e.end), L = K.slice().sort((a, b) => sick(b.id) - sick(a.id)).slice(0, n);
  head(w, 'heart.text.square.fill', 'Dzieci', stamp());
  L.forEach(k => { const t = lastT(k.id), d = lastD(k.id), s = w.addStack(); s.centerAlignContent();
    const dot = s.addText('●'); dot.font = Font.systemFont(13); dot.textColor = C(/^#[0-9a-f]{6}$/i.test(k.color || '') ? k.color : '#2f9e78'); s.addSpacer(7);
    const v = s.addStack(); v.layoutVertically(); if (f !== 'small') v.url = go('flow:' + k.id); txt(v, k.name, 15, TX, true); if (f !== 'small') txt(v, d ? d.med + ' ' + String(d.amt).replace('.', ',') + ' ' + (d.unit || '') + ' · ' + hm(ms(d.dt)) : sick(k.id) ? 'choruje, dziś bez leków' : 'bez leków', 11, sick(k.id) ? AMB : MU);
    s.addSpacer(); if (t) { txt(s, String(t.temp).replace('.', ',') + '°', 16, +t.temp >= 38 ? RED : +t.temp >= 37.5 ? AMB : TX, true); if (f !== 'small') { s.addSpacer(4); txt(s, hm(ms(t.dt)), 11, MU); } }
    if (f !== 'small') { s.addSpacer(8); pill(s, 'thermometer', '', '#ff7b6b', go('temp:' + k.id)); s.addSpacer(6); pill(s, 'pills.fill', '', '#7db8ff', go('dose:' + k.id)); }
    w.addSpacer(f === 'large' ? 9 : 5); });
  if (!K.length) txt(w, 'Otwórz aplikację i dodaj dzieci', 13, MU, false, 2); w.addSpacer(); return w;
}
function wHealth() { const w = base(); w.url = go('dash'); head(w, 'cross.case.fill', 'Zdrowie', ''); w.addSpacer(); const s = w.addStack(); [['thermometer', 'Temp.', '#ff7b6b', 'temp'], ['pills.fill', 'Lek', '#7db8ff', 'dose'], ['bandage.fill', 'Objaw', '#f5b064', 'sym']].forEach((b, i) => { if (i) s.addSpacer(); pill(s, b[0], b[1], b[2], go(b[3])).setPadding(14, 13, 14, 13); }); w.addSpacer(); return w; }
function wMsg(f) {
  const w = base(), L = msgs(); w.url = go('wiad'); const nw = L.filter(m => m.to.includes(CFG.who) && !readBy(m.id)).length; head(w, 'message.fill', 'Od dzieci', nw ? 'nowe: ' + nw : stamp());
  L.slice(0, f === 'large' ? 5 : f === 'medium' ? 2 : 1).forEach(m => { txt(w, nameOf(m.kid) + (f === 'small' ? '' : ' · ' + when(m.at)), 12, readBy(m.id) || !m.to.includes(CFG.who) ? MU : MINT, true); if (f === 'small') txt(w, when(m.at), 11, MU); txt(w, m.text, 15, TX, false, f === 'small' ? 4 : 2); w.addSpacer(7); });
  if (!L.length) txt(w, 'Jeszcze nic nie napisały', 14, MU, false, 2); w.addSpacer(); return w;
}
function wCyc() {
  const w = base(), r = all('frame').find(x => x.id === 'cyw'); w.url = go('cycle'); head(w, 'calendar', 'Kalendarzyk', '');
  ((r && r.L) || []).slice(0, 2).forEach(x => { const add = Math.round((ms(isoD(Date.now())) - ms(x.b)) / DAY), left = Math.round((ms(x.nx) - ms(isoD(Date.now()))) / DAY); if (r.L.length > 1) txt(w, x.n, 13, MU, true); txt(w, 'Dzień ' + (x.d + add), 26, C(x.c), true); if (!add) txt(w, x.t, 13, TX); txt(w, left > 0 ? 'okres za ok. ' + left + ' dni' : left === 0 ? 'okres ok. dziś' : 'spóźnia się ' + -left + ' dni', 13, MU, false, 2); w.addSpacer(6); });
  if (!r || !(r.L || []).length) txt(w, 'Otwórz Kalendarzyk w AS Rodzina, dane pojawią się tutaj', 13, MU, false, 4); w.addSpacer(); return w;
}
function wLock(kind, f) {   // ekran blokady
  const w = new ListWidget(), L = shop(), m = msgs()[0]; w.refreshAfterDate = new Date(Date.now() + 15 * 6e4); const wi = /wiad/.test(kind); w.url = wi ? go('wiad') : act({ co: 'lista' });
  if (f === 'accessoryCircular') { w.addAccessoryWidgetBackground = true; const s = w.addStack(); s.layoutVertically(); const i = s.addImage(SFSymbol.named(wi ? 'message.fill' : 'cart.fill').image); i.imageSize = new Size(18, 18); const t = s.addText(String(wi ? msgs().filter(x => x.to.includes(CFG.who) && !readBy(x.id)).length : L.length)); t.font = Font.boldSystemFont(18); return w; }
  if (f === 'accessoryInline') { w.addText(wi ? (m ? nameOf(m.kid) + ': ' + m.text : 'Brak wiadomości') : 'Zakupy: ' + L.length); return w; }
  if (wi) { txt(w, m ? nameOf(m.kid) + ' ' + hm(m.at) : 'Od dzieci', 13, null, true); txt(w, m ? m.text : 'brak wiadomości', 13, null, false, 2); } else { txt(w, 'Zakupy: ' + L.length, 14, null, true); txt(w, L.slice(0, 4).map(x => x.name).join(', ') || 'lista pusta', 12, null, false, 2); }
  return w;
}
function build(par, f) { const p = low(par) || 'zakupy'; if (/^accessory/.test(f || '')) return wLock(p, f); return /dziec/.test(p) ? wKids(f) : /zdrow/.test(p) ? wHealth() : /wiad/.test(p) ? wMsg(f) : /kalend/.test(p) ? wCyc() : wShop(f); }

// ---------- czynności ----------
const Q = /^(\d+(?:[.,]\d+)?\s*(?:kg|dag|g|l|ml|litry?|litrów|szt\.?|sztuk[ai]?|paczk[aię]|opak\w*|puszk[aię]|butelk[aię])?)\s+(.+)$/i;
async function buy(text) {
  const parts = String(text).split(/\s*(?:,(?!\d)|;|\n|\s+i\s+|\s+oraz\s+)\s*/).map(s => s.replace(/^(dodaj|kup|dopisz)\s+/i, '').replace(/[.!]+$/, '').trim()).filter(Boolean); if (!parts.length) return 'Nie usłyszałem produktu';
  await sync(); const have = shop().map(x => low(x.name)), add = [], was = [];
  parts.forEach(p => { const m = p.match(Q), n = (m ? m[2] : p).trim(), name = n.charAt(0).toUpperCase() + n.slice(1); if (have.includes(low(name))) { was.push(name); return; } have.push(low(name)); const old = Object.keys(DB.rows).filter(k => k.startsWith('shop|')).map(k => DB.rows[k].d).find(x => low(x.name) === low(name)); add.push(chg('shop', { id: uid(), name, qty: m ? m[1].trim() : '', shop: (old && old.shop) || '', cat: (old && old.cat) || 'Inne', done: 0, auto: old ? 0 : 1 })); });
  if (add.length && !(await sync(add))) return 'Nie udało się zapisać: ' + err;
  return (add.length ? 'Dopisane: ' + add.map(c => c.d.name + (c.d.qty ? ' ' + c.d.qty : '')).join(', ') : '') + (was.length ? (add.length ? '. ' : '') + 'Już było na liście: ' + was.join(', ') : '');
}
async function tick(id) { const x = all('shop').find(s => s.id === id); if (!x) return; const d = Object.assign({}, x, { done: x.done ? 0 : 1, doneBy: CFG.me }), c = chg('shop', d); if (!(await sync([c]))) { const a = new Alert(); a.title = 'Nie zapisano'; a.message = 'Brak połączenia. Spróbuj jeszcze raz.'; a.addAction('OK'); await a.present(); } }
async function toFrame(text, wr) { return (await sync([chg('frame', { id: 'pr_' + uid(), pr: 1, wr: wr ? 1 : 0, who: CFG.who, text, at: Date.now() })])) ? (wr ? 'Ramka powie dzieciom, że wracasz' : 'Wysłane na ramkę') : 'Nie udało się wysłać: ' + err; }
async function steps(n) { n = Math.round(+String(n).replace(/[^\d.,]/g, '').replace(',', '.')); if (!(n >= 0 && n < 2e5)) return 'Nie rozumiem liczby kroków'; const d = isoD(Date.now()); return (await sync([chg('frame', { id: 'kr_' + CFG.who + '_' + d, kr: 1, who: CFG.who, d, n })])) ? 'Kroki zapisane: ' + n : 'Nie udało się zapisać: ' + err; }
async function openApp(g) { const w = new WebView(); await w.loadURL(APP + '?emb=1#u=' + encodeURIComponent(CFG.u) + '&k=' + encodeURIComponent(CFG.k) + '&me=' + encodeURIComponent(CFG.me) + '&who=' + encodeURIComponent(CFG.who) + '&go=' + encodeURIComponent(g || 'dash')); await w.present(true); await sync(); }
async function ask(dict) { let t = ''; if (dict) { try { t = await Dictation.start('pl'); } catch (e) { } } else { const a = new Alert(); a.title = 'Co kupić?'; a.message = 'Kilka rzeczy oddziel przecinkiem'; a.addTextField('np. mleko, 2 masła'); a.addAction('Dodaj'); a.addCancelAction('Anuluj'); if (await a.presentAlert() === 0) t = a.textFieldValue(0); } return t ? buy(t) : ''; }
async function list(note) {
  const t = new UITable(); t.showSeparators = true;
  const draw = () => { t.removeAllRows(); const top = new UITableRow(); top.dismissOnSelect = false; top.height = 56;
    const b1 = top.addButton('➕ Dodaj'), b2 = top.addButton('🎤 Podyktuj'), b3 = top.addButton('Aplikacja'); b1.centerAligned(); b2.centerAligned(); b3.centerAligned();
    b1.onTap = async () => { note = await ask(false) || note; draw(); t.reload(); }; b2.onTap = async () => { note = await ask(true) || note; draw(); t.reload(); }; b3.onTap = async () => { await openApp('shop'); draw(); t.reload(); }; t.addRow(top);
    if (note || err) { const r = new UITableRow(); r.dismissOnSelect = false; r.height = 50; const c = r.addText(note || 'Bez internetu, lista z ' + (DB.at ? hm(DB.at) : 'pamięci')); c.titleFont = Font.systemFont(14); c.titleColor = Color.gray(); t.addRow(r); }
    const done = all('shop').filter(x => x.done && DB.rows['shop|' + x.id].u > Date.now() - DAY / 2).sort((a, b) => DB.rows['shop|' + b.id].u - DB.rows['shop|' + a.id].u).slice(0, 15);
    shop().concat(done).forEach(x => { const r = new UITableRow(); r.dismissOnSelect = false; r.height = 52; const c = r.addText((x.done ? '✅  ' : '◯  ') + x.name, [x.qty, x.shop].filter(Boolean).join(' · ')); if (x.done) c.titleColor = Color.gray(); c.subtitleColor = Color.gray(); r.onSelect = async () => { await tick(x.id); note = ''; draw(); t.reload(); }; t.addRow(r); }); };
  draw(); await t.present(true);
}
async function command(s) {   // tekst ze Skrótów / Siri
  s = String(s).trim(); const m = s.match(/^(\S+)\s*([\s\S]*)$/) || [], c = low(m[1]), r = (m[2] || '').trim();
  if (/^kup/.test(c)) return buy(r); if (/^wracam/.test(c)) return toFrame(r ? 'Wracam do domu, będę za ' + (/^\d+$/.test(r) ? r + ' min' : r.replace(/^za\s+/, '')) : 'Wracam do domu!', true);
  if (/^ramka/.test(c)) return r ? toFrame(r) : 'Brak tekstu'; if (/^krok/.test(c)) return steps(r);
  if (/^lista/.test(c)) { await sync(); const L = shop(); return L.length ? 'Do kupienia: ' + L.map(x => x.name + (x.qty ? ' ' + x.qty : '')).join(', ') : 'Lista zakupów jest pusta'; }
  return 'Nie znam polecenia „' + s + '”. Zacznij od: kup, lista, wracam, ramka albo kroki.';
}
async function menu() {
  const ok = await sync(), a = new Alert(); a.title = 'AS Rodzina'; a.message = ok ? 'Połączenie z arkuszem działa. Do kupienia: ' + shop().length + '.' : 'Nie ma połączenia: ' + err;
  ['Lista zakupów', 'Otwórz aplikację', 'Podgląd: zakupy', 'Podgląd: dzieci', 'Podgląd: zdrowie', 'Podgląd: wiadomości', 'Podgląd: kalendarzyk'].forEach(x => a.addAction(x)); a.addCancelAction('Zamknij');
  const n = await a.presentSheet(); if (n === 0) return list(); if (n === 1) return openApp('dash'); if (n >= 2) { const p = ['zakupy', 'dzieci', 'zdrowie', 'wiadomosci', 'kalendarzyk'][n - 2], w = build(p, p === 'zakupy' ? 'large' : 'medium'); return p === 'zakupy' ? w.presentLarge() : w.presentMedium(); }
}

const q = args.queryParameters || {}, sp = args.shortcutParameter;
if (config.runsInWidget) { await sync(); Script.setWidget(build(args.widgetParameter, config.widgetFamily)); }
else if (sp != null && String(sp).trim()) { const out = await command(sp); Script.setShortcutOutput(out); }
else if (q.co === 'app') await openApp(q.go);
else if (q.co === 'kupione') { await sync(); await tick(q.id); await list(); }
else if (q.co === 'dodaj' || q.co === 'mow') { const n = await ask(q.co === 'mow'); await list(n); }
else if (q.co === 'lista') { await sync(); await list(); }
else await menu();
Script.complete();
