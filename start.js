'use strict';
/* AS Rodzina / AS Ramka – przewodnik pierwszego uruchomienia (krok po kroku) + parowanie ramki kodem */
const WZ_ZOO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let wz = null, wzT = 0;
const wzPlat = () => window.FRAME ? 'ramka' : N ? 'android' : window.AS_DESK ? 'win' : 'web';
const wzGet = url => N && N.get ? new Promise(r => { const id = ++cbN; CB[id] = (ok, t) => r(ok ? t : ''); N.get(url, id); }) : fetch(url).then(r => r.text()).catch(() => '');

document.head.insertAdjacentHTML('beforeend', `<style>
#wiz{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9000;background:#16171b;color:#f2f2f4;overflow:auto;font:17px/1.5 system-ui,Roboto,sans-serif}
#wiz .wb{max-width:760px;margin:0 auto;padding:28px 22px 60px}
#wiz h1{font-size:30px;margin:6px 0 4px}#wiz .st{color:#7dff8a;font-weight:700;font-size:14px;letter-spacing:.06em;text-transform:uppercase}
#wiz ol{padding-left:24px}#wiz li{margin:10px 0}#wiz b{color:#fff}#wiz .m{color:#a9abb3}
#wiz .bx{background:#24252b;border-radius:18px;padding:16px 18px;margin:14px 0}
#wiz .pr{display:flex;align-items:center;margin:10px 0;background:#24252b;border-radius:16px;padding:12px 14px}#wiz .pr .g{flex:1;margin:0 12px}
#wiz .ok{color:#7dff8a;font-weight:800;font-size:22px}
#wiz button{border:0;border-radius:14px;padding:13px 20px;font:inherit;font-weight:700;background:#34353c;color:#fff;margin:4px 6px 4px 0}
#wiz button.p{background:#22c55e;color:#06210f}#wiz .nav{display:flex;justify-content:space-between;margin-top:24px}
#wiz input{width:100%;box-sizing:border-box;font:inherit;padding:12px 14px;border-radius:12px;border:1px solid #444;background:#111;color:#fff;margin-top:6px}
#wiz .code{font:900 84px/1 monospace;letter-spacing:.12em;color:#7dff8a;text-align:center;margin:22px 0}
#wiz .lnk{word-break:break-all;background:#111;border-radius:10px;padding:8px 10px;font-size:14px;margin:6px 0}
#wiz li,#wiz .lnk,#wiz label,#wiz p{color:#f2f2f4}#wiz p.m,#wiz .m{color:#a9b2c6}#wiz{background:radial-gradient(70% 40% at 0 0,#1b3550,transparent),#0b1020!important}#wiz .wzc{display:block;width:100%;text-align:left;background:#24304f;border:1px solid rgba(255,255,255,.14);padding:18px 20px;margin:12px 0;border-radius:20px}#wiz .wzc b{display:block;font-size:20px}#wiz .wzc span{color:#b9c4dd;font-weight:400;font-size:16px}#wiz label{display:block;margin-top:14px}#wiz kbd{background:#34353c;border-radius:6px;padding:1px 7px;font:inherit;font-weight:700}
</style>`);

