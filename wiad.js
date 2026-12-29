// ---------- Wiadomości od dzieci (z ramki do rodziców) i „Znajdź telefon” ----------
// msgs: wiadomość {id, kid, to: [osoby], text, at}; odczytanie/odpowiedź to osobny wpis {id: ms_<wiad>_<osoba>, sn: 1, m, who, at, rep}
// Sygnał, który budzi telefon: zaszyfrowany (AES-GCM) wpis na ntfy.sh – Android słucha go w tle (Sygnal.java),
// a iPhone dostaje zwykłe powiadomienie Web Push wysłane wprost do Apple. Klucze tworzy ramka i trzymane są w arkuszu rodziny (frame/sygn).
(() => {
  const FR = !!window.FRAME, NT = 'https://ntfy.sh/', low = s => String(s || '').trim().toLowerCase();
  const PAR = () => kids().filter(isAdult), KID = () => kids().filter(k => !isAdult(k)), P1 = id => byId('children', id);
  const meP = () => FR ? null : (S.sigWho && P1(S.sigWho) && !P1(S.sigWho).del ? P1(S.sigWho) : kids().find(k => low(k.name) === low(S.me)));
  const isPar = () => { const m = meP(); return !!m && isAdult(m); };

  // ---- kodowanie ----
  const enc = new TextEncoder(), dec = new TextDecoder(), SC = () => (window.crypto || {}).subtle;
  const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const url64 = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const aes = k => SC().importKey('raw', un64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const seal = async (k, o) => { const iv = rnd(12); return b64(cat(iv, new Uint8Array(await SC().encrypt({ name: 'AES-GCM', iv }, await aes(k), enc.encode(JSON.stringify(o)))))); };
  const open = async (k, t) => { const u = un64(t); return JSON.parse(dec.decode(await SC().decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await aes(k), u.slice(12)))); };
  // Web Push (RFC 8291 + VAPID RFC 8292)
  const hkdf = async (salt, ikm, info, n) => new Uint8Array(await SC().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await SC().importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
  async function wpBuild(sub, v, text) {
    const ua = un64(sub.keys.p256dh), auth = un64(sub.keys.auth), kp = await SC().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), as = new Uint8Array(await SC().exportKey('raw', kp.publicKey));
    const ss = new Uint8Array(await SC().deriveBits({ name: 'ECDH', public: await SC().importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, kp.privateKey, 256));
    const ikm = await hkdf(auth, ss, cat(enc.encode('WebPush: info\0'), ua, as), 32), salt = rnd(16);
    const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), non = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
    const ct = new Uint8Array(await SC().encrypt({ name: 'AES-GCM', iv: non }, await SC().importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(enc.encode(text), new Uint8Array([2]))));
    const body = cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);
    const j = o => url64(enc.encode(JSON.stringify(o))), head = j({ typ: 'JWT', alg: 'ES256' }) + '.' + j({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://alanfilipiak.github.io/as-rodzina/' });
    const sig = await SC().sign({ name: 'ECDSA', hash: 'SHA-256' }, await SC().importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), enc.encode(head));
    return { url: sub.endpoint, h: { TTL: '3600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: 'vapid t=' + head + '.' + url64(sig) + ', k=' + v.pub }, body };
  }
  window._wp = wpBuild; window._sg = { seal, open };

  // ---- klucze rodziny: tworzy je tylko ramka, gdy ma już pobrany arkusz ----
  const key = () => { const r = byId('frame', 'sygn'); return r && !r.del && r.t && r.k ? r : null; };
  const mkKey = async () => { if (!FR || key() || !SC() || !S.url || !S.lastSync || !S.rev) return; const kp = await SC().generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), jwk = await SC().exportKey('jwk', kp.privateKey), pub = url64(await SC().exportKey('raw', kp.publicKey)); if (key()) return;
    put('frame', { id: 'sygn', t: 'asrodz-' + url64(rnd(24)).replace(/[^A-Za-z0-9]/g, 'x'), k: b64(rnd(32)), v: { pub, jwk: { kty: jwk.kty, crv: jwk.crv, d: jwk.d, x: jwk.x, y: jwk.y } } }); sync(false); };
  window.sygKey = mkKey; window.bkMine = () => bark(S.sigDev);

  // ---- wysyłanie sygnału ----
  // ntfy.sh bywa chwilowo zajęte (limit na adres IP, wspólny u operatora komórkowego), więc próbujemy kilka razy i zapamiętujemy powód
  let ntWhy = ''; const nap = ms => new Promise(r => setTimeout(r, ms));
  const ntOnce = body => new Promise(r => { const u = NT + key().t; if (N) { const id = ++cbN; CB[id] = (ok, t) => { if (!ok) ntWhy = String(t || '').slice(0, 80); r(!!ok); }; N.post(u, body, id); } else fetch(u, { method: 'POST', body }).then(x => { if (!x.ok) ntWhy = 'kod ' + x.status; r(x.ok); }).catch(e => { ntWhy = 'połączenie zablokowane (' + (e.message || e) + ')'; r(false); }); });
  const ntPost = async (body, tries = 3) => { for (let i = 0; i < tries; i++) { if (i) await nap(2500 * i); if (await ntOnce(body)) return true; } if (window.logErr) logErr('ntfy: ' + ntWhy); return false; };
  const hook = window._sigNet || {};
  const pushOut = m => new Promise(r => { if (N && N.push) { const id = ++cbN; CB[id] = (ok, t) => r(ok ? +t : 0); N.push(m.url, JSON.stringify(m.h), b64(m.body), id); } else if (hook.push) r(hook.push(m)); else if (window.AS_DESK) fetch(m.url, { method: 'POST', headers: m.h, body: m.body }).then(x => r(x.status)).catch(() => r(0)); else r(-1); });
  // urządzenia: jedna osoba może mieć kilka (telefon, telefon służbowy, tablet); wpis sg_<urządzenie> = Android, wp_<urządzenie> = iPhone/przeglądarka
  const alive = r => { const p = P1(r.who); return p && !p.del; }, devId = r => r.dev || String(r.id).slice(3);
  const andr = who => live('frame').find(r => r.sg && r.who === who) || null, webs = (who, dev) => live('frame').filter(r => r.wp && r.who === who && r.s && (!dev || devId(r) === dev));
  const DEV = () => live('frame').filter(r => (r.sg || (r.wp && r.s)) && alive(r)).map(r => ({ id: devId(r), who: r.who, nm: r.nm || 'telefon', a: !!r.sg })).sort((a, b) => kidName(a.who).localeCompare(kidName(b.who), 'pl') || a.nm.localeCompare(b.nm, 'pl')), dv = id => DEV().find(d => d.id === id), dvN = d => kidName(d.who) + ' – ' + d.nm;
  // iPhone nie pozwala stronie dzwonić w tle – robi to darmowa aplikacja Bark (alert krytyczny: gra 30 s także przy wyciszeniu)
  const bark = id => { const d = dv(id) || { who: '' }; return live('frame').find(x => x.bk && x.key && (x.dev ? x.dev === id : x.who === d.who && !d.a)) || null; };   // starszy wpis bez „dev” należy do iPhone’a tej osoby
  const barkGet = async u => { try { if (hook.get) return /"code":\s*200/.test(await hook.get(u)); if (N) return /"code":\s*200/.test(await wzGet(u)); await fetch(u, { mode: 'no-cors' }); return true; } catch (e) { return false; } };
  const barkUrl = (b, ti, tx, q) => 'https://api.day.app/' + encodeURIComponent(b.key) + '/' + encodeURIComponent(ti) + '/' + encodeURIComponent(tx) + '?' + q;
  const barkGo = async (id, nr = 'test') => { const b = bark(id); return b ? barkGet(barkUrl(b, 'Tu jestem!', 'Ktoś szuka Twojego telefonu. Otwórz AS Rodzina, żeby dać znać, że już go masz.', 'call=1&level=critical&volume=10&sound=alarm&group=szukaj&id=szuk-' + nr)) : false; };
  // zdalne uciszenie: powiadomienie o tym samym id podmienia dzwoniące na ciszę, a chwilę później znika
  window.barkHush = async (b, id) => { await barkGet(barkUrl(b, 'Dzwonienie wyłączone', 'Można odłożyć telefon.', 'level=critical&volume=0&sound=silence&group=szukaj&id=' + id)); await nap(4000); await barkGet(barkUrl(b, 'Dzwonienie wyłączone', 'Można odłożyć telefon.', 'delete=1&id=' + id)); };
  const barkOff = async (id, nr = 'test') => { const b = bark(id); if (b) await barkHush(b, 'szuk-' + nr); };
  window.bkStop = () => { barkOff(S.sigDev); toast('Uciszam…'); };
  // zwraca {a: poszło do Androida, w: ile iPhone’ów/przeglądarek przyjęło, no: osoby bez podłączonego telefonu}
  // only: 'a' = tylko Android (ntfy), 'w' = tylko iPhone/przeglądarka
  async function send(o, only) {
    const k = key(), out = { a: false, w: 0, no: [], err: '' }; if (!k || !SC()) { out.no = o.to.slice(); out.err = 'brak kluczy'; return out; }
    o.at = o.at || Date.now(); o.i = o.i || uid();
    out.no = o.to.filter(w => !andr(w) && !webs(w).length);
    if (only !== 'w' && ((o.to.some(andr) && !o.web) || o.k === 'ack')) try { out.a = await ntPost(await seal(k.k, o), o.k === 'ring' && !FR ? 1 : 3); if (!out.a) out.err = ntWhy; } catch (e) { out.err = String(e.message || e); }
    if (only !== 'a' && o.k !== 'stop' && o.k !== 'ack') for (const r of [].concat(...o.to.map(w => webs(w, o.dev)))) try { const c = await pushOut(await wpBuild(r.s, k.v, JSON.stringify({ i: o.i, k: o.k, ti: o.ti, tx: o.tx }))); if (c >= 200 && c < 300) out.w++; else if (c === 404 || c === 410) del('frame', r.id); else if (c >= 0) out.err = 'Apple/Google: ' + c; } catch (e) { out.err = String(e.message || e); }
    if (out.err && window.logErr) logErr('sygnał: ' + out.err);
    return out;
  }
  window.sygSend = send;
  // bez internetu wiadomość próbuje jeszcze przez 10 minut (sama treść i tak leży w arkuszu)
// każda droga ponawia osobno: to, że iPhone odebrał, nie znaczy, że Android też
  const tryMsg = async (o, n = 0, only) => {
    const r = await send(o, only), a = only !== 'w' && o.to.some(andr) && !r.a, w = only !== 'a' && o.to.some(x => webs(x).length) && !r.w;
    if ((a || w) && n < 20) setTimeout(() => tryMsg(o, n + 1, a && w ? undefined : a ? 'a' : 'w').then(q => { r.a = r.a || q.a; r.w = r.w || q.w; if (o.done) o.done(); }), 3e4); return r;
  };

  // ---- wiadomości ----
  const M = () => live('msgs').filter(m => !m.sn && m.kid && Array.isArray(m.to)).sort((a, b) => b.at - a.at), seen = (m, w) => { const r = byId('msgs', 'ms_' + m + '_' + w); return r && !r.del ? r : null; };
  const when = t => { const d = new Date(t), dd = d.toLocaleDateString('pl-PL', { weekday: 'long' }) + ' ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(), ag = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return (ag === 0 ? 'dziś, ' : ag === 1 ? 'wczoraj, ' : '') + dd + ', godz. ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const names = L => L.map(kidName).join(' i ');
  const stat = m => m.to.map(w => { const s = seen(m.id, w); return `<span class="wst${s ? ' ok' : ''}">${esc(kidName(w))}: ${s ? (s.rep ? 'odpowiedź' : 'przeczytane ✓') : 'jeszcze nie czyta'}</span>`; }).join('');

  // ---- znajdź telefon ----
  let call = null;
  const callUi = () => { const e = $('#fpS'); if (!e || !call) return; const d = call.d, n = kidName(d.who), iph = !d.a;
    e.innerHTML = `${avatar(P1(d.who), FR ? 130 : 90)}<p class="mut">${esc(dvN(d))}</p><h2>${call.st === 'found' ? 'Znalezione!' : call.st === 'ring' ? 'Dzwoni!' : call.st === 'end' ? 'Koniec dzwonienia' : 'Dzwonię…'}</h2><p>${call.st === 'found' ? esc(n) + ' ma już to urządzenie.' : call.st === 'ring' ? 'Idźcie za dźwiękiem. Dzwoni najwyżej 2 minuty.' : call.err ? esc(call.err) : call.rl ? 'Dzwonię przez ramkę. Może to potrwać do pół minuty.' : call.st === 'end' ? 'Nikt nie odebrał. Można spróbować jeszcze raz.' : iph ? 'Wysyłam sygnał na iPhone.' : 'Sygnał wysłany, czekam na odpowiedź telefonu.'}</p><div class="btns">${['found', 'end'].includes(call.st) ? `<button class="b" onclick="fpRing('${d.id}')">Dzwoń jeszcze raz</button><span style="flex:1"></span><button class="b pri" onclick="closeSheet()">Zamknij</button>` : '<button class="b danger" style="width:100%" onclick="fpStop()">Przestań dzwonić</button>'}</div>`; };
  const acks = async since => { const u = NT + key().t + '/json?poll=1&since=' + Math.floor(since / 1000 - 5), t = hook.get ? await hook.get(u) : await wzGet(u), out = []; for (const l of String(t || '').split('\n')) try { const e = JSON.parse(l); if (e.event === 'message') out.push(await open(key().k, e.message)); } catch (x) { } return out; };
  window.fpRing = async id => {
    if (!key()) return toast('Najpierw ramka musi przygotować połączenie – spróbuj za minutę', 5000);
    const d = dv(id); if (!d) return toast('To urządzenie nie jest jeszcze podłączone. Na nim: Wiadomości i telefon → Włącz', 7000); const who = d.who;
    if (call) clearInterval(call.t);
    const c = call = { d, i: uid(), at: Date.now(), st: 'wait', err: '' }, o = () => ({ i: c.i, k: 'ring', to: [who], dev: d.id, ti: '📱 Tu jestem!', tx: (FR ? 'Ktoś szuka' : (S.me || 'Ktoś') + ' szuka') + ' tego urządzenia (' + d.nm + '). Stuknij, żeby wyłączyć.', at: c.at });
    sheet('<div id="fpS" class="fps"></div>'); callUi();
    const [r, bk] = await Promise.all([send(o()), barkGo(d.id, c.i)]); if (call !== c) return; if (bark(d.id) && !bk) c.err = 'Bark nie przyjął dzwonka. Sprawdź klucz w telefonie: Wiadomości i telefon.'; if (!r.a && !r.w && !bk) c.err = 'Sygnał nie poszedł. Sprawdź internet i spróbuj jeszcze raz.' + (r.err ? ' (' + r.err + ')' : '');
    else if (!d.a) c.st = 'ring';
    // telefon nie dobił się do serwera: prosimy ramkę przez arkusz, ona ma własne połączenie
    if (d.a && !r.a && !FR) { c.err = ''; c.rl = 'ca_' + c.i; put('frame', { id: c.rl, ca: 1, d: d.id, by2: S.me || '', at: c.at }); sync(false); }
    callUi();
    let n = 0; c.t = setInterval(async () => {
      n++; if (call !== c || Date.now() - c.at > 125e3) { clearInterval(c.t); if (call === c && c.st !== 'found') { c.st = 'end'; callUi(); } return; }
      if (!d.a && !bark(d.id) && n <= 40 && c.st !== 'found') send(Object.assign(o(), { web: 1 })).catch(() => { });   // iPhone bez Barka: kolejne powiadomienie co 3 s
      if (bark(d.id) && n % 10 === 0 && n <= 30 && c.st !== 'found') barkGo(d.id, c.i);   // Bark gra 30 s, potem następna runda
      if (c.rl) { await sync(false); const q = byId('frame', c.rl); if (q && q.st && call === c) { if (q.st === 'found') { c.st = 'found'; clearInterval(c.t); } else if (q.st === 'ring') c.st = 'ring'; else if (q.st === 'err') c.err = 'Ramka też nie może się połączyć (' + (q.why || 'brak internetu') + '). Spróbuj za kilka minut.'; callUi(); } else if (!q || !q.st) { if (Date.now() - c.at > 45e3 && !c.err && c.st === 'wait') { c.err = 'Ramka nie odpowiada. Sprawdź, czy jest włączona i ma wersję 1.6.67 lub nowszą.'; callUi(); } } return; }
      if (n % 2) (await acks(c.at)).forEach(a => { if (a.k !== 'ack' || a.i !== c.i || call !== c) return; if (a.st === 'found') { if (c.st !== 'found') barkOff(d.id, c.i); c.st = 'found'; clearInterval(c.t); } else if (c.st !== 'found') c.st = 'ring'; c.err = ''; callUi(); });
    }, 3000);
  };
  window.fpStop = () => { const c = call; closeSheet(); if (!c) return; clearInterval(c.t); call = null; if (c.rl) { const q = byId('frame', c.rl); if (q) { q.stop = 1; put('frame', q); sync(false); } return; } barkOff(c.d.id, c.i); if (c.d.a) send({ i: c.i, k: 'stop', to: [c.d.who], dev: c.d.id }); };
  const icD = nm => /tablet|ipad/i.test(nm) ? 'tablet' : /służb|praca|firm/i.test(nm) ? 'służbowy' : '';
  const phTiles = (sz, skip) => { const L = DEV().filter(d => d.id !== skip), no = PAR().filter(p => !DEV().some(d => d.who === p.id));
    return L.map(d => `<button class="wface" onclick="fpRing('${d.id}')">${avatar(P1(d.who), sz)}<b>${esc(kidName(d.who))}</b><small class="wdn${icD(d.nm) ? ' alt' : ''}">${esc(d.nm)}</small></button>`).join('') + no.map(p => `<button class="wface off" onclick="fpRing('')">${avatar(p, sz)}<b>${esc(p.name)}</b><small>niepodłączony</small></button>`).join('') || '<p class="mut">Żadne inne urządzenie nie jest podłączone.</p>'; };

  if (FR) {
    // ---------- RAMKA ----------
    const NEW = () => ({ s: 1, t: '', kid: '', to: [], up: true, em: 0 }); let w = NEW();
    const ROW = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'ąćęłńóśźż'], EM = '😀😂😍😢😡😴🤒🤗👍👎❤️🎉🐶🐱⚽🎮📚🍕🍎🍪🥛🚲🏠🚗🚽🛏️⭐🌧️☀️🎂', QUICK = ['Kocham Cię!', 'Kiedy wrócisz?', 'Mogę iść na dwór?', 'Jestem głodny', 'Zadzwoń do nas', 'Lekcje zrobione'];
    const ems = Array.from ? [...EM.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map(x => x[0]) : [];
    const tx = () => { const e = $('#wTx'); if (e) { e.innerHTML = w.t ? esc(w.t) + '<i></i>' : '<i></i><span>Napisz wiadomość…</span>'; e.scrollTop = 9999; } const b = $('#wGo'); if (b) b.disabled = !w.t.trim(); $$('.wky [data-c]').forEach(b => { if (/[a-ząćęłńóśźż]/i.test(b.dataset.c)) b.textContent = w.up ? b.dataset.c.toUpperCase() : b.dataset.c; }); const u = $('#wUp'); if (u) u.classList.toggle('on', w.up); };
    const auto = () => { w.up = !w.t || /[.!?]\s*$/.test(w.t); };
    const add = c => { if ([...w.t].length >= 240) return toast('To już długa wiadomość – wyślij ją i napisz następną'); w.t += c; auto(); tx(); };
    window.wKey = e => { const c = e.dataset.c; add(w.up ? c.toUpperCase() : c); };
    window.wDel = () => { w.t = [...w.t].slice(0, -1).join('').replace(/\uFE0F$/, ''); auto(); tx(); };
    window.wUpT = () => { w.up = !w.up; tx(); }; window.wEm = () => { w.em = w.em ? 0 : 1; frRender(); }; window.wAdd = c => add(c);
    window.wQ = i => { w.t = w.t.trim(); add((w.t ? ' ' : '') + QUICK[i]); }; window.wClr = () => { w.t = ''; auto(); tx(); };
    window.wStep = s => { if (s === 2 && !w.t.trim()) return; w.s = s; frRender(); };
    window.wKid = id => { w.kid = id; w.to = PAR().length === 1 ? [PAR()[0].id] : w.to; w.s = 3; frRender(); };
    window.wTo = id => { w.to = w.to.includes(id) ? w.to.filter(x => x !== id) : w.to.concat(id); frRender(); };
    window.wSend = () => { if (!w.to.length || !w.t.trim() || !w.kid) return; const m = { kid: w.kid, to: w.to.slice(), text: w.t.trim(), at: Date.now(), by: 'ramka' }; put('msgs', m); sync(false);
      w = Object.assign(NEW(), { s: 4, sent: m }); frRender();
      tryMsg({ i: m.id, k: 'msg', to: m.to, ti: '💬 ' + kidName(m.kid), tx: m.text + '\nNapisane: ' + when(m.at).replace('dziś, ', ''), at: m.at }).then(r => { if (w.sent === m) { w.r = r; if (frView === 'wiad') frRender(); } }); setTimeout(() => { if (w.sent === m && frView === 'wiad') { w = NEW(); frGo('home'); } }, 12000); };
    window.wNew = () => { w = NEW(); frGo('wiad'); };
    window.wLast = () => sheet(`<h2>Ostatnie wiadomości</h2><div class="wls">${M().slice(0, 12).map(row).join('') || '<p class="mut">Jeszcze nikt nic nie napisał.</p>'}</div><button class="b" style="width:100%" onclick="closeSheet()">Zamknij</button>`);
    const row = m => `<div class="wrow">${avatar(P1(m.kid) || { name: '?' }, 48)}<div><b>${esc(kidName(m.kid))} → ${esc(names(m.to))}</b><small class="wdt">${when(m.at)}</small><p>${esc(m.text)}</p>${m.to.map(x => seen(m.id, x)).filter(s => s && s.rep).map(s => `<p class="wrep">${esc(kidName(s.who))}: ${esc(s.rep)}<small>${when(s.at)}</small></p>`).join('')}<div>${stat(m)}</div></div></div>`;
    const face = (p, on, act) => `<button class="wface${on ? ' on' : ''}" onclick="${act}">${avatar(p, 150)}<b>${esc(p.name)}</b></button>`;
    const VIEW = {
      1: () => `<div class="wtop"><div id="wTx" class="wtx"></div><button id="wGo" class="wgo" onclick="wStep(2)">Wyślij</button></div>
        <div class="wq">${QUICK.map((q, i) => `<button onclick="wQ(${i})">${q}</button>`).join('')}</div>
        ${w.em ? `<div class="wky wem">${ems.map(e => `<button onclick="wAdd('${e}')">${e}</button>`).join('')}</div>` : `<div class="wky">${ROW.map((r, i) => `<div>${i === 3 ? '<button id="wUp" class="ws" onclick="wUpT()" aria-label="Duże litery">⇧</button>' : ''}${[...r].map(c => `<button data-c="${c}" onclick="wKey(this)">${c}</button>`).join('')}${i === 3 ? '<button class="ws" onclick="wDel()" aria-label="Skasuj literę">⌫</button>' : ''}</div>`).join('')}</div>`}
        <div class="wky wbot"><div><button class="ws" onclick="wEm()">${w.em ? 'ABC' : '😀'}</button>${[',', '.', '?', '!'].map(c => `<button onclick="wAdd('${c}')">${c}</button>`).join('')}<button class="wsp" onclick="wAdd(' ')">spacja</button>${w.em ? '<button class="ws" onclick="wDel()">⌫</button>' : ''}<button class="ws" onclick="wClr()">Wyczyść</button></div></div>`,
      2: () => `<div class="wmid"><p class="wpv">${esc(w.t)}</p><h1>Kto wysyła?</h1><div class="wfs">${KID().map(k => face(k, 0, `wKid('${k.id}')`)).join('')}</div></div>`,
      3: () => `<div class="wmid"><p class="wpv">${esc(kidName(w.kid))}: ${esc(w.t)}</p><h1>Do kogo?</h1><div class="wfs">${PAR().map(k => face(k, w.to.includes(k.id), `wTo('${k.id}')`)).join('')}</div><button class="wgo big" ${w.to.length ? '' : 'disabled'} onclick="wSend()">${w.to.length ? 'Wyślij: ' + esc(names(w.to)) : 'Stuknij jedną osobę albo więcej'}</button></div>`,
      4: () => { const m = w.sent, r = w.r; return `<div class="wmid">${avatar(P1(m.kid), 150)}<h1>Wysłane!</h1><p class="wpv">${esc(m.text)}</p><p class="winf">${when(m.at)}</p><p class="winf">${!r ? 'Zawiadamiam telefon…' : m.to.map(x => esc(kidName(x)) + ': ' + (r.no.includes(x) ? 'zobaczy po otwarciu aplikacji' : r.a && andr(x) || r.w && webs(x).length ? 'powiadomienie wysłane ✓' : 'telefon jeszcze nie odebrał sygnału, próbuję dalej')).join('<br>')}</p><div class="btns"><button class="wgo" onclick="wNew()">Napisz następną</button></div></div>`; }
    };
    const r0 = window.frRender; window.frRender = function () { const x = r0.apply(this, arguments); if (frView !== 'wiad' && frView !== 'szuk') return x;
      if (frView === 'szuk') { $('#fr').innerHTML = `<div class="vbar"><button class="hb" onclick="frGo('home')">⌂</button><h1 style="flex:1">Znajdź telefon</h1></div><div class="vw wv"><div class="wmid"><h1>Co się zgubiło?</h1><div class="wfs">${phTiles(DEV().length > 5 ? 110 : 160)}</div><p class="winf">Urządzenie z Androidem zadzwoni głośno, nawet gdy jest wyciszony. iPhone zadzwoni tak samo, jeśli ma podłączoną aplikację Bark. Bez niej tylko piknie.</p></div></div>`; return x; }
      $('#fr').innerHTML = `<div class="vbar"><button class="hb" onclick="${w.s > 1 && w.s < 4 ? `wStep(${w.s - 1})` : "frGo('home')"}">${w.s > 1 && w.s < 4 ? '←' : '⌂'}</button><h1 style="flex:1">Wiadomość do rodziców</h1><button class="hb" onclick="wLast()">Ostatnie</button></div><div class="vw wv">${VIEW[w.s]()}</div>`; if (w.s === 1) tx(); return x; };
    const g0 = window.frGo; window.frGo = function (v) { if (v === 'wiad' && w.s === 4) w = NEW(); return g0.apply(this, arguments); };
    // odpowiedź rodzica wyskakuje na ramce
    const rep = () => { if ($('#ov.on') || $('#ring') || $('#odl:not(.sm)')) return; const L = S.wRep || (S.wRep = []), s = live('msgs').filter(r => r.sn && r.rep && !L.includes(r.id + r.rep) && Date.now() - r.at < 864e5)[0]; if (!s) return; const m = byId('msgs', s.m); L.push(s.id + s.rep); S.wRep = L.slice(-60); saveAll(); if (!m || m.del) return; if (typeof ssOff === 'function') ssOff();
      sheet(`<div class="fps">${avatar(P1(s.who) || { name: '?' }, 130)}<h2>${esc(kidName(s.who))} odpisuje: ${esc(kidName(m.kid))}</h2><p class="wbig">${esc(s.rep)}</p><p class="mut">Na wiadomość: ${esc(m.text)}</p><button class="b pri" style="width:100%" onclick="closeSheet()">Super!</button></div>`); };
    setInterval(rep, 4000);
    setInterval(() => mkKey().catch(e => window.logErr && logErr('klucze: ' + e)), 15000); setTimeout(() => mkKey().catch(() => { }), 6000);
    // prośby o dzwonienie z telefonów, które same nie dobiły się do serwera
    const job = {}; const relay = async () => { if (!key()) return; for (const q of live('frame').filter(x => x.ca)) {
      if (q.at < Date.now() - 36e5) { del('frame', q.id); continue; } const J = job[q.id], d = dv(q.d), id = q.id.slice(3); const up = o => { const x = byId('frame', q.id); if (!x || x.del) return; Object.assign(x, o); put('frame', x); sync(false); };
      if (!J) { job[q.id] = { t: Date.now() }; if (q.st || q.stop || !d || q.at < Date.now() - 18e4) { job[q.id].end = 1; continue; } const r = await send({ i: id, k: 'ring', to: [d.who], dev: d.id, ti: '📱 Tu jestem!', tx: (q.by2 || 'Ktoś') + ' szuka tego urządzenia (' + d.nm + '). Stuknij, żeby wyłączyć.', at: q.at }); if (!r.a) { up({ st: 'err', why: ntWhy }); job[q.id].end = 1; } continue; }
      if (J.end) continue; if (q.stop) { J.end = 1; if (d) send({ i: id, k: 'stop', to: [d.who], dev: d.id }); continue; } if (Date.now() - J.t > 125e3) { J.end = 1; continue; }
      if (Date.now() - (J.p || 0) > 5500) { J.p = Date.now(); const st = (await acks(q.at)).filter(a => a.k === 'ack' && a.i === id).map(a => a.st), b = st.includes('found') ? 'found' : st.includes('ring') ? 'ring' : ''; if (b && b !== q.st) up({ st: b }); if (b === 'found') J.end = 1; } } };
    let rlB = 0; setInterval(async () => { if (rlB) return; rlB = 1; try { await relay(); } catch (e) { if (window.logErr) logErr('przekaźnik: ' + e); } rlB = 0; }, 1500);
    setInterval(() => { if (live('frame').some(x => x.ca && !(job[x.id] || {}).end) && !syncing) sync(false); }, 4000);   // w trakcie szukania ramka częściej zagląda do arkusza
    // SOS też budzi telefony rodziców
    const s0 = window.frSosGo; if (s0) window.frSosGo = function () { const x = s0.apply(this, arguments); tryMsg({ k: 'sos', to: PAR().map(p => p.id), ti: '🆘 SOS z ramki', tx: 'Ktoś w domu nacisnął SOS. Zadzwoń!', i: (live('alerts').sort((a, b) => b.at - a.at)[0] || {}).id }).catch(() => { }); return x; };
  } else {
    // ---------- TELEFON ----------
    const unread = () => { const me = meP(); return me ? M().filter(m => m.to.includes(me.id) && !seen(m.id, me.id)) : []; };
    const mark = (id, rep) => { const me = meP(), m = byId('msgs', id); if (!me || !m) return; const o = seen(id, me.id) || { id: 'ms_' + id + '_' + me.id, sn: 1, m: id, who: me.id }; if (o.rep && !rep) return; o.at = Date.now(); if (rep) o.rep = rep; put('msgs', o); sync(false); };
    let busy = false;
    const redo = () => { closeSheet(); busy = false; render(); };
    window.wOk = id => { mark(id); redo(); setTimeout(pop, 400); };
    window.wRep = id => { const m = byId('msgs', id); busy = true; sheet(`<h2>${esc(kidName(m.kid))}</h2><p>${esc(m.text)}</p><div class="chips" data-multi="0">${['Dobrze!', 'Zaraz wracam', 'Nie teraz', 'Kocham Cię!', 'Zadzwonię za chwilę'].map(t => `<button class="chip" onclick="$('#wR').value=this.textContent">${t}</button>`).join('')}</div><label>Twoja odpowiedź (pokaże się na ramce)<textarea id="wR" rows="3" maxlength="240"></textarea></label><div class="btns"><button class="b" onclick="wCan()">Anuluj</button><span style="flex:1"></span><button class="b pri" onclick="wRepGo('${id}')">Wyślij</button></div>`); };
    window.wCan = redo; window.wRepGo = id => { const t = $('#wR').value.trim(); if (!t) return toast('Wpisz odpowiedź'); mark(id, t); redo(); toast('Odpowiedź pokaże się na ramce'); };
    const pop = () => { if (busy || $('#ov.on') || $('#wiz') || document.visibilityState !== 'visible' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return; if (live('alerts').some(x => !x.ok && x.at > Date.now() - 36e5 && x.at > (S.alSeen || 0))) return;   // najpierw SOS
      const m = unread().slice(-1)[0]; if (!m) return; busy = true;
      sheet(`<div class="fps">${avatar(P1(m.kid) || { name: '?' }, 96)}<h2>Wiadomość: ${esc(kidName(m.kid))}</h2><p class="wbig">${esc(m.text)}</p><p class="wdt">${when(m.at)}</p>${m.to.length > 1 ? `<p class="mut">do: ${esc(names(m.to))}</p>` : ''}<div class="btns"><button class="b" onclick="wRep('${m.id}')">Odpowiedz</button><span style="flex:1"></span><button class="b pri" onclick="wOk('${m.id}')">Przeczytane</button></div></div>`); };
    setInterval(() => { if (busy && !$('#ov.on')) busy = false; pop(); }, 2500);
    // komputer: okno w tle miga na pasku i pokazuje dymek, SOS wyciąga okno na wierzch
    if (!N && window.AS_DESK && AS_DESK.attn) { const T0 = Date.now() - 6e5, was = {}; setInterval(() => { const L = unread().filter(m => m.at > T0).map(m => ({ id: m.id, t: 'Wiadomość: ' + kidName(m.kid), b: m.text, k: 'msg' })).concat(live('alerts').filter(a => !a.ok && a.at > T0 && a.at > (S.alSeen || 0)).map(a => ({ id: a.id, t: 'SOS z ramki', b: 'Ktoś w domu nacisnął SOS', k: 'sos' })));
      L.filter(x => !was[x.id]).forEach(x => { was[x.id] = 1; if (document.hasFocus()) return; AS_DESK.attn(x.k); try { new Notification(x.t, { body: x.b, icon: 'icon-192.png' }).onclick = () => AS_DESK.attn('sos'); } catch (e) { } }); }, 4000); }

    // ---- podłączenie tego telefonu ----
    const PC = !N && window.AS_DESK, web = !N && !PC && 'serviceWorker' in navigator, canPush = web && 'PushManager' in window && 'Notification' in window, ios = /iPhone|iPad/.test(navigator.userAgent), stand = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    const cfg = () => { if (!N || !N.sigCfg) return; const k = key(), me = meP();
      // telefon rodzica nasłuchuje od razu, także po ponownej instalacji; wyłączony ręcznie (0) zostaje wyłączony
      if (S.sigOn === undefined && k && me && isAdult(me)) { S.sigOn = 1; saveAll(); } if (!S.sigDev) { S.sigDev = uid(); saveAll(); } N.sigCfg(JSON.stringify(S.sigOn && k && me ? { on: 1, t: k.t, k: k.k, who: me.id, dev: S.sigDev, url: S.url, key: S.key, rev: S.rev || 0, names: kids().reduce((o, p) => (o[p.id] = p.name, o), {}) } : { on: 0 }));
      if (S.sigOn && k && me) { const id = 'sg_' + S.sigDev, r = byId('frame', id); if (!r || r.del || r.who !== me.id || (r.nm || '') !== nm()) put('frame', { id, sg: 1, who: me.id, dev: S.sigDev, nm: nm(), del: 0 }); const o = byId('frame', 'sg_' + me.id); if (o && !o.del && o.dev === S.sigDev) del('frame', o.id); } };   // stary wpis na osobę zamieniamy na wpis urządzenia
    const nm = () => String(S.sigNm || 'telefon').trim() || 'telefon';
    // stan nasłuchu trafia do wpisu telefonu w arkuszu (bez treści wiadomości), żeby było widać z zewnątrz, co nie działa
    const diag = () => { if (!N || !N.sigState || !S.sigOn || !S.sigDev) return; const r = byId('frame', 'sg_' + S.sigDev), s = st(); if (!r || r.del) return;
      const d = { v: N.version ? String(N.version()) : '', ok: s.ok ? 1 : 0, zap: s.sh ? 1 : 0, noti: s.noti ? 1 : 0, bat: s.bat ? 1 : 0, mi: s.mi ? 1 : 0, err: String(s.err || '').slice(0, 80), zerr: String(s.shErr || '').slice(0, 80) }; if (JSON.stringify(r.st || {}) === JSON.stringify(d)) return; r.st = d; put('frame', r); };
    setTimeout(diag, 15000); setInterval(() => { if (!document.hidden) diag(); }, 6e4);
    // ostrzeżenie na Pulpicie, gdy wiadomości nie mają jak dojść
    if (N && N.sigCfg) { const d0 = TABS.dash.r; TABS.dash.r = function () { const h = d0.apply(this, arguments), me = meP(); if (!key() || (me && !isAdult(me))) return h; const s = st(), t = !me ? 'Wybierz, czyj to telefon.' : !S.sigOn ? '' : s.noti === false ? 'Telefon blokuje powiadomienia tej aplikacji.' : s.bat === false ? 'Android może usypiać aplikację. Zezwól na pracę w tle.' : ''; if (!t) return h;
      const i = h.indexOf('<div class="secs"'), c = `<div class="card" id="sgW"><h2>Wiadomości od dzieci mogą nie dochodzić</h2><p class="mut">${t}</p><button class="b pri" onclick="openP({t:'wiad'})">Napraw</button></div>`; return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i); }; }
    window.sygNm = v => { S.sigNm = String(v || '').trim().slice(0, 24); saveAll(); if (N) cfg(); else if (S.sigOn) subPut(false).catch(() => { }); sync(false); render(); };
    const st = () => { try { return JSON.parse(N.sigState()); } catch (e) { return {}; } };
    window.sygWho = id => { S.sigWho = id; saveAll(); cfg(); render(); };
    window.sygOn = async () => {
      const me = meP(); if (!me) return toast('Najpierw wybierz, czyj to telefon: Wiadomości i telefon', 6000); if (!key() && !N) return toast('Ramka musi najpierw dostać tę wersję i raz się połączyć. Potem włącz jeszcze raz.', 7000);
      if (N) { if (!N.sigCfg) return toast('Zainstaluj najnowszy plik APK'); if (N.hasNotif && !N.hasNotif()) N.notifPerm(); S.sigOn = 1; saveAll(); cfg(); sync(false); if (!st().bat) setTimeout(() => N.askBattery(), N.hasNotif && !N.hasNotif() ? 4000 : 600); setTimeout(render, 1500); return; }
      if (!canPush) return toast(ios && !stand ? 'Otwórz aplikację z ikonki na ekranie początkowym, nie w Safari' : 'Ten telefon nie obsługuje powiadomień (iPhone potrzebuje iOS 16.4 lub nowszego)', 7000);
      try { if (await Notification.requestPermission() !== 'granted') return toast('Powiadomienia są zablokowane. Włącz je w Ustawieniach telefonu → Powiadomienia → Rodzina', 7000); await subPut(true); toast('Gotowe, ten telefon jest podłączony'); } catch (e) { toast('Nie udało się włączyć: ' + (e.message || e), 7000); if (window.logErr) logErr('push: ' + e); } render();
    };
    const subPut = async mk => { const k = key(), me = meP(); if (!k || !me || !canPush) return; const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
      if (s && mk && s.options && s.options.applicationServerKey && url64(s.options.applicationServerKey) !== k.v.pub) { await s.unsubscribe(); s = null; }
      if (!s) { if (!mk) return; s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(k.v.pub) }); }
      S.sigDev = S.sigDev || uid(); const j = s.toJSON(), id = 'wp_' + S.sigDev, o = byId('frame', id); if (!o || o.del || o.who !== me.id || (o.nm || '') !== nm() || !o.s || o.s.endpoint !== j.endpoint) { put('frame', { id, wp: 1, who: me.id, dev: S.sigDev, nm: nm(), s: { endpoint: j.endpoint, keys: j.keys } }); sync(false); } S.sigOn = 1; saveAll(); };
    window.sygOff = async () => { S.sigOn = 0; saveAll(); const me = meP(); if (N) { cfg(); if (byId('frame', 'sg_' + S.sigDev)) del('frame', 'sg_' + S.sigDev); } else { if (S.sigDev && byId('frame', 'wp_' + S.sigDev)) del('frame', 'wp_' + S.sigDev); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { } } sync(false); render(); };
    window.bkSave = async () => { const me = meP(), v = ($('#bkK').value || '').trim(), m = v.match(/day\.app\/([A-Za-z0-9_-]{10,80})/) || v.match(/^([A-Za-z0-9_-]{10,80})$/); if (!me) return toast('Najpierw wybierz, czyj to telefon'); if (!m) return toast('To nie wygląda na adres z Barka. Powinien zaczynać się od https://api.day.app/', 6000);
      S.sigDev = S.sigDev || uid(); saveAll(); const od = byId('frame', 'bk_' + me.id); if (od && !od.del) del('frame', od.id); put('frame', { id: 'bk_' + S.sigDev, bk: 1, who: me.id, dev: S.sigDev, key: m[1], lek: od ? od.lek : 1, del: 0 }); sync(false); render(); toast('Zapisane. Za chwilę próbny dzwonek.', 4000); await barkGo(S.sigDev); };
    window.bkPaste = async () => { try { $('#bkK').value = await navigator.clipboard.readText(); } catch (e) { toast('Przytrzymaj pole i wybierz „Wklej”'); } };
    window.bkTest = async () => { if (S.sigDev) toast(await barkGo(S.sigDev) ? 'Wysłane, iPhone powinien zaraz dzwonić' : 'Nie poszło – sprawdź internet i adres', 5000); };
    window.bkDel = () => { const b = bark(S.sigDev); if (b) { del('frame', b.id); sync(false); render(); } };
    const bkCard = () => { const me = meP(); if (N || !me) return ''; const b = bark(S.sigDev); return `<div class="card" id="wBk"><h2>Głośny dzwonek na iPhonie</h2>${b ? `<p class="wok">Podłączony ✓</p><div class="btns"><button class="b" onclick="bkTest()">Sprawdź dzwonek</button><button class="b" onclick="bkStop()">Ucisz</button><span style="flex:1"></span><button class="b" onclick="bkDel()">Odłącz</button></div>` : `<p class="mut">Apple nie pozwala tej aplikacji dzwonić w tle. Zrobi to darmowa aplikacja Bark, także przy wyciszonym telefonie.</p><ol class="wol"><li><a href="https://apps.apple.com/app/bark-custom-notifications/id1403753865" target="_blank" rel="noopener">Zainstaluj Bark z App Store</a></li><li>Otwórz go i zezwól na powiadomienia oraz alerty krytyczne.</li><li>Na pierwszym ekranie skopiuj adres zaczynający się od https://api.day.app/</li><li>Wklej go tutaj.</li></ol><input id="bkK" placeholder="https://api.day.app/…" autocomplete="off"><div class="btns" style="margin-top:10px"><button class="b" onclick="bkPaste()">Wklej</button><span style="flex:1"></span><button class="b pri" onclick="bkSave()">Zapisz i sprawdź</button></div>`}</div>`; };
    window.sygTest = () => { const me = meP(); if (N && N.sigTest) { N.sigTest(); return toast('Za chwilę telefon zadzwoni. Wyłączysz go na powiadomieniu.'); } toast('Na iPhonie sprawdzisz to z ramki albo z drugiego telefonu', 5000); };
    // próba całej drogi: ten telefon wysyła wiadomość sam do siebie i sprawdza, czy pojawiło się powiadomienie
    window.sygMsg = async () => {
      const me = meP(); if (!me || !key()) return; cfg(); const i = 'proba' + Date.now(), e = $('#sgM'), say = t => { const e = $('#sgM'); if (e) e.innerHTML = t; }; if (e) say('Wysyłam próbną wiadomość…');
      const r = await send({ i, k: 'msg', to: [me.id], dev: S.sigDev, ti: '💬 Próba', tx: 'Powiadomienia od dzieci działają.' }, 'a');
      if (!r.a) return say('Serwer powiadomień nie odpowiada' + (r.err ? ' (' + esc(r.err) + ')' : '') + '. Wiadomości przyjdą drogą zapasową, z opóźnieniem do kilku minut.');
      for (let n = 0; n < 12; n++) { await nap(1000); const s = st(); if (s.note === i) return say(s.noti ? 'Działa ✓ Powiadomienie jest na górze ekranu.' : 'Wiadomość dotarła, ale telefon blokuje powiadomienia. Włącz je przyciskiem poniżej.'); }
      say('Telefon nie odebrał próby. ' + (st().err ? 'Powód: ' + esc(st().err) + '. ' : '') + 'Zezwól na pracę w tle' + (st().mi ? ' i Autostart' : '') + ', potem spróbuj ponownie.');
    };
    const chk = s => { if (!s || s.noti === undefined) return ''; const row = (ok, t, b) => `<div class="sgr"><i class="${ok ? 'ok' : ''}">${ok ? '✓' : '!'}</i><span>${t}</span>${b || ''}</div>`; const m = s.sh ? Math.round((Date.now() - s.sh) / 6e4) : -1;
      return row(s.ok, s.ok ? 'Połączenie z ramką działa' : 'Szybkie połączenie nie działa' + (s.err ? ': ' + esc(String(s.err).slice(0, 60)) : '')) + row(m >= 0 && m < 20, m >= 0 ? 'Droga zapasowa: sprawdzone ' + (m ? m + ' min temu' : 'przed chwilą') : 'Droga zapasowa: ' + (s.shErr ? esc(String(s.shErr).slice(0, 60)) : 'czeka na pierwsze sprawdzenie'))
        + row(s.noti, s.noti ? 'Powiadomienia dozwolone' : 'Telefon blokuje powiadomienia', s.noti ? '' : '<button class="b sm" onclick="N.openNoti()">Włącz</button>') + row(s.bat, s.bat ? 'Praca w tle dozwolona' : 'Android może usypiać aplikację', s.bat ? '' : '<button class="b sm" onclick="N.askBattery()">Zezwól</button>')
        + (s.mi ? '<div class="sgr"><i>?</i><span>Xiaomi: włącz „Autostart” dla AS Rodzina</span><button class="b sm" onclick="N.openAuto()">Otwórz</button></div>' : ''); };
    setInterval(() => { const e = $('#sgC'); if (e && N && N.sigState) e.innerHTML = chk(st()); }, 3000);
    const setup = () => { const me = meP(), on = S.sigOn, s = N && N.sigState ? st() : null;
      if (PC) return `<div class="card" id="wSet"><h2>Ten komputer</h2><label>Kto z niego korzysta<select onchange="sygWho(this.value)"><option value="">wybierz</option>${kids().filter(isAdult).map(p => `<option value="${p.id}"${me && me.id === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><p class="mut">Wiadomości od dzieci i SOS pokazują się, gdy program jest włączony, także zminimalizowany. Stąd możesz też zadzwonić na zgubiony telefon.</p></div>`;
      return `<div class="card" id="wSet"><h2>Ten telefon</h2><label>Czyj to telefon lub tablet<select onchange="sygWho(this.value)"><option value="">wybierz</option>${kids().slice().sort((a, b) => isAdult(b) - isAdult(a)).map(p => `<option value="${p.id}"${me && me.id === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label>Nazwa urządzenia<input id="dvN" value="${esc(nm())}" maxlength="24" onchange="sygNm(this.value)"></label><div class="chips">${['telefon', 'telefon służbowy', 'tablet'].map(t => `<button class="chip${nm() === t ? ' on' : ''}" onclick="sygNm('${t}')">${t}</button>`).join('')}</div>
        ${on ? `<p class="wok">Włączone${s && s.noti === undefined ? (s.ok ? ', połączenie działa ✓' : ', łączę się…') : s ? '' : ' ✓'}</p><div id="sgC">${chk(s)}</div>${N && N.version ? '<p class="mut">Wersja aplikacji: ' + esc(N.version()) + '</p>' : ''}${s && s.noti !== undefined ? '<button class="b pri" style="width:100%;margin:10px 0" onclick="sygMsg()">Wyślij próbne powiadomienie</button><p class="mut" id="sgM"></p>' : ''}<div class="btns">${N ? '<button class="b" onclick="sygTest()">Sprawdź dzwonek</button>' : ''}<span style="flex:1"></span><button class="b" onclick="sygOff()">Wyłącz</button></div>` : `<p class="mut">${N ? 'Po włączeniu wiadomości z ramki przyjdą jako powiadomienie, a telefon da się znaleźć dzwonkiem nawet przy wyciszeniu.' : ios && !stand ? 'Najpierw dodaj aplikację do ekranu początkowego (Udostępnij → Do ekranu początkowego) i otwórz ją z ikonki.' : 'Po włączeniu wiadomości z ramki przyjdą jako powiadomienie, także przy zamkniętej aplikacji. Głośny dzwonek podłączysz w następnym kroku.'}</p><button class="b pri" style="width:100%" onclick="sygOn()">Włącz na tym telefonie</button>`}</div>`; };
    PAGES.wiad = { title: () => 'Wiadomości i telefon', r: () => { const me = meP(), L = M().slice(0, 30);
      return `${S.sigOn ? '' : setup()}<div class="card" id="wMs"><h2>Od dzieci</h2>${L.map(m => { const u = me && m.to.includes(me.id), s = me && seen(m.id, me.id); return `<div class="wrow">${avatar(P1(m.kid) || { name: '?' }, 44)}<div><b>${esc(kidName(m.kid))}</b><small class="wdt">${when(m.at)}</small><small>do: ${esc(names(m.to))}</small><p>${esc(m.text)}</p>${m.to.map(x => seen(m.id, x)).filter(x => x && x.rep).map(x => `<p class="wrep">${esc(kidName(x.who))}: ${esc(x.rep)}<small>${when(x.at)}</small></p>`).join('')}<div class="btns">${u && !s ? `<button class="b sm pri" onclick="wOk('${m.id}')">Przeczytane</button>` : ''}${u && !(s && s.rep) ? `<button class="b sm" onclick="wRep('${m.id}')">Odpowiedz</button>` : ''}<span style="flex:1"></span>${isPar() ? `<button class="b sm" onclick="wRm('${m.id}')">Usuń</button>` : ''}</div></div></div>`; }).join('') || '<p class="mut">Jeszcze nic. Dzieci piszą na ramce: kafel „Wiadomość”.</p>'}</div>
        <div class="card" id="wFp"><h2>Znajdź telefon lub tablet</h2><div class="wfs">${phTiles(72, S.sigOn ? S.sigDev : '')}</div></div>${S.sigOn ? setup() + bkCard() : ''}`; } };
    window.wRm = id => { if (!confirm('Usunąć tę wiadomość?')) return; live('msgs').filter(s => s.sn && s.m === id).forEach(s => del('msgs', s.id)); del('msgs', id); render(); };
    if (typeof TILES !== 'undefined') TILES.push({ k: 'wiad', ic: '💬', c: '#7db8ff', t: 'Wiadomości i telefon', on: "openP({t:'wiad'})" });
    if (window.dashSub) { const s0 = window.dashSub; window.dashSub = () => { const o = s0() || {}, n = unread().length; o.wiad = [n ? 'nowe: ' + n : S.sigOn ? 'od dzieci z ramki' : 'włącz powiadomienia', n ? 1 : 0]; return o; }; }
    setTimeout(() => { cfg(); if (S.sigOn) subPut(false).catch(() => { }); }, 2500);
    { const sy = sync; let last = ''; sync = async function (m) { const x = await sy(m), k = key(); if (k && last !== k.t) { last = k.t; cfg(); } return x; }; }
    // iPhone: wejście do aplikacji kończy szukanie i czyści powiadomienia
    let sr = null, srId = '', srDone = '';
    const wav = () => { const hz = 22050, n = hz * 2, b = new DataView(new ArrayBuffer(44 + n * 2)), w4 = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w4(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w4(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, hz, true); b.setUint32(28, hz * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w4(36, 'data'); b.setUint32(40, n * 2, true);
      let ph = 0; for (let i = 0; i < n; i++) { const t = i / hz; ph += 2 * Math.PI * (t < 1 ? (Math.floor(t * 8) % 2 ? 2800 : 2100) : 2000 + 1200 * Math.abs(Math.sin(2 * Math.PI * (t - 1)))) / hz; b.setInt16(44 + i * 2, Math.tanh(2.5 * Math.sin(ph)) * 31000 * Math.min(1, Math.min(i, n - 1 - i) / 100), true); } return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); };
    const siren = (i, found) => { if (srDone === i || srId === i) return; srId = i; try { if (!sr) { sr = new Audio(wav()); sr.loop = true; } sr.currentTime = 0; const p = sr.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
      const end = ok => { clearTimeout(t); srId = ''; srDone = i; sr.pause(); if (ok) { closeSheet(); found(i); } }, t = setTimeout(() => end(false), 12e4); sheet('<div class="fps"><h2>📱 Tu jestem!</h2><p>Ktoś szuka tego telefonu.</p><button class="b pri" id="srOk" style="width:100%">Mam telefon, wyłącz</button></div>'); $('#srOk').onclick = () => end(true); };
    if (web) { const seenSig = async () => { try { const reg = await navigator.serviceWorker.getRegistration(); if (!reg || !reg.getNotifications) return; const L = await reg.getNotifications(), g = L.find(n => n.data && n.data.k === 'ring'); L.forEach(n => n.close()); if (g) found(g.data.i); } catch (e) { } };
      const found = i => { const me = meP(); if (key() && me) { send({ i, k: 'ack', st: 'found', to: [], who: me.id }); toast('Telefon znaleziony, ramka przestaje dzwonić'); } };
      if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.sig === 'ringOn') siren(d.i, found); else if (d.sig === 'ring') found(d.i); else if (d.sig === 'lek') { pages = []; go('meds'); sync(false); } else if (d.sig) { pages = []; openP({ t: 'wiad' }); sync(false); } });
      const q = new URLSearchParams(location.search), g = q.get('sig'); if (g) { history.replaceState(null, '', location.pathname); setTimeout(() => g === 'ring' ? found(q.get('i')) : g === 'lek' ? go('meds') : openP({ t: 'wiad' }), 1500); }
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') seenSig(); }); setTimeout(seenSig, 1800); }
    if (typeof TUTS !== 'undefined') TUTS.p_wiad = [['#wSet', 'Wybierz, czyj to telefon, i włącz powiadomienia. Trzeba to zrobić raz na każdym telefonie.'], ['#wMs', 'Tu są wiadomości napisane przez dzieci na ramce. Odpowiedź pokaże się im na ekranie.'], ['#wBk', 'Na iPhonie podłącz tu aplikację Bark, żeby zgubiony telefon dzwonił głośno, a nie tylko pikał.'], ['#wFp', 'Stuknij osobę, żeby jej telefon zadzwonił.']];
  }
  document.head.insertAdjacentHTML('beforeend', `<style>.sgr{display:flex;align-items:center;padding:7px 0}.sgr span{flex:1;margin:0 10px}.sgr i{flex:none;width:24px;height:24px;border-radius:50%;background:#ffb27d;color:#2a1206;font-style:normal;font-weight:800;text-align:center;line-height:24px}.sgr i.ok{background:#6fdcb4;color:#06231a}.sgr .b{width:auto;flex:none}.wrow{display:flex;padding:12px 0;border-top:1px solid var(--ln)}.wrow:first-of-type{border-top:0}.wrow .av{flex:none}.wrow>div:last-child{flex:1;min-width:0;margin-left:12px}.wrow small{display:block;color:var(--mut)}.wrow p{margin:4px 0;font-size:17px;overflow-wrap:anywhere}.wrow .wrep,.wrep{border-left:3px solid var(--pri);padding-left:10px}.wrow .btns{margin-top:6px}.wst{display:inline-block;font-size:13px;color:var(--mut);margin-right:12px}.wst.ok,.wok{color:#6fdcb4}:root[data-theme=light] .wst.ok,:root[data-theme=light] .wok{color:#17805c}
.wdt{color:var(--tx)!important;font-weight:600}.wrep small{display:block;font-size:13px}.wol{padding-left:20px;line-height:1.7}.wol a{color:#7be6bf}:root[data-theme=light] .wol a{color:#17805c}.fps{text-align:center}.fps .av{margin:0 auto}.fps h2{justify-content:center;margin:12px 0 4px}.fps .btns{margin-top:16px}.wbig{font-size:24px;line-height:1.3;overflow-wrap:anywhere}.wfs{display:flex;flex-wrap:wrap;justify-content:center}.wface{border:2px solid transparent;border-radius:24px;background:none;color:var(--tx);font:inherit;padding:12px 16px;margin:6px;text-align:center}.wface .av{margin:0 auto 8px}.wface b,.wface small{display:block}.wface small{color:var(--mut)}.wface.off .av{opacity:.4}.wface .wdn{display:inline-block;color:#06231a;background:#6fdcb4;border-radius:99px;padding:3px 11px;margin-top:5px;font-weight:700}.wface .wdn.alt{background:#7db8ff}#fr .wface small.wdn{color:#06231a}
.wls{max-height:62vh;overflow:auto;margin-bottom:12px}#fr .wv{display:flex;flex-direction:column;overflow:hidden;padding-bottom:12px}.wtop{display:flex;align-items:stretch;flex:none;height:17vh}.wtx{flex:1;min-width:0;overflow:auto;border-radius:22px;padding:12px 20px;font-size:4.200vh;line-height:1.25;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);overflow-wrap:anywhere;white-space:pre-wrap}.wtx span{opacity:.5}.wtx i{display:inline-block;width:3px;height:1em;vertical-align:-.12em;background:#6fdcb4;margin:0 2px;animation:wBl 1s step-end infinite}@keyframes wBl{50%{opacity:0}}
#fr .wgo{border:0;border-radius:22px;background:linear-gradient(135deg,#7be6bf,#3fb48f);color:#06231a;font:inherit;font-weight:700;font-size:3.800vh;padding:12px 34px;margin-left:12px}#fr .wgo:disabled{opacity:.35}#fr .wgo.big{margin:22px 0 0;font-size:4.200vh;padding:18px 46px}.wq{display:flex;flex:none;margin:10px -4px 4px;overflow:hidden}#fr .wq button{flex:1 1 auto;border:1px solid rgba(255,255,255,.18);border-radius:99px;background:rgba(125,184,255,.14);color:#f4f6fb;font:inherit;font-size:2.300vh;padding:1vh 10px;margin:0 4px;white-space:nowrap}
.wky{display:flex;flex-direction:column;flex:1;min-height:0}.wky>div{display:flex;flex:1;min-height:0;margin-top:8px}#fr .wky button{flex:1 1 0;min-width:0;border:0;border-radius:14px;background:rgba(255,255,255,.12);color:#f4f6fb;font:inherit;font-size:3.900vh;margin:0 4px;padding:0}#fr .wky button:active{background:#6fdcb4;color:#06231a}#fr .wky .ws{flex:1.600 1 0;background:rgba(255,255,255,.22);font-size:3vh}#fr .wky .ws.on{background:#6fdcb4;color:#06231a}.wky.wbot{flex:none;height:9.500vh}#fr .wky .wsp{flex:5 1 0;font-size:2.600vh}.wky.wem{display:grid;grid-template-columns:repeat(10,1fr);grid-gap:8px;margin-top:8px}#fr .wky.wem button{margin:0;font-size:5.500vh}
.wmid{margin:auto;text-align:center;max-width:1300px;color:#f4f6fb}.wmid h1{font-size:6vh;margin:1.500vh 0}.wmid .av{margin:0 auto}.wpv{font-size:3.400vh;margin:0 auto;max-width:1000px;overflow-wrap:anywhere;opacity:.85;max-height:16vh;overflow:hidden}.winf{font-size:2.700vh;color:#c9d2e6;margin:2vh auto 0;max-width:1000px;line-height:1.5}#fr .wface{color:#f4f6fb;font-size:3.400vh;padding:20px 28px;border-width:4px}#fr .wface.on{border-color:#6fdcb4;background:rgba(111,220,180,.16)}#fr .wface small{font-size:2.200vh;color:#c9d2e6}.wmid .btns{justify-content:center;margin-top:3vh}</style>`);
})();
