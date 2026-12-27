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
#wiz kbd{background:#34353c;border-radius:6px;padding:1px 7px;font:inherit;font-weight:700}
</style>`);

// ---- kroki ----
function wzSteps() {
  const p = wzPlat();
  if (p === 'ramka') return ['hi', 'perm', 'pair', 'end'];
  return ['hi', 'acc', 'sheet', ...(p === 'android' ? ['perm'] : []), 'me', 'end'];
}
function wzOpen(force) { if (!force && (S.url || S.wizDone)) return; wz = { i: 0, s: wzSteps() }; wzR(); clearInterval(wzT); wzT = setInterval(() => { if (wz && /perm|sheet/.test(wz.s[wz.i])) wzR(); }, 2000); }
function wzClose() { S.wizDone = 1; saveAll(); clearInterval(wzT); wzStopPair(); wz = null; const e = $('#wiz'); if (e) e.remove(); if (typeof render === 'function') try { render(); } catch (x) { } if (window.FRAME && typeof frGo === 'function') frGo('home'); }
function wzGo(d) { const me = $('#wzMe'); if (me) { S.me = me.value.trim() || S.me; saveAll(); } wz.i = Math.max(0, Math.min(wz.s.length - 1, wz.i + d)); if (wz.s[wz.i] === 'pair') wzStartPair(); else wzStopPair(); wzR(); const w = $('#wiz'); if (w) w.scrollTop = 0; }
function wzR() {
  if (!wz) return; let w = $('#wiz'); if (!w) { w = document.createElement('div'); w.id = 'wiz'; document.body.appendChild(w); }
  const k = wz.s[wz.i], n = wz.s.length, last = wz.i === n - 1;
  const body = WZ[k]();
  const nav = `<div class="nav"><div>${wz.i ? '<button onclick="wzGo(-1)">← Wstecz</button>' : '<button onclick="wzClose()">Pomiń</button>'}</div><div>${last ? '<button class="p" onclick="wzClose()">Zaczynamy! ✓</button>' : '<button class="p" onclick="wzGo(1)">Dalej →</button>'}</div></div>`;
  const keep = document.activeElement && document.activeElement.id === 'wzMe';
  if (keep) return; // nie przerywaj pisania
  w.innerHTML = `<div class="wb"><div class="st">Krok ${wz.i + 1} z ${n}</div>${body}${nav}</div>`;
}
const permRow = (ico, name, why, ok, fn) => `<div class="pr"><span style="font-size:30px">${ico}</span><div class="g"><b>${name}</b><div class="m" style="font-size:14px">${why}</div></div>${ok ? '<span class="ok">✓</span>' : `<button class="p" onclick="${fn}">Zezwól</button>`}</div>`;

// link do szablonu arkusza: plik „AS Rodzina – szablon” w publicznym folderze z aktualizacjami
let wzTpl = '';
async function wzFindTpl() {
  if (wzTpl) return; const m = String(S.updLink || UPD_LINK).match(/folders\/([\w-]{10,})|[?&]id=([\w-]{10,})/); if (!m) return;
  const t = await wzGet('https://drive.google.com/embeddedfolderview?id=' + (m[1] || m[2]));
  const re = /id="entry-([\w-]{15,})"[\s\S]*?flip-entry-title">([^<]+)</g; let x;
  while ((x = re.exec(t || ''))) if (/szablon/i.test(x[2]) && /rodzin/i.test(x[2])) { wzTpl = 'https://docs.google.com/spreadsheets/d/' + x[1] + '/copy'; wzR(); return; }
}
function wzSend(u) { if (N && N.share) N.share('AS Rodzina – link', u); else if (navigator.share) navigator.share({ text: u }).catch(() => { }); else { try { navigator.clipboard.writeText(u); toast('Skopiowano link'); } catch (e) { } } }

const WZ = {
  hi() {
    if (wzPlat() === 'ramka') return `<h1>👋 Witaj w AS Ramka</h1><p>Ramka pokazuje kalendarz, pogodę, obowiązki dzieci, zdjęcia i gry. Dane bierze z <b>AS Rodzina</b> na telefonie.</p>
      <div class="bx">⚠️ <b>Najpierw skonfiguruj AS Rodzina na telefonie</b> (przewodnik w aplikacji przeprowadzi Cię przez to). Potem wróć tutaj.</div>
      <p class="m">Ramka musi mieć internet: jeśli nie ma, stuknij <button onclick="N&&N.sysSettings('android.settings.WIFI_SETTINGS')">📶 Wi-Fi</button> i połącz z domową siecią (najlepiej tą bez „5G” w nazwie).</p>`;
    return `<h1>👋 Witaj w AS Rodzina</h1><p>Aplikacja dla całej rodziny: zdrowie dzieci, leki, wizyty, zakupy, wyjazdy, obowiązki. Dane obu rodziców synchronizują się przez <b>Twój własny arkusz Google</b> – nikt inny ich nie widzi.</p>
      <div class="bx"><b>Co będzie potrzebne (ok. 15 minut, robi się raz):</b><ol><li>Konto Google (Gmail).</li><li><b>Komputer</b> z przeglądarką Chrome – tylko do jednego kroku z arkuszem.</li><li>Ten telefon.</li></ol></div>
      <p class="m">Masz już arkusz (np. drugi rodzic go założył)? Przejdź dalej do kroku z arkuszem i wybierz „Mam już arkusz”.</p>`;
  },
  acc() {
    return `<h1>🔑 Konto Google</h1><p>Arkusz rodziny będzie na Twoim koncie Google. Jeśli masz Gmaila – masz konto, przejdź dalej.</p>
      <div class="bx"><b>Nie masz konta?</b><ol><li>Na komputerze wejdź na <b>accounts.google.com/signup</b>.</li><li>Wpisz imię, nazwisko, datę urodzenia.</li><li>Wybierz adres Gmail i hasło – <b>zapisz je na kartce</b>.</li><li>Podaj numer telefonu do odzyskiwania konta.</li></ol></div>
      <p>Na komputerze <b>zaloguj się</b> tym kontem w Chrome (prawy górny róg na google.pl → „Zaloguj się”).</p>`;
  },
  sheet() {
    wzFindTpl();
    const tpl = wzTpl || (S.updLink || UPD_LINK), done = !!S.url;
    if (done) return `<h1>✅ Połączono z arkuszem</h1><p>Aplikacja jest połączona z arkuszem rodziny. Możesz iść dalej.</p><p class="m">Adres: ${esc(S.url.slice(0, 60))}…</p>`;
    return `<h1>📄 Arkusz rodziny (na komputerze)</h1>
      <div class="bx"><b>1. Otwórz ten link na komputerze</b> – najprościej wyślij go sobie e-mailem:<div class="lnk">${esc(tpl)}</div><button class="p" onclick="wzSend('${esc(tpl)}')">📧 Wyślij link</button>
      ${wzTpl ? '' : '<div class="m" style="font-size:14px">W folderze otwórz plik <b>AS Rodzina – szablon</b>, potem menu <kbd>Plik</kbd> → <kbd>Utwórz kopię</kbd>.</div>'}</div>
      <ol start="2">
      <li>Kliknij <kbd>Utwórz kopię</kbd>. Otworzy się Twój własny arkusz.</li>
      <li>W arkuszu kliknij menu <kbd>Rozszerzenia</kbd> → <kbd>Apps Script</kbd>. Otworzy się nowa karta z kodem – nic w nim nie zmieniaj.</li>
      <li>Po prawej u góry niebieski przycisk <kbd>Wdróż</kbd> → <kbd>Nowe wdrożenie</kbd>.</li>
      <li>Przy „Wybierz typ” kliknij koło zębate ⚙ → <kbd>Aplikacja internetowa</kbd>.</li>
      <li>Ustaw: <b>Wykonaj jako: Ja</b>, <b>Kto ma dostęp: Każdy</b> → <kbd>Wdróż</kbd>.</li>
      <li>Kliknij <kbd>Autoryzuj dostęp</kbd> → wybierz swoje konto. Pojawi się ostrzeżenie „Google nie zweryfikował tej aplikacji” – to normalne, to Twój własny skrypt: kliknij <kbd>Zaawansowane</kbd> → <kbd>Przejdź do … (niebezpieczne)</kbd> → <kbd>Zezwól</kbd>.</li>
      <li>Kliknij <kbd>Gotowe</kbd> i zamknij kartę z kodem.</li>
      <li>Wróć do karty z arkuszem i odśwież stronę (klawisz <kbd>F5</kbd>). Po ok. 10 sekundach przy menu pojawi się <kbd>Rodzina</kbd>.</li>
      <li><kbd>Rodzina</kbd> → <kbd>📱 Połącz telefon (kod QR)</kbd>. Za pierwszym razem znów zezwól (jak w kroku 7) i wybierz menu jeszcze raz.</li>
      <li><b>Aparatem tego telefonu</b> zeskanuj kod z ekranu komputera, stuknij link, potem <kbd>Otwórz aplikację AS Rodzina</kbd>.</li></ol>
      <div class="bx">Gdy się uda, ten ekran sam zmieni się na „Połączono”.<br><button onclick="pasteCfg()">📋 Wklej konfigurację</button><span class="m" style="font-size:14px">– gdy skanowanie nie działa (tekst z okienka „Nie działa?” w arkuszu).</span></div>
      <p class="m">Masz już arkusz założony przez drugiego rodzica? Niech on otworzy arkusz i wybierze <kbd>Rodzina</kbd> → <kbd>📱 Połącz telefon</kbd>, a Ty zeskanuj kod.</p>`;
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
    return `<h1>🙂 Kim jesteś?</h1><p>Twoje imię pokaże się przy rzeczach, które dodasz (np. na liście zakupów).</p><input id="wzMe" value="${esc(S.me || '')}" placeholder="np. Jacek">
      <div class="bx"><b>Domownicy</b> – dzieci (i dorosłych) dodasz na pierwszym ekranie przyciskiem <kbd>＋</kbd>. Wystarczy imię i data urodzenia, resztę uzupełnisz później.</div>`;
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
    return `<h1>🎉 Gotowe!</h1><ul>
      <li><b>Drugi telefon</b> (np. żony): zainstaluj na nim aplikację, a w arkuszu znów wybierz <kbd>Rodzina</kbd> → <kbd>📱 Połącz telefon</kbd>. Na iPhonie kod QR otworzy wersję w Safari.</li>
      <li><b>Ramka</b>: zainstaluj na niej AS Ramka – pokaże kod, który wpiszesz tutaj w <kbd>Więcej</kbd> → <kbd>📺 Połącz ramkę</kbd>.</li>
      <li><b>Aktualizacje</b> przychodzą same – gdy będzie nowa wersja, na górze pojawi się zielony pasek „Dostępna wersja”.</li>
      <li>Ten przewodnik otworzysz ponownie w <kbd>Więcej</kbd> → <kbd>🧭 Przewodnik</kbd>.</li></ul>`;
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