// ---- kroki ----
// strona z aplikacją dla iPhone'a: ta, z której aplikacja działa, albo wpisana w Synchronizacji, albo domyślna (w paczce dla innych rodzin jest pusta)
const WEB_HOME = 'https://alanfilipiak.github.io/as-rodzina/';
function webBase() { return !N && !window.AS_DESK && /^https:/.test(location.protocol) ? location.origin + location.pathname.replace(/[^\/]*$/, '') : /^https:\/\/\S+/.test(S.web || '') ? S.web.trim().replace(/[#?].*$/, '').replace(/\/?$/, '/') : WEB_HOME; }
let wzHow = 'new';
function wzPick(h) { wzHow = h; wz.s = wzSteps(); wzGo(1); }
function wzSteps() {
  const p = wzPlat();
  if (p === 'ramka') return ['hi', 'perm', 'pair', 'end'];
  return ['hi', ...(wzHow === 'solo' ? [] : [wzHow === 'join' ? 'join' : 'sheet']), ...(p === 'android' ? ['perm'] : []), 'me', 'end'];
}
function wzOpen(force) { if (!force && (S.url || S.wizDone)) return; if (!S.url && !S.wizDone && S.apGz === undefined) { S.apGz = 0; saveAll(); } wz = { i: 0, s: wzSteps() }; wzR(); clearInterval(wzT); wzT = setInterval(() => { if (wz && /perm|sheet|join/.test(wz.s[wz.i]) && !(document.activeElement && document.activeElement.tagName === 'INPUT')) wzR(); }, 2000); }
function wzClose() { S.wizDone = 1; saveAll(); clearInterval(wzT); wzStopPair(); wz = null; const e = $('#wiz'); if (e) e.remove(); if (typeof render === 'function') try { render(); } catch (x) { } if (window.FRAME && typeof frGo === 'function') frGo('home'); }
function wzGo(d) { const me = $('#wzMe'); if (me) { S.me = me.value.trim() || S.me; const c = $('#wzCity') ? $('#wzCity').value.trim() : ''; if (c && c !== S.city) { S.city = c; S.apGz = /^gi[zż]ycko$/i.test(c) ? 1 : 0; if (typeof frCityPhone === 'function') frCityPhone(c); } saveAll(); } wz.i = Math.max(0, Math.min(wz.s.length - 1, wz.i + d)); if (wz.s[wz.i] === 'pair') wzStartPair(); else wzStopPair(); wzR(); const w = $('#wiz'); if (w) w.scrollTop = 0; }
function wzR() {
  if (!wz) return; let w = $('#wiz'); if (!w) { w = document.createElement('div'); w.id = 'wiz'; document.body.appendChild(w); }
  const k = wz.s[wz.i], n = wz.s.length, last = wz.i === n - 1;
  const body = WZ[k]();
  const nav = `<div class="nav"><div>${wz.i ? '<button onclick="wzGo(-1)">← Wstecz</button>' : '<button onclick="wzClose()">Pomiń</button>'}</div><div>${last ? '<button class="p" onclick="wzClose()">Zaczynamy! ✓</button>' : k === 'hi' && wzPlat() !== 'ramka' ? '' : `<button class="p" onclick="wzGo(1)">${/sheet|join/.test(k) && !S.url ? 'Zrobię to później' : 'Dalej'} →</button>`}</div></div>`;
  const keep = document.activeElement && /^wz(Me|City)$/.test(document.activeElement.id);
  if (keep) return; // nie przerywaj pisania
  w.innerHTML = `<div class="wb"><div class="st">Krok ${wz.i + 1} z ${n}</div>${body}${nav}</div>`;
}
const permRow = (ico, name, why, ok, fn) => `<div class="pr"><span style="font-size:30px">${ico}</span><div class="g"><b>${name}</b><div class="m" style="font-size:14px">${why}</div></div>${ok ? '<span class="ok">✓</span>' : `<button class="p" onclick="${fn}">Zezwól</button>`}</div>`;

function wzSend(u) { if (N && N.share) N.share('AS Rodzina – link', u); else if (navigator.share) navigator.share({ text: u }).catch(() => { }); else { try { navigator.clipboard.writeText(u); toast('Skopiowano link'); } catch (e) { } } }

const WZ = {
  hi() {
    if (wzPlat() === 'ramka') return `<h1>👋 Witaj w AS Ramka</h1><p>Ramka pokazuje kalendarz, pogodę, obowiązki dzieci, zdjęcia i gry. Dane bierze z <b>AS Rodzina</b> na telefonie.</p>
      <div class="bx">⚠️ <b>Najpierw skonfiguruj AS Rodzina na telefonie</b> (przewodnik w aplikacji przeprowadzi Cię przez to). Potem wróć tutaj.</div>
      <p class="m">Ramka musi mieć internet: jeśli nie ma, stuknij <button onclick="N&&N.sysSettings('android.settings.WIFI_SETTINGS')">📶 Wi-Fi</button> i połącz z domową siecią (najlepiej tą bez „5G” w nazwie).</p>`;
    const B = (h, t, d) => `<button class="wzc" onclick="wzPick('${h}')"><b>${t}</b><span>${d}</span></button>`;
    return `<h1>👋 Witaj w AS Rodzina</h1><p>Zdrowie dzieci, leki, wizyty, zakupy, wyjazdy i obowiązki w jednym miejscu. Jak chcesz zacząć?</p>
      ${B('new', 'Zakładam dla mojej rodziny', 'Połączę telefony w domu. Potrzebny komputer i około 10 minut, robi się to raz.')}
      ${B('join', 'Ktoś w domu już ma tę aplikację', 'Dołączę do niego. Zajmie to minutę.')}
      ${B('solo', 'Najpierw się rozejrzę', 'Aplikacja działa od razu na tym jednym urządzeniu. Połączyć można później.')}
      <p class="m">Dane trzymasz u siebie, na własnym koncie Google. Nikt spoza rodziny ich nie widzi.</p>`;
  },
  sheet() {
    if (S.url) return `<h1>✅ Połączono</h1><p>Most działa, a dane będą się synchronizować między telefonami. Możesz iść dalej.</p>`;
    const win = wzPlat() !== 'android';
    return `<h1>🌉 Most dla rodziny</h1><p>Most to Twój własny arkusz Google, przez który telefony wymieniają dane. Instrukcja z obrazkami poprowadzi Cię krok po kroku.</p>
      <div class="bx"><b>1. Na komputerze otwórz plik</b><div class="lnk" style="font-size:19px;font-weight:700">ZACZNIJ-TUTAJ.html</div><div class="m">Jest w paczce, z której masz tę aplikację. Kliknij go dwa razy.</div></div>
      <div class="bx"><b>2. Zrób to, co pokazuje</b><div class="m">Wszystko się klika, a kod kopiuje jeden przycisk.</div></div>
      <div class="bx" style="border:1px solid #ffc46b"><b>⚠️ Google pokaże ostrzeżenie. To normalne.</b><div class="m">Napisze, że „nie zweryfikował tej aplikacji”. Google sprawdza tylko aplikacje zgłoszone publicznie, a to jest Twój własny, prywatny skrypt na Twoim koncie. Kliknij <kbd>Zaawansowane</kbd> i przejdź dalej.</div></div>
      <div class="bx"><b>3. ${win ? 'Na końcu skopiuj konfigurację i wklej ją tutaj' : 'Na końcu zeskanuj kod QR aparatem telefonu'}</b><div class="m">${win ? 'Strona „Most działa” ma na dole przycisk Kopiuj.' : 'Stuknij link, a potem „Połącz aplikację AS Rodzina”. Ten ekran sam zmieni się na „Połączono”.'}</div><button ${win ? 'class="p" ' : ''}onclick="pasteCfg()">📋 Wklej konfigurację</button></div>
      <p class="m">Nie masz teraz komputera? Wybierz „Zrobię to później”. To, co wpiszesz wcześniej, wyśle się samo po połączeniu. Do tego kroku wrócisz przez <kbd>Więcej</kbd> → <kbd>Przewodnik</kbd>.</p>`;
  },
  join() {
    if (S.url) return `<h1>✅ Połączono</h1><p>Jesteś w rodzinie, dane już się pobierają. Możesz iść dalej.</p>`;
    return `<h1>🤝 Dołącz do rodziny</h1><p>Poproś osobę, która ma już aplikację, o jedną z tych rzeczy:</p>
      <div class="bx"><b>Najprościej: link</b><div class="m">Ona wybiera <kbd>Więcej</kbd> → Synchronizacja → <kbd>Wyślij link do drugiego telefonu</kbd>, a Ty otwierasz ten link tutaj.</div></div>
      <div class="bx"><b>Kod QR z komputera</b><div class="m">W arkuszu rodziny: menu <kbd>Rodzina</kbd> → <kbd>Połącz telefon (kod QR)</kbd>. Zeskanuj go aparatem.</div></div>
      <div class="bx"><b>Tekst konfiguracji</b><div class="m">Skopiuj go z wiadomości i wklej:</div><button class="p" onclick="pasteCfg()">📋 Wklej konfigurację</button></div>`;
  },
  perm() {
    if (wzPlat() === 'ramka') {
      return `<h1>🔧 Ustawienia ramki</h1><p>Stuknij po kolei każde „Zezwól”. Po każdym wróć tu przyciskiem ◁ (wstecz).</p>
        ${permRow('🖼️', 'Zdjęcia', 'pokaz zdjęć z pamięci ramki', N && N.canReadPhotos && N.canReadPhotos(), 'N.askPhotos()')}
        ${permRow('🔝', 'Wyświetlanie nad innymi', 'żeby po aktualizacji ramka sama się włączyła – włącz przełącznik przy AS Ramka', N && N.canOverlay && N.canOverlay(), 'N.askOverlay()')}
        ${permRow('⬆️', 'Instalowanie aktualizacji', 'włącz „Zezwalaj z tego źródła”', N && N.canInstall && N.canInstall(), 'N.askInstall()')}
        ${permRow('🏠', 'Ekran główny', 'wybierz <b>AS Ramka</b> jako aplikację ekranu głównego – ramka włączy ją po starcie', N && N.isHome && N.isHome(), "N.sysSettings('android.settings.HOME_SETTINGS')")}
        <p class="m">Jeśli po wybraniu ekranu głównego wyskoczy pytanie „Zawsze / Tylko raz” – wybierz <b>Zawsze</b>.</p>`;
    }
    return `<h1>🔔 Uprawnienia</h1><p>Stuknij po kolei każde „Zezwól”. Gdy telefon zapyta – wybierz <b>Zezwól</b>. Po ustawieniu w ustawieniach telefonu wróć przyciskiem ◁ (wstecz).</p>
      ${permRow('🔔', 'Powiadomienia', 'przypomnienia o lekach, budzik, alarm SOS z ramki', N.hasNotif && N.hasNotif(), 'N.notifPerm()')}
      ${N.sigState ? permRow('💬', 'Wiadomości z ramki i szukanie telefonu', 'dzieci piszą na ramce, a zgubiony telefon dzwoni nawet wyciszony – zezwól na pracę w tle', S.sigOn && JSON.parse(N.sigState()).bat, 'sygOn()') : ''}
      ${permRow('📅', 'Kalendarz', 'wizyty lekarskie zapisują się w Twoim Kalendarzu Google', N.calHasPerm && N.calHasPerm(), 'N.calReqPerm()')}
      ${permRow('⬆️', 'Instalowanie aktualizacji', 'nowe wersje instalują się jednym stuknięciem – włącz „Zezwalaj z tego źródła”', N.canInstall && N.canInstall(), 'N.askInstall()')}`;
  },
  me() {
    return `<h1>🙂 Kilka słów o Tobie</h1><label>Twoje imię<input id="wzMe" value="${esc(S.me || '')}" placeholder="np. Ania"></label><p class="m">Pokaże się przy rzeczach, które dodasz, np. na liście zakupów.</p>
      <label>Miejscowość<input id="wzCity" value="${esc(S.city || '')}" placeholder="np. Olsztyn"></label><p class="m">Potrzebna do pogody na ramce. Możesz zostawić puste.</p>`;
  },
  pair() {
    if (S.url) return `<h1>✅ Ramka połączona</h1><p>Dane z telefonu już płyną. Możesz iść dalej.</p>`;
    return `<h1>📺 Połącz z telefonem</h1><p>Na telefonie z AS Rodzina wybierz: <kbd>Więcej</kbd> → <kbd>📺 Połącz ramkę</kbd> i wpisz ten kod:</p>
      <div class="code">${wzCode || '…'}</div><p class="m" style="text-align:center">Czekam na telefon… (kod ważny 15 minut, potem pojawi się nowy)</p>
      <p class="m">Brak internetu? <button onclick="N&&N.sysSettings('android.settings.WIFI_SETTINGS')">📶 Wi-Fi</button></p>`;
  },
  end() {
    const p = wzPlat();
    if (p === 'ramka') return `<h1>🎉 Gotowe!</h1><ul><li>Kalendarze, zdjęcia z Dysku, SOS i resztę ustawisz z telefonu: kafelek <kbd>🖼️ Ramka w domu</kbd> na głównym ekranie AS Rodzina.</li><li>Aktualizacje ramka sprawdza sama (<kbd>Opcje</kbd> → <kbd>Sprawdź aktualizację</kbd>).</li></ul>`;
    return `<h1>🎉 Gotowe!</h1><p>Zacznij od dodania domowników. Wystarczą imię i data urodzenia.</p><button class="p" onclick="wzClose();editChild()">＋ Dodaj pierwszą osobę</button>
      <div class="bx"><ul style="padding-left:20px;margin:0"><li><b>Lupka na górze</b> znajdzie każdą funkcję. Wpisz np. „lek” albo „śmieci”.</li>${S.url ? '<li><b>Drugi telefon:</b> <kbd>Więcej</kbd> → Synchronizacja → <kbd>Wyślij link do drugiego telefonu</kbd>.</li>' : '<li><b>Połączenie z rodziną</b> dokończysz w <kbd>Więcej</kbd> → <kbd>Przewodnik</kbd>.</li>'}<li><b>Ekran na ścianę:</b> zainstaluj AS Ramka na starym tablecie. Pokaże kod, który wpiszesz w <kbd>Więcej</kbd> → <kbd>Połącz ramkę</kbd>.</li><li><b>Samouczek</b> włączysz w <kbd>Więcej</kbd> → Samouczek. Objaśnia każde miejsce na ekranie.</li></ul></div>`;
  }
};

// ---- parowanie ramki (kod 6 znaków, przez ntfy.sh) ----
let wzCode = '', wzPT = 0, wzPS = 0;
const wzTopic = c => 'asrodzina-para-' + c.toLowerCase();
function wzStartPair() {
  if (S.url) return; wzStopPair();
  wzCode = Array.from({ length: 6 }, () => WZ_ZOO[Math.floor(Math.random() * WZ_ZOO.length)]).join(''); wzPS = Date.now();
  wzPT = setInterval(async () => {
    if (Date.now() - wzPS > 15 * 6e4) { wzStartPair(); wzR(); return; }
    const t = await wzGet('https://ntfy.sh/' + wzTopic(wzCode) + '/json?poll=1&since=15m');
    (t || '').split('\n').forEach(l => { try { const e = JSON.parse(l), m = e.event === 'message' && JSON.parse(e.message); if (m && m.u && m.k && !S.url) { wzStopPair(); applyCfg(m.u, m.k, 'Ramka'); S.me = 'Ramka'; saveAll(); toast('Połączono z telefonem ✓'); setTimeout(() => wzR(), 800); } } catch (x) { } });
  }, 3000);
}
function wzStopPair() { clearInterval(wzPT); wzPT = 0; }
// telefon: wpisz kod z ramki
function frPair() {
  if (!S.url || !S.key) return toast('Najpierw połącz ten telefon z arkuszem');
  sheet(`<h2>📺 Połącz ramkę</h2><p class="mut">Na ramce (AS Ramka) widać 6-znakowy kod. Wpisz go tutaj.</p><label>Kod z ramki<input id="frPc" maxlength="6" style="text-transform:uppercase;font-size:28px;letter-spacing:.15em" autocomplete="off"></label><div class="btns"><button class="b pri" onclick="frPairGo()">Połącz</button></div>`);
  setTimeout(() => { const e = $('#frPc'); if (e) e.focus(); }, 200);
}
async function frPairGo() {
  const c = ($('#frPc').value || '').trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) return toast('Kod ma 6 znaków');
  const body = JSON.stringify({ u: S.url, k: S.key });
  try {
    if (N) await new Promise(r => { const id = ++cbN; CB[id] = () => r(); N.post('https://ntfy.sh/' + wzTopic(c), body, id); });
    else await fetch('https://ntfy.sh/' + wzTopic(c), { method: 'POST', body });
    closeSheet(); toast('Wysłano – ramka połączy się za kilka sekund');
  } catch (e) { toast('Nie udało się wysłać – sprawdź internet'); }
}

// wejście do przewodnika z „Więcej” i do parowania ze strony Ramki
if (typeof vMore === 'function') { const vm3 = vMore; vMore = function () { return `<div class="card"><h2>🧭 Przewodnik</h2><p class="mut">Konfiguracja krok po kroku: arkusz rodziny, uprawnienia, ramka.</p><div class="btns"><button class="b" onclick="wzOpen(true)">Otwórz przewodnik</button>${window.FRAME ? '' : '<button class="b" onclick="frPair()">📺 Połącz ramkę</button>'}</div></div>` + vm3(); }; }
if (typeof PAGES !== 'undefined' && PAGES.ramka) { const r0 = PAGES.ramka.r; PAGES.ramka.r = () => `<div class="card"><h2>📺 Nowa ramka?</h2><p class="mut">Na ramce pojawi się kod – wpisz go tutaj.</p><div class="btns"><button class="b pri" onclick="frPair()">📺 Połącz ramkę</button></div></div>` + r0(); }
setTimeout(() => wzOpen(false), 600);
if (window.FRAME && window.ssShow) { const s1 = window.ssShow; window.ssShow = f => { if ($('#wiz')) return; s1(f); }; }
