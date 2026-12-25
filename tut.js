'use strict';
/* Samouczek – chmurki z podświetleniem na każdym ekranie (włączany checkboxem w Więcej / Opcjach ramki) */
const TUTS = {
  // ---- telefon / komputer ----
  p_person: [['.zgh', 'Ramka wokół zdjęcia i napis mówią, czy jest zgłoszona choroba, gorączka albo objaw.'],
    ['.g2', 'Ostatnia temperatura z wykresem i najbliższy lek. Przyciskami „Pomiar” i „Podaj” zapiszesz nowy wpis.'],
    ['.g3', 'Codzienne sprawy tej osoby: rzeczy do zrobienia, obowiązki, marzenia, treningi, lekcje i zajęcia.'],
    ['.gmed > summary', 'Sprawy medyczne są zwinięte. Dotknij, żeby zobaczyć objawy, wizyty, przebieg, raport i wypróżnienia.']],
  p_treningi: [['.card.warm', 'Ile ruchu było w tym tygodniu. Możesz ustawić cel i dodać trening ręcznie.']],
  dash: [['.hero', 'Powitanie i najważniejsze na dziś: kto choruje, jakie leki trzeba podać i kiedy.'],
    ['.bn', 'Duże kafle: ostatnia temperatura z wykresem, następny lek z odliczaniem i przyciskiem „Podano”, a pod nimi zakupy i polecenia głosowe.'],
    ['#secs', 'Kafelki prowadzą do wszystkich części aplikacji: zdrowie, zakupy, dokumenty, wydatki, jadłospis, zajęcia, ramka…'],
    ['.secs .b.sm, button[onclick*="tilesDlg"]', 'Tu ustawisz, które kafelki widać i w jakiej kolejności. Kafelek możesz też przytrzymać i przeciągnąć.'],
    ['#people', 'Domownicy. Dotknij osobę, żeby zobaczyć jej zdrowie, plan lekcji, obowiązki i punkty. ＋ dodaje nową osobę.'],
    ['#nav', 'Dolny pasek: Pulpit, Zdrowie, Zakupy, Wyjazdy (pakowanie) i Więcej (ustawienia).'],
    ['#sync, .sync, header .dot, header i', 'Kropka synchronizacji: zielona – dane wysłane do arkusza rodziny, szara – brak połączenia.']],
  kids: [['.sec', 'Zdrowie wybranej osoby – profil zmieniasz na górze ekranu.'],
    ['.addm', 'Dodaj pomiar: temperatura, waga, wzrost, ciśnienie…'],
    ['.hub', 'Leki i kursy (np. antybiotyk), przebieg choroby, apteczka, objawy, wizyty, szczepienia.'],
    ['.card.vit', 'Ostatnie pomiary. Dotknij, żeby zobaczyć wykres.'],
    ['.btns', 'Karta ICE (dane na wypadek nagłego wypadku), raport dla lekarza w PDF i przebieg leczenia.']],
  meds: [['.b.pri', '„Podaj lek” – wybierz lek z apteczki, aplikacja przeliczy dawkę na kilogramy i zapamięta godzinę.'],
    ['.chips', 'Historia podań: ostatnie 24 godziny, tydzień, miesiąc.']],
  shop: [['.addbar', 'Wpisz produkt, ilość i sklep, potem ＋. 🎤 – dopisz głosem.'],
    ['.chips', 'Filtr kategorii i sklepów – pokaż tylko to, co kupujesz w danym miejscu.'],
    ['.shoplist', 'Lista wspólna dla całej rodziny. Dotknij produkt, gdy jest w koszyku – odhaczy się u wszystkich.']],
  pack: [['#main .card', 'Listy na wyjazdy: dla każdej osoby osobno, z gotowymi szablonami. Odhaczasz, co już spakowane.']],
  more: [['#main .card', 'Ustawienia: Twoje imię, połączenie z arkuszem rodziny, motyw, przypomnienia.'],
    ['button[onclick*="wzOpen"]', 'Przewodnik – konfiguracja krok po kroku (arkusz, uprawnienia, ramka).'],
    ['button[onclick*="frPair"]', 'Połącz ramkę: wpisz kod, który pokazuje ramka.'],
    ['#tutChk', 'Ten przełącznik włącza i wyłącza samouczek.']],
  p_kidp: [['.phead', 'Zdjęcie, punkty ⭐ i seria dni z rzędu. „Zmień zdjęcie” ustawia awatar widoczny też na ramce.'],
    ['.pbox', 'Zadania na dziś – dziecko odhacza je samo na ramce i zbiera punkty.'],
    ['.lgrid', 'Plan lekcji z godzinami i zajęciami po lekcjach. ✎ – edycja w prostej tabelce.'],
    ['.wish', 'Lista marzeń i nagrody, które dziecko może „kupić” za punkty.']],
  p_ramka: [['#main .card', 'Ramka w domu: stąd sterujesz ramką – wygaszacz, kalendarze, zdjęcia z Dysku, karteczki, odliczania, wywóz śmieci, Wi-Fi dla gości, SOS.'],
    ['button[onclick*="frCmd"]', 'Zdalne polecenia: włącz wygaszacz, wyłącz ekran, wróć na start, odśwież.'],
    ['#wfS', 'Wi-Fi dla gości – wybierz sieć z listy i wpisz hasło; ramka pokaże kod QR.']],
  p_acts: [['#main .card', 'Zajęcia dzieci: basen, taniec, angielski… z dniami i godzinami. Pokazują się na ramce i w planie lekcji.']],
  // ---- ramka ----
  f_home: [['.wxk', 'Pogoda – miejscowość ustawisz w Opcjach.'],
    ['.rcbigt', 'Przepiśnik – przepisy i gotowanie krok po kroku.'],
    ['.dots', 'Dwa pulpity: przesuń palcem w lewo, żeby zobaczyć pozostałe funkcje ramki. Przycisk „Ułóż” wybiera, co jest na pierwszym. W prawo wracasz.'],
    ['.clkk', 'Zegar, data i odliczania: urodziny, Wigilia (w Adwencie), Pascha (w Wielkim Poście) i Twoje własne.'],
    ['.fmode', '„Tryb ramki” – od razu pokaz zdjęć z dużym zegarem.'],
    ['.calk', 'Kalendarz Google: dziś, jutro i kolejne dni. Wydarzenie dodasz po wejściu na stronę osoby (z PIN-em).'],
    ['.pplk', 'Domownicy – dotknij dziecka: zadania, punkty, plan lekcji, marzenia. 👑 to bohater tygodnia.'],
    ['button[onclick="frRodzina()"]', 'Pełna aplikacja AS Rodzina: zdrowie, leki, wyjazdy.'],
    ['button[onclick="frGo(\'qshop\')"]', 'Zakupy – szybkie dopisywanie i odhaczanie, ta sama lista co w telefonach.'],
    ['button[onclick="frGo(\'plan\')"]', 'Obowiązki dzieci – odhaczają i zbierają punkty ⭐.'],
    ['button[onclick="frGames()"]', 'Gry i nauka: Memory, koło losowania, warcaby, czytanie, pisanie, matematyka, malowanie.'],
    ['button[onclick="frGo(\'dom\')"]', 'Dom: światła i urządzenia Smart Life.'],
    ['.q4', 'SOS (alarm do rodziców), Czas (minutnik, stoper, budzik), Pomoc (pierwsza pomoc dla dzieci), Opcje.'],
    ['#frTop', '🌙 lampka nocna i 📶 kod QR z Wi-Fi dla gości.']],
  f_nmenu: [['.nk-menu', 'Nauka: czytanie, pisanie po śladzie, dodawanie, odejmowanie (wybierasz zakres), mnożenie i dzielenie.'],
    ['.nk-menu + p', '⏱️ Uciekający czas – każda dobra odpowiedź dodaje sekundy, zła zabiera. Każde dziecko ma swoje rekordy.']],
  f_opts: [['.opt', 'Kalendarze Google – zaznacz, które pokazywać. Wydarzenia z wybranymi słowami możesz ukryć.'],
    ['#frCity', 'Miejscowość do pogody.'],
    ['#frUpd', 'Folder z aktualizacjami. „Sprawdź aktualizację” pobierze nową wersję.'],
    ['#tutChk', 'Ten przełącznik włącza i wyłącza samouczek.']]
};
document.head.insertAdjacentHTML('beforeend', `<style>
.tutov{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9500}
.tutdim{position:fixed;background:#000b}
.tuthole{position:fixed;border-radius:14px;box-shadow:0 0 0 3px #7dff8a,0 0 24px #7dff8a88;pointer-events:none;animation:tutP 1.4s infinite}
@keyframes tutP{50%{box-shadow:0 0 0 6px #7dff8a,0 0 36px #7dff8acc}}
.tutbub{position:fixed;left:50%;transform:translateX(-50%);width:min(92vw,560px);background:#24252b;color:#f2f2f4;border-radius:18px;padding:16px 18px;font-size:17px;line-height:1.45;box-shadow:0 10px 40px #000a}
html.ramka .tutbub{font-size:24px;width:min(80vw,760px)}
.tutbub .r{display:flex;align-items:center;margin-top:12px}.tutbub .r span{flex:1;color:#a9abb3;font-size:14px}
.tutbub button{border:0;border-radius:12px;padding:10px 16px;font:inherit;font-size:16px;font-weight:700;margin-left:8px;background:#34353c;color:#fff}.tutbub button.p{background:#22c55e;color:#06210f}
</style>`);
let tutS = null, tutLast = '';
function tutKey() { if (window.FRAME) return typeof frView !== 'undefined' && frView ? 'f_' + frView : 'f_home'; const P = typeof pages !== 'undefined' && pages.length ? pages[pages.length - 1] : null; return P ? 'p_' + P.t : tab; }
function tutMaybe() {
  if (!S.tutOn || tutS || $('#wiz') || $('#sheet.on, #ov.on')) return; const k = tutKey(); S.tut = S.tut || {};
  if (!TUTS[k] || S.tut[k]) return;
  const st = TUTS[k].filter(x => { const e = document.querySelector(x[0]); return e && e.getBoundingClientRect().height > 0; }); if (!st.length) return;
  tutS = { k, i: 0, st }; tutShow();
}
function tutShow() {
  document.querySelectorAll('.tutov').forEach(x => x.remove()); if (!tutS) return;
  const s = tutS.st[tutS.i], el = document.querySelector(s[0]); if (!el) return tutNext();
  try { el.scrollIntoView({ block: 'center' }); } catch (e) { }
  setTimeout(() => {
    if (!tutS) return; const r = el.getBoundingClientRect(), pad = 6, vh = innerHeight, vw = innerWidth;
    const L = Math.max(0, r.left - pad), T = Math.max(0, r.top - pad), W = Math.min(vw - L, r.width + 2 * pad), H = Math.min(r.height, vh * .6) + 2 * pad, below = r.top + r.height / 2 < vh / 2;
    const dim = (l, t, w, h) => `<div class="tutdim" style="left:${l}px;top:${t}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px"></div>`;
    const ov = document.createElement('div'); ov.className = 'tutov';
    ov.innerHTML = dim(0, 0, vw, T) + dim(0, T + H, vw, vh - T - H) + dim(0, T, L, H) + dim(L + W, T, vw - L - W, H) + `<div class="tuthole" style="left:${L}px;top:${T}px;width:${W}px;height:${H}px"></div>
      <div class="tutbub" style="${below ? 'top:' + Math.min(vh - 200, T + H + 14) : 'bottom:' + Math.min(vh - 200, vh - T + 14)}px">💡 ${esc(s[1])}<div class="r"><span>${tutS.i + 1} / ${tutS.st.length}</span><button onclick="tutOff()">Wyłącz samouczek</button><button class="p" onclick="tutNext()">${tutS.i < tutS.st.length - 1 ? 'Dalej ›' : 'Rozumiem ✓'}</button></div></div>`;
    ov.addEventListener('click', e => { if (e.target.classList.contains('tutdim')) tutNext(); });
    document.body.appendChild(ov);
  }, 260);
}
function tutNext() { if (!tutS) return; tutS.i++; if (tutS.i >= tutS.st.length) tutEnd(); else tutShow(); }
function tutEnd() { if (tutS) { S.tut = Object.assign({}, S.tut, { [tutS.k]: 1 }); saveAll(); } tutS = null; document.querySelectorAll('.tutov').forEach(x => x.remove()); }
function tutOff() { S.tutOn = 0; saveAll(); tutS = null; document.querySelectorAll('.tutov').forEach(x => x.remove()); const c = $('#tutChk input'); if (c) c.checked = false; toast('Samouczek wyłączony – włączysz go w ' + (window.FRAME ? 'Opcjach ramki' : 'Więcej') + '.'); }
function tutSet(on) { S.tutOn = on ? 1 : 0; S.tut = {}; saveAll(); if (on) { toast('Samouczek włączony – na każdym ekranie pokażę, co gdzie jest.'); setTimeout(tutMaybe, 400); } else tutOff(); }
const tutBox = () => `<label id="tutChk" style="display:flex;align-items:center;font-size:${window.FRAME ? 22 : 16}px;padding:6px 0"><input type="checkbox" ${S.tutOn ? 'checked' : ''} onchange="tutSet(this.checked)" style="width:26px;height:26px;margin-right:10px"> 🎓 <b style="margin:0 6px">Samouczek</b> <span class="mut">– chmurki z objaśnieniem na każdym ekranie</span></label>`;
// podpięcie: telefon
if (!window.FRAME) {
  if (typeof vMore === 'function') { const v0 = vMore; vMore = function () { return `<div class="card">${tutBox()}</div>` + v0(); }; }
  if (typeof render === 'function') { const r0 = render; render = function () { const x = r0.apply(this, arguments); if (tutS && tutS.k !== tutKey()) tutEnd(); setTimeout(tutMaybe, 500); return x; }; }
} else {
  const f0 = window.frRender; window.frRender = function () { const x = f0.apply(this, arguments);
    if (frView === 'opts') { const w = $('#fr .vw'); if (w && !$('#tutChk')) w.insertAdjacentHTML('afterbegin', `<div class="opt">${tutBox()}</div>`); }
    if (tutS && tutS.k !== tutKey()) tutEnd(); setTimeout(tutMaybe, 500); return x; };
}
// nowy użytkownik: po przewodniku samouczek włącza się sam
if (typeof wzClose === 'function') { const z0 = wzClose; wzClose = function () { const fresh = !S.wizDone && S.tutOn == null; z0.apply(this, arguments); if (fresh) { S.tutOn = 1; S.tut = {}; saveAll(); setTimeout(tutMaybe, 800); } }; }
setTimeout(tutMaybe, 1500);
