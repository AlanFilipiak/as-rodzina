'use strict';
/* „Co nowego” – pokazuje się raz po aktualizacji; dostępne też w Więcej / Opcjach ramki.
   Nowy wpis dodawaj NA GÓRZE z kolejnym n. Pozycje: [tekst, 'r' = tylko ramka | 't' = tylko telefon/komputer | '' = wszędzie] */
const NEWS = [
  { n: 101, d: '2027-01-01', v: '1.9.143', it: [['🌌 W grach na ramce jest Nocne niebo: prawdziwe gwiazdy, planety i Księżyc nad domem o tej godzinie. Niebo przesuwa się palcem.', 'r'], ['✨ Przycisk „Pokaż nazwy” rysuje gwiazdozbiory i podpisuje planety. Po dotknięciu widać krótki opis, a w „Zagadce” dzieci szukają gwiazdozbiorów same.', 'r']] },
  { n: 100, d: '2026-12-31', v: '1.9.142', it: [['🎟️ Bon z Kauflandu pokazuje teraz przy kasie duży kod do zeskanowania, a obok jest zdjęcie samego kodu i całego bonu do powiększenia.', ''], ['📅 Przy bonie widać dzień wydania i termin ważności osobno. Zapisany wcześniej bon uzupełni się sam ze zdjęcia.', '']] },
  { n: 99, d: '2026-12-31', v: '1.9.141', it: [['🔍 Na górze jest lupka. Wpisz, czego szukasz, np. „śmieci” albo „jak dodać lek”, a aplikacja otworzy właściwe miejsce.', ''], ['🏠 Kafelki na pulpicie są w czterech folderach: Zdrowie, Dzieci, Dom i Ramka. Jadłospis, Przepiśnik, Spiżarnia, Ulotki i Bony są w Domu.', ''], ['🗑️ Śmieci mają własny ekran w folderze Dom. Widać tam najbliższe wywozy, a daty możesz wpisać tak, jak są w harmonogramie. Na ramce pokazują się jak dotąd.', '']] },
  { n: 98, d: '2026-12-31', v: '1.9.140', it: [['🎟️ Bony z Kauflandu za Kartę Dużej Rodziny zeskanujesz teraz w Zakupach. Aplikacja zapisze kod, a wartość i datę spróbuje odczytać ze zdjęcia.', ''], ['🛒 Gdy jesteś w sklepie, z którego masz bony, zobaczysz przypomnienie, a po odhaczeniu ostatniej rzeczy okno „Idziesz do kasy?”.', ''], ['✓ Wykorzystany bon odhaczasz jednym przyciskiem. Zeskanowany drugi raz nie wejdzie już na listę.', ''], ['🔔 Po odhaczeniu zakupów w widżecie przyjdzie powiadomienie o czekających bonach.', 't']] },
  { n: 97, d: '2026-12-31', v: '1.9.139', it: [['🗺️ Mapka radarowa na ramce ma własny podkład z miastami, jeziorami i granicami, więc napisy „API KEY REQUIRED” zniknęły.', 'r'], ['🌧️ Napis pod mapką zgadza się teraz z radarem: gdy deszcz jest w pobliżu, widać ile kilometrów stąd i z której strony.', 'r']] },
  { n: 96, d: '2026-12-30', v: '1.9.138', it: [['🌦️ Kafel pogody na ramce ma teraz mapkę radarową, fazę księżyca oraz temperatury i zachmurzenie na 7 dni.', 'r'], ['📊 Po stuknięciu w pogodę otwiera się pełny ekran: wiatr, ciśnienie, wilgotność, opady, jakość powietrza, wykres na 48 godzin i prognoza dzień po dniu.', 'r'], ['🌐 Z ekranu pogody otworzysz też strony InfoMeteo i Pogoda & Radar, bez wychodzenia z ramki.', 'r'], ['💊 Pasek leków jest na górze ramki i zawsze pokazuje dzień następnej dawki, także gdy jest za dwa tygodnie.', 'r']] },
  { n: 95, d: '2026-12-30', v: '1.9.137', it: [['💊 Przypomnienia o lekach na ramce są teraz jednym spokojnym paskiem na dole. Ten sam lek dla kilku osób to jedna pozycja z imionami.', 'r'], ['📅 Przy dawce zaplanowanej za kilka dni ramka nie pokazuje już samej godziny, jakby była na dziś.', 'r']] },
  { n: 94, d: '2026-12-30', v: '1.9.136', it: [['🌙 Ramka pokazuje fazę księżyca pod pogodą i na pokazie zdjęć. Po stuknięciu widać najbliższą pełnię i nów z godziną oraz cały miesiąc.', 'r']] },
  { n: 93, d: '2026-12-29', v: '1.9.135', it: [['📡 Pulpit ostrzega, gdy wiadomości od dzieci mogą nie dochodzić na ten telefon, i prowadzi do naprawy.', 't']] },
  { n: 92, d: '2026-12-29', v: '1.9.134', it: [['💐 Imieniny: dodasz je w okienku osoby. Pokazują się na Pulpicie i w kalendarzu ramki, a telefon przypomni dzień wcześniej i w sam dzień.', ''], ['🤒 Chorobę zakończysz od razu na Pulpicie albo po przytrzymaniu zdjęcia osoby, bez szukania w „Medyczne”.', 't'], ['📏 Aplikacja przypomina o nowych pomiarach wzrostu i wagi, domyślnie co 2 miesiące od ostatniego pomiaru.', 't']] },
  { n: 91, d: '2026-12-29', v: '1.9.133', it: [['💬 Wiadomości od dzieci na Androidzie mają drugą, zapasową drogę przez arkusz rodziny. Gdy szybkie powiadomienie nie dojdzie, przyjdzie po kilku minutach.', 't'], ['🔎 Więcej → „Wiadomości i telefon”: widać, co blokuje powiadomienia, i można wysłać próbne.', 't'], ['📡 Ramka ponawia sygnał osobno dla każdego telefonu. Wcześniej przestawała, gdy odebrał choć jeden.', 'r']] },
  { n: 90, d: '2026-12-29', v: '1.9.132', it: [['🎤 Gotowanie bez rąk: w trybie „Gotuję!” włącz sterowanie głosem i mów „następna strona”, „wstecz” albo „minutnik 10 minut”.', ''], ['💡 Ekran nie gaśnie już także przy samym przepisie, nie tylko w trybie gotowania.', '']] },
  { n: 89, d: '2026-12-29', v: '1.9.131', it: [['🥞 Placuszki serowe taty mają już składniki i kroki w Przepiśniku.', ''], ['✨ Nowe polecenie dla Gemini: Przepiśnik → „Wklej gotowy”. Gemini przerabia dowolny przepis na nasz format, razem z działem i źródłem, także kilka naraz.', '']] },
  { n: 88, d: '2026-12-29', v: '1.9.130', it: [['🗑️ Naprawione: ramka uruchomiona w dniu wywozu śmieci (albo wieczorem dzień wcześniej) pokazywała czerwony błąd i pusty ekran.', 'r']] },
  { n: 87, d: '2026-12-29', v: '1.9.129', it: [['⏰ Przypomnienie o następnej dawce za kilka dni: wybierasz, o której godzinie ma przyjść, i od razu widzisz dokładną datę.', ''], ['💊 Zapisane podanie można poprawić także wtedy, gdy leku nie ma już w apteczce.', '']] },
  { n: 86, d: '2026-12-29', v: '1.9.128', it: [['🏠 AS Rodzina ma nową ikonę: świecący domek z sercem. Jest na ekranie telefonu, w nagłówku aplikacji, w powiadomieniach i w programie na komputer.', '']] },
  { n: 85, d: '2026-12-28', v: '1.9.127', it: [['🩺 „Raport dla lekarza”: zaznaczasz, z którymi dziećmi idziesz, dopisujesz lub dyktujesz uwagi i pytania, a na jednej kartce każde dziecko ma swoją ramkę.', '']] },
  { n: 84, d: '2026-12-28', v: '1.9.126', it: [['💡 Szukanie w apteczce podpowiada nazwy leków i dolegliwości pod polem, a lupka na klawiaturze chowa klawiaturę.', '']] },
  { n: 83, d: '2026-12-28', v: '1.9.125', it: [
    ['🔎 Szukanie leków rozumie „nospa”, „no spy” i literówki, i zawsze przegląda całą apteczkę, a nie tylko wybraną szufladę.', ''],
    ['👁️ Okno wyboru z listy ma pełne tło i większe odstępy, więc napisy już na siebie nie nachodzą.', '']] },
  { n: 82, d: '2026-12-28', v: '1.9.124', it: [['🖥️ Program na komputer ma wszystkie nowości z telefonu: wiadomości od dzieci, SOS, „Znajdź telefon”, nowe przepisy i jadłospis.', '']] },
  { n: 81, d: '2026-12-27', v: '1.9.123', it: [['🔕 „Przestań dzwonić” ucisza teraz także iPhone’a, a przyjęcie SOS wyłącza alarm na wszystkich iPhone’ach.', '']] },
  { n: 80, d: '2026-12-27', v: '1.9.122', it: [['📡 Gdy telefon nie może sam wysłać dzwonka „Znajdź telefon”, robi to za niego ramka.', '']] },
  { n: 79, d: '2026-12-27', v: '1.9.121', it: [
    ['🍳 Przepisy mają osobne działy „Śniadania” i „Kolacje” oraz 14 dań od Ciebie.', ''],
    ['📖 Doszło 12 przepisów na śniadania, obiady i kolacje, spisanych ze strony Ania Gotuje, z linkiem do oryginału.', ''],
    ['🗓️ Jadłospis wpisujesz jednym stuknięciem: danie zapisuje się od razu, a okno przechodzi do następnego pustego dnia.', ''],
    ['🍕 Do jadłospisu wpiszesz też dowolny tekst, np. „Zamawiamy pizzę” albo „Jemy na mieście”.', ''],
    ['📱 „Znajdź telefon” dzwoni na konkretne urządzenie: każdy telefon i tablet ma swoją nazwę, np. „Alan – telefon służbowy”.', ''],
    ['📋 Możesz skopiować cały poprzedni tydzień albo wpisać to samo danie we wszystkie puste dni.', '']] },
  { n: 78, d: '2026-12-27', v: '1.9.120', it: [
    ['📱 iPhone dostaje widżety: zakupy, dzieci, zdrowie, wiadomości i kalendarzyk. Instrukcja jest w „Wiadomości i telefon” → „iPhone krok po kroku”.', 't'],
    ['🗣️ Siri dopisuje zakupy, czyta listę i wysyła tekst na ramkę.', 't'],
    ['🆘 SOS z ramki i pora na lek dzwonią na iPhonie głośno, nawet wyciszonym (przez Bark).', ''],
    ['🚗 „Wracam do domu” albo własny tekst z telefonu pokazuje się dzieciom na ramce.', '']] },
  { n: 77, d: '2026-12-27', v: '1.9.119', it: [
    ['🕒 Każda wiadomość od dzieci ma dzień, datę i dokładną godzinę napisania, także w powiadomieniu.', ''],
    ['🔔 iPhone może dzwonić głośno nawet wyciszony, po podłączeniu darmowej aplikacji Bark w „Wiadomości i telefon”.', 't']] },
  { n: 76, d: '2026-12-27', v: '1.9.118', it: [['🔊 „Znajdź telefon” ma własną głośną syrenę, która gra bez przerwy, dopóki jej nie wyłączysz (najwyżej 2 minuty).', 't']] },
  { n: 75, d: '2026-12-27', v: '1.9.117', it: [
    ['💬 Dzieci piszą na ramce wiadomość do mamy, taty albo obojga, a telefon rodzica od razu pokazuje powiadomienie.', ''],
    ['↩️ Na wiadomość można odpisać, a odpowiedź wyskakuje dzieciom na ramce.', ''],
    ['📱 „Znajdź telefon”: z ramki albo z drugiego telefonu włączysz głośny dzwonek w zgubionym telefonie.', ''],
    ['🔔 Na każdym telefonie włącz to raz: kafel „Wiadomości i telefon” → „Włącz na tym telefonie”.', 't']] },
  { n: 74, d: '2026-12-27', v: '1.9.116', it: [
    ['👩‍🍳 Gotowanie prowadzi teraz po jednej czynności naraz i przy każdym kroku pokazuje, ile czego naszykować.', ''],
    ['✅ Naszykowane składniki odhaczasz stuknięciem, a pod krokiem widać, co będzie potem.', ''],
    ['⏱ Minutnik odlicza u góry także wtedy, gdy przejdziesz do następnego kroku.', '']] },
  { n: 73, d: '2026-12-26', v: '1.9.115', it: [
    ['🎮 W grach na ramce możesz wybrać Gościa 1, 2, 3 i kolejnych, więc zagra też ktoś spoza rodziny.', 'r'],
    ['🧠 W Memory może grać do 6 osób, a w wyścigu po kropkach sami wybieracie, kto gra.', 'r'],
    ['⬚ Plansza „Kropki i kreski” znów wyświetla się poprawnie.', 'r']] },
  { n: 72, d: '2026-12-25', v: '1.9.114', it: [
    ['⏱️ Kafel Odliczanie: wybierasz „Koniec bajki” i 10 minut, a ramka pokazuje dzieciom duży zegar na cały ekran.', 't'],
    ['🎤 Możesz też powiedzieć: „za 10 minut koniec bajki”.', 't'],
    ['➕ Z telefonu dokładasz 5 minut albo wyłączasz odliczanie i widzisz, czy ramka już je pokazuje.', 't'],
    ['🔔 Ramka uprzedza dzieci 5 minut i minutę przed końcem, a na koniec dzwoni. Duży zegar można schować do małego.', 'r']] },
  { n: 71, d: '2026-12-25', v: '1.9.113', it: [
    ['☑️ W ulotce zaznaczasz dania samą kratką, a składniki zmieniasz później, stukając pozycję w zamówieniu.', ''],
    ['🔁 Składnik można wymienić na konkretny inny. Tekst do telefonu mówi wtedy, co wymienić i na co, i przypomina o pytaniu o dopłatę.', ''],
    ['📞 Jeśli w czasie rozmowy odhaczasz zdania, aplikacja ostrzeże o tych, których nie powiedziałeś.', ''],
    ['🌶️ Przy daniach widać, czy są wegetariańskie i jak bardzo ostre, jeśli jest to zapisane w karcie.', '']] },
  { n: 70, d: '2026-12-25', v: '1.9.112', it: [['🍕 Karta przepisana przez Gemini wchodzi w całości: dodatki są podzielone na grupy, a rozmiar z nagłówka trafia do każdej pizzy.', 't'], ['🌗 Dopłata za pizzę pół na pół zapisana w uwagach dolicza się do sumy.', '']] },
  { n: 69, d: '2026-12-25', v: '1.9.111', it: [['🍕 Ulotki przyjmują odpowiedź skopiowaną z Gemini także wtedy, gdy zginą w niej myślniki i nagłówki.', 't'], ['🧄 Sosy, oliwy i dodatki wypisane w jednej linii rozdzielają się na osobne pozycje do zaznaczenia.', 't']] },
  { n: 68, d: '2026-12-25', v: '1.9.110', it: [
    ['🍕 Ulotki: robisz telefonem zdjęcie każdej strony ulotki, a aplikacja przepisuje dania, składniki, ceny i numer telefonu.', 't'],
    ['🔎 Przed zapisaniem sprawdzasz i poprawiasz odczyt. Gdy ulotka jest trudna do odczytania, możesz przepisać ją przez Gemini gotowym poleceniem.', 't'],
    ['🍕 Na drugim pulpicie jest kafel Ulotki. Wybieracie dania z karty, rozmiar, dodatki i pół na pół, a składnik możecie wyrzucić lub zamienić.', 'r'],
    ['👨‍👩‍👧 Zamówienie jest wspólne: każdy dokłada swoje z ramki albo z telefonu i widać sumę według cen z ulotki.', ''],
    ['📞 „Co powiedzieć i zadzwoń” pokazuje gotowe zdania do przeczytania. Z telefonu dzwonisz od razu, a na ramce skanujesz kod.', ''],
    ['⏱️ Po zamówieniu ramka odlicza czas do dostawy, a następnym razem wystarczy „To samo co ostatnio”.', ''],
    ['🖼️ Zdjęcia ulotki też są pod ręką i można je powiększyć.', '']] },
  { n: 67, d: '2026-12-25', v: '1.9.109', it: [['🔨 Licytacja na tablicy może iść w dół (kto zrobi taniej) albo w górę (kto da więcej ze swojego portfela).', ''], ['📌 Przy licytacji ustawisz cenę minimalną i wybierzesz, czy dzieci widzą nawzajem swoje kwoty.', '']] },
  { n: 66, d: '2026-12-25', v: '1.9.108', it: [['📌 Nowa Tablica ogłoszeń: rodzic wystawia zadanie za pieniądze, a dziecko bierze je kliknięciem w swoją buźkę.', ''], ['🔨 W licytacji dzieci podają, za ile zrobią zadanie, a rodzic wybiera ofertę.', ''], ['💰 Zarobione pieniądze trafiają do portfela dziecka, a rodzic zaznacza wypłatę.', '']] },
  { n: 65, d: '2026-12-25', v: '1.9.107', it: [['🍳 Po gotowaniu aplikacja odejmuje zużyte składniki ze Spiżarni, a skończone dopisuje do zakupów.', ''], ['🏷️ W Spiżarni zrób zdjęcie kodu kreskowego, a aplikacja poszuka nazwy produktu. Datę ważności dopowiedz albo sfotografuj.', 't'], ['⏳ Dzień przed końcem ważności dostaniesz przypomnienie z pomysłem na przepis.', 't'], ['🏠 Dział „Dom i auto” pilnuje przeglądów, opłat i gwarancji.', 't'], ['🎁 Dział „Prezenty” zbiera marzenia i rozmiary, które wyślesz dziadkom.', 't'], ['💾 Raz w tygodniu sama robi się kopia wszystkich danych na Dysku, z możliwością przywrócenia.', '']] },
  { n: 64, d: '2026-12-25', v: '1.9.106', it: [['🔄 Aktualizacje są na samej górze opcji, a przycisk „Sprawdź” działa bez rozwijania.', 't'], ['🔄 Aktualizacje, Co nowego i Samouczek są teraz na górze opcji ramki.', 'r'], ['🧩 W oknie „Kafelki na pulpicie” nie ma już dubli, a rzeczy z folderów możesz ukrywać osobno.', 't']] },
  { n: 63, d: '2026-12-25', v: '1.9.105', it: [['⏳ Odliczanie na ramce ustawisz teraz z telefonu: Ramka w domu → Odliczanie do godziny.', 't'], ['🔽 Strona „Ramka w domu” jest zwinięta w belki, a połączenia są na dole.', 't'], ['📐 Dolny pasek nie przesuwa się już w bok.', 't'], ['⏳ Odliczanie obok zegara można ustawić także z telefonu.', 'r']] },
  { n: 62, d: '2026-12-25', v: '1.9.104', it: [['🍝 W Przepiśniku dania mają warianty, np. Spaghetti: carbonara, ragù i ślepe, a nowy dodasz przyciskiem „＋ Wariant”.', ''], ['✅ Przy dodawaniu zadania od razu wybierasz: Pilne, Ważne, Zwykłe albo Kiedyś.', ''], ['👆 Na ramce dotknij nazwy zadania, żeby zmienić jego priorytet lub treść.', 'r']] },
  { n: 61, d: '2026-12-25', v: '1.9.103', it: [['🔄 Po każdej aktualizacji telefon i ramka pobierają wszystkie dane od nowa, więc nic z nowych działów nie ginie.', ''], ['🔗 W opcjach ramki widać godzinę ostatniego pobrania i jest przycisk „Pobierz wszystko od nowa”.', 'r'], ['📋 Na ramce przy każdej osobie widać, ile ma zadań do zrobienia.', 'r'], ['📺 W telefonie, w „Ramka w domu”, widać prawdziwą wersję programu na ramce.', 't']] },
  { n: 60, d: '2026-12-25', v: '1.9.102', it: [['✅ Zadania do zrobienia mają priorytety: pilne są na górze, a „Kiedyś” na samym dole.', ''], ['⭐ Za każde zrobione zadanie jest 5 punktów, a za wzięcie zadania z „Kiedyś” 20 punktów.', ''], ['🎤 Możesz podyktować kilka zadań naraz, a aplikacja rozdzieli je na osobne pozycje do sprawdzenia.', 't']] },
  { n: 59, d: '2026-12-25', v: '1.9.101', it: [['✨ Cała aplikacja i ramka mają nowy, szklany wygląd i jeden zestaw ikon.', ''], ['👤 Strona osoby pokazuje od razu ostatnią temperaturę, najbliższy lek i dzisiejsze sprawy.', ''], ['🩺 Objawy, wizyty, raport i wypróżnienia są schowane w zwijanej części „Medyczne”.', ''], ['💪 Nowy dziennik treningów liczy minuty w tygodniu, pokazuje wykres i pozwala ustawić cel.', '']] },
  { n: 58, d: '2026-12-25', v: '1.9.100', it: [['👤 Po kliknięciu w miniaturkę osoby są nowe kafle: Do zrobienia, Obowiązki i Marzenia.', ''], ['🔁 Obowiązek może się powtarzać w wybrane dni, co kilka dni lub tygodni albo co miesiąc.', '']] },
  { n: 57, d: '2026-12-25', v: '1.9.99', it: [['⏱️ Stuknij w zegar, żeby otworzyć minutnik, stoper, budzik i nowe odliczanie.', 'r'], ['⏳ Odliczanie do wybranej godziny lub daty pokazuje się obok zegara.', 'r'], ['🌧️ Stuknij w pogodę, żeby zobaczyć mapę opadów na całym ekranie.', 'r']] },
  { n: 56, d: '2026-12-25', v: '1.9.98', it: [['🏠 Dom Smart i Gry są teraz na pierwszym ekranie ramki, a Przepiśnik na drugim.', 'r'], ['📐 Drugi ekran mieści wszystkie kafle w dwóch rzędach i nic nie jest już obcięte.', 'r']] },
  { n: 55, d: '2026-12-25', v: '1.9.97', it: [['🥫 Nowa Spiżarnia pokazuje, co jest w lodówce, zamrażarce, szafce i przyprawach, i przypomina, co zjeść najpierw.', ''], ['🎤 Produkty dodasz ręcznie, ze zdjęciem albo dyktując całą listę z ilościami i datami ważności.', ''], ['🛒 Kupione rzeczy przeniesiesz z zakupów do spiżarni, a Przepiśnik sam zaznacza to, co już masz w domu.', ''], ['🔽 Opcje są teraz zwinięte w belki: najczęściej używane na górze, a połączenia i pliki na dole.', '']] },
  { n: 54, d: '2026-12-25', v: '1.9.96', it: [['🍲 Jadłospis wygląda teraz jak plan lekcji. Cały tydzień widać naraz, a dotknięcie pustego pola dodaje danie.', ''], ['📱 Na iPhonie przy wyborze pokazuje się już tylko jedna lista.', 't'], ['🖼️ Na ramce po przesunięciu w lewo jest jadłospis na cały tydzień.', 'r']] },
  { n: 53, d: '2026-12-25', v: '1.9.95', it: [['🛒 Trzy dni przed przewidywanym okresem na listę zakupów trafią same podpaski i czekolada Goplana. Można to wyłączyć w ustawieniach Kalendarzyka.', 't']] },
  { n: 52, d: '2026-12-25', v: '1.9.94', it: [['🌸 W Kalendarzyku można wybrać „Okres”, „Plamienie” albo „Wymaż” i po prostu dotykać kolejnych dni. Przytrzymanie dnia otwiera szczegóły.', ''], ['🖨 Po trzech miesiącach zapisów można wydrukować podsumowanie cykli z 3 albo 12 miesięcy, z przesunięciami i odstępstwami.', ''], ['🔧 Naprawiliśmy legendę pod kalendarzem, która po zmianie wyglądu wyświetlała się źle.', '']] },
  { n: 51, d: '2026-12-25', v: '1.9.93', it: [['🤒 Na ramce po stuknięciu w osobę można od razu zapisać, że coś boli, wpisać temperaturę albo podany lek. Nie trzeba PIN-u.', 'r']] },
  { n: 50, d: '2026-12-25', v: '1.9.92', it: [['🔒 Na ramce kalendarzyk, dzienniczek wypróżnień i historia zdrowia są ukryte i otwierają się dopiero po PIN-ie. Po dwóch minutach albo po powrocie na pulpit zamykają się same.', 'r']] },
  { n: 49, d: '2026-12-25', v: '1.9.91', it: [['📲 Pierwszy pulpit ramki jest luźniejszy: na dole zostały zakupy, obowiązki, przepiśnik i SOS. Resztę funkcji znajdziesz po przesunięciu w lewo, a przyciskiem „Ułóż” sam wybierzesz, co ma być z przodu.', 'r']] },
  { n: 48, d: '2026-12-25', v: '1.9.90', it: [['✨ Pulpit ma nowy wygląd: ciemne szkło, jeden zestaw ikon i duże kafle z temperaturą oraz następnym lekiem.', 't'], ['💊 Na kaflu leku widać, za ile jest kolejna dawka, a przyciskiem „Podano” od razu ją zapiszesz.', 't'], ['🌸 Kalendarzyk pokazuje pasek cyklu z dzisiejszym dniem. Naprawiliśmy też błąd, przez który ta karta chowała się w karcie przypomnienia.', 't'], ['📲 Ramka ma drugi pulpit na aplikacje: przesuń palcem w lewo i wybierz, co ma się na nim znaleźć.', 'r'], ['📖 Przepiśnik ma na ramce własny duży kafel w dolnym rzędzie.', 'r']] },
  { n: 47, d: '2026-12-25', v: '1.9.89', it: [['📖 Przepiśnik ma zwijane działy i czytelną listę; dział przepisu zmieniasz od razu w jego widoku', ''], ['🍝 Doszły działy „Makarony” i „Półprodukty i bazy” oraz 16 dań, do których przepisy można uzupełnić później', ''], ['📅 W jadłospisie danie wybierasz z listy rozwijanej', 't']] },
  { n: 46, d: '2026-12-24', v: '1.9.88', it: [['📖 W Przepiśniku jest 8 nowych przepisów: bigos i leniwe w daniach obiadowych oraz brownie, murzynek, ciasteczka, rogale, gofry i szarlotka w deserach', '']] },
  { n: 45, d: '2026-12-24', v: '1.9.87', it: [['💌 Niespodzianka na ramce: wybierasz, od kogo jest kartka (Mikołaj, Zajączek, Wróżka Zębuszka, urodziny, zwykła wiadomość lub własna), możesz zmienić tytuł, dopisać treść, dodać film i włączyć albo wyłączyć dzwonek', '']] },
  { n: 44, d: '2026-12-24', v: '1.9.86', it: [['🔔 Gdy na ramce wyskakuje kartka od Mikołaja, dzwoni głośny dzwonek aż do kliknięcia „Otwórz” (najdłużej 90 sekund)', 'r']] },
  { n: 43, d: '2026-12-24', v: '1.9.85', it: [['🔊 Film od Mikołaja odtwarza się na ramce z maksymalną głośnością', 'r']] },
  { n: 42, d: '2026-12-24', v: '1.9.84', it: [['🎅 Film od Mikołaja: w ustawieniach ramki wklejasz link z Dysku, a na ramce w wybranej chwili wyskakuje kartka, po której stuknięciu rusza film', '']] },
  { n: 41, d: '2026-12-24', v: '1.9.83', it: [['📅 Z przepisu dodasz pojedynczy posiłek do jadłospisu, a zakupy zbiorą się tylko z tego, co zaplanowane od dziś', 't'], ['📌 Produkty „zawsze mam w domu” są w zakupach od razu odhaczone', ''], ['⭐ Przepisy oznaczysz jako ulubione, zaznaczysz komu smakowało i dopiszesz notatkę na następny raz', ''], ['🤔 „Co ugotować?” podpowiada z Waszych przepisów na podstawie tego, co masz', '']] },
  { n: 40, d: '2026-12-24', v: '1.9.82', it: [['⚖️ W przepisach łyżki, łyżeczki i szklanki zamieniają się na gramy i mililitry (to wartości przybliżone, obok widać oryginalną miarę)', ''], ['📤 Przepis możesz udostępnić znajomym jako tekst', '']] },
  { n: 39, d: '2026-12-24', v: '1.9.81', it: [['🛒 Przed dodaniem przepisu na zakupy zaznaczasz, co już masz, a te same składniki z różnych przepisów sumują się w jedną pozycję', '']] },
  { n: 38, d: '2026-12-24', v: '1.9.80', it: [['📖 Przepiśnik ma działy (dania obiadowe, zupy, przystawki, desery i inne), możesz dodać własny, a pierwszym przepisem jest ciasto na pierogi', '']] },
  { n: 37, d: '2026-12-24', v: '1.9.79', it: [['📖 Nowy Przepiśnik: przepisy ze zdjęciem potrawy i kroków, przeliczanie porcji, składniki jednym stuknięciem na listę zakupów i tryb gotowania', ''], ['📋 Gotowy przepis możesz wkleić, np. po przepisaniu go przez Gemini', '']] },
  { n: 36, d: '2026-12-24', v: '1.9.78', it: [['👨‍👩‍👧‍👦 Na górze pulpitu są ikony osób: stuknij kogoś, a masz wszystko o nim w jednym miejscu', 't'], ['💩 W panelu osoby zapiszesz kupę: jedno stuknięcie „Wszystko OK” albo konsystencja, kolor, krew i ból', 't'], ['🎨 Rysunek ma podpis autora, dziecko zaznacza, dla którego rodzica go wysyła, a na ramce jest galeria rysunków', '']] },
  { n: 35, d: '2026-12-24', v: '1.9.77', it: [['🔒 W blokadzie ramki rozwiniesz „Gry” i zaznaczysz osobno, które wymagają PIN-u rodzica, a które dzieci mogą włączać same', '']] },
  { n: 34, d: '2026-12-23', v: '1.9.76', it: [['🔄 Widget zakupów ma guzik odświeżania: odhaczone rzeczy przechodzą do kupionych i lista wysyła się do rodziny', 't']] },
  { n: 33, d: '2026-12-22', v: '1.9.75', it: [['🧩 Widgety „Zdrowie” i „Dzieci” mają nowy wygląd: karty z ikonami, liczba osób, stan zdrowia i ostatni lek', 't']] },
  { n: 32, d: '2026-12-22', v: '1.9.74', it: [['🔓 Blokada zdjęta w telefonie znika z ramki sama, także gdy okienko z PIN-em jest już otwarte', 'r']] },
  { n: 31, d: '2026-12-22', v: '1.9.73', it: [['🎓 Jest „Rok szkolny” (Więcej): wpisany kalendarz 2026/2027 z feriami dla warmińsko-mazurskiego i można dodać własne wolne dni', ''], ['🎒 „Spakuj na dzień”, np. biała koszulka na jutro, pokazuje się na pulpicie i na ramce', ''], ['🏖 W dni wolne ramka nie pokazuje lekcji ani pakowania na WF, a przypomnienia w kalendarzu są wtedy wyłączane', '']] },
  { n: 30, d: '2026-12-22', v: '1.9.72', it: [['🎮 W grach na ramce są nowe: wyścig po kropkach, sudoku, wykreślanka, Mastermind i „Dokończ wzór” dla 4, 6 i 8 lat', 'r'], ['🔤 Własne hasła do wykreślanki dodasz w telefonie: Więcej → Wykreślanka na ramce', '']] },
  { n: 29, d: '2026-12-22', v: '1.9.71', it: [['🔍 W opcjach ramki jest „Sprawdź zasoby”: pokazuje mikrofon, jack, USB, nośniki i pamięć oraz ma test mikrofonu', 'r']] },
  { n: 28, d: '2026-12-22', v: '1.9.70', it: [['🎤 W apteczce jest „Dodaj głosem”: robisz zdjęcie i dyktujesz nazwę, zawartość, datę ważności, miejsce i czy lek jest pełny', ''], ['📝 Apteczka pokazuje, ile pozycji nie ma pełnego opisu, a opis „na co” można uzupełnić z Gemini', ''], ['💾 Na zakupach po wpisaniu nazwy pojawia się „Zapisz i kolejne”, a nowy produkt trafia do wybranej kategorii', ''], ['📦 Gdy skreślisz cały sklep, znika z tablicy i trafia do archiwum; widget ma guzik 📦 z kupionymi', ''], ['▼ Guzik „Opcje” w apteczce nie wystaje już poza ramkę', '']] },
  { n: 27, d: '2026-12-22', v: '1.9.69', it: [['🧩 Zamiast osobnych widgetów osób jest jeden widget „Dzieci – AS Rodzina” z listą dzieci i przyciskami 🌡 💊 przy każdym. Stare widgety znikną, nowy trzeba dodać na pulpit', 't']] },
  { n: 26, d: '2026-12-22', v: '1.9.68', it: [['🌡 Temperatura z poprzedniego dnia znika rano z karty, pulpitu i widgetu; zostaje w przebiegu i raporcie', ''], ['＋ Przycisk „Dodaj pomiar” jest szeroki, zielony i w tym samym miejscu u każdej osoby', ''], ['🧩 Widgety osób na ekranie telefonu powinny się znów wczytywać i mają ciemny wygląd', 't'], ['🩺 Widget „Zdrowie” ma większe, kolorowe kafelki', 't']] },
  { n: 25, d: '2026-12-21', v: '1.9.67', it: [['🔠 Ramka: większe i jaśniejsze napisy, duży przycisk ⌂, większe klawiatury i kreski w grach', 'r'], ['🎮 Gry jako równe, kolorowe ikonki', 'r'], ['📝 Nowa kartka przykleja się z boku, pod kalendarzem, i nie zasłania dzieci', 'r'], ['🌙 Tryb nocny: po 21:00 ciemny ekran z dużym zegarem i planem na jutro (Opcje: włącz/wyłącz i godziny)', 'r'], ['☀️ „Dzień dobry” od 7:45: plan dzieci, pogoda, co spakować, leki (Opcje: włącz/wyłącz i godzina)', 'r'], ['💊 Na ekranie ramki widać godzinę następnej dawki leku, o czasie słychać sygnał', 'r'], ['🎤 Kartka głosem – przycisk pojawia się po podłączeniu słuchawek z mikrofonem', 'r'], ['⭐ Tablica gwiazdek po odhaczeniu obowiązku (włączysz w Opcjach)', 'r'], ['🕒 Godziny wygaszania wybiera się z list, bez „12:00 AM”', 'r'], ['🖼️ Ta wersja to przede wszystkim poprawki i nowości na ramce', 't']] },
  { n: 24, d: '2026-12-21', v: '1.9.66', it: [['📄 Raport dla lekarza w nowym wyglądzie: podsumowanie na górze, wykres temperatury z punktami podanych leków, zdjęcia', ''], ['⏱ Karta „Chorują”: ile zostało do następnej dawki + „Podsumowanie dnia” do wysłania drugiemu rodzicowi', ''], ['🚫 Apteczka: przycisk „Skończyło się” – do zakupów albo usuń', ''], ['📷 Wydatki: zeskanuj paragon – kwota i data same się wpiszą', ''], ['🌙 Na pulpicie wieczorem „Jutro”, rano „Dziś”: lekcje, zajęcia, co spakować', ''], ['👆 Przytrzymaj osobę – szybko temperatura, lek, objaw, raport; przesuń od lewej krawędzi = wstecz', ''], ['🔠 Więcej → Ułatwienia: duża czcionka, kieszonkowe (domyślnie wyłączone)', ''], ['🐞 Więcej → Raport błędów – gdyby coś nie działało, wyślij go Claude', '']] },
  { n: 23, d: '2026-12-20', v: '1.9.65', it: [['🗂 Pulpit w folderach: Zdrowie, Edu, Dom + Ramka i Kartka; przytrzymaj i przeciągnij, by zmienić kolejność (też w folderach)', ''],['🎤 „Powiedz”: „Noemi 38,3”, „Jeremi Nebbud”, „kup mleko”, „kartka obiad o 14”', ''],['📝 Kartka na ramkę prosto z pulpitu', ''],['🤒 Karta Chorują: godzina pomiaru, zwijana do samych zdjęć', ''],['🎨 Przy rysunkach widać, kto rysował', ''],['🧍 Ładniejsze twarze i czystsze postacie', '']] },
  { n: 22, d: '2026-12-20', v: '1.9.64', it: [['🧍 Nowe postacie jak z atlasu: mężczyzna, kobieta, chłopiec, dziewczynka – przód i tył; dalej stukasz w miejsce (szyja, oko, kolano…)', ''],['🤒 Karta „Chorują” na pulpicie jest mniejsza i spokojniejsza', '']] },
  { n: 21, d: '2026-12-20', v: '1.9.63', it: [['💊 Podaj lek: najpierw wybierasz osobę (awatary), potem „ostatnio podawane” jednym stuknięciem; nowe jednostki: ampułka, inhalacja, psiknięcie, łyżeczka, plaster – jednostka sama się dobiera z nazwy', ''],['🌡 Po zapisaniu gorączki od razu przycisk „Podaj lek na gorączkę”', ''],['🤒 Objawy mają szczegóły: np. Ból gardła → drapie, piecze…; Kaszel → suchy, nocny…', ''],['🏥 Apteka: jedna linijka z najbliższą otwartą, po rozwinięciu wszystkie', ''],['🧍 Ładniejsza postać + powiększenie: Twarz i Klatka', ''],['↶ Cofnij po usunięciu czegokolwiek', ''],['🗂 Więcej w 4 grupach; mniej dublujących się kafelków i przycisków', '']] },
  { n: 20, d: '20.12.2026', v: 'Rodzina 1.9.62 · Ramka 1.6.12', it: [['📅 Kalendarz na ramce w klasycznym wyglądzie jak Google: siatka godzin, kolorowe bloki, czerwona linia „teraz”. Widoki: Dzień, Tydzień, Miesiąc, Lista.', 'r'], ['🏷 Zakupy: wyraźny przycisk „✓ Zakończ” w przypisywaniu sklepów.', 't']] },
  { n: 19, d: '20.12.2026', v: 'Rodzina 1.9.61 · Ramka 1.6.11', it: [['🚌 Autobusy: rozkłady z przystanków (zdjęcie tabliczki albo ręcznie), następny odjazd na kafelku i stronie Autobusy.', ''], ['📚 Plan lekcji: „🚌 Dojazd autobusem” – aplikacja sama dobiera autobus do szkoły (by zdążyć na 1. lekcję) i pierwszy powrotny; widać to przy każdym dniu i w linijce „Dziś”.', '']] },
  { n: 18, d: '20.12.2026', v: 'Rodzina 1.9.60 · Ramka 1.6.10', it: [['🩺 Na sylwetce da się stuknąć szyję – ból gardła, chrypka, rodzaj kaszlu (suchy, mokry, szczekający, napadowy).', ''], ['🪪 PESEL w raporcie dla lekarza (także w wersji tekstowej).', '']] },
  { n: 17, d: '20.12.2026', v: 'Rodzina 1.9.59 · Ramka 1.6.9', it: [['💊 Zdrowie: „Apteki w Giżycku – teraz” – które są otwarte w tej chwili i do której (uwzględnia soboty, niedziele, święta, Sylwestra i Wielką Sobotę). „Wszystkie” – pełna lista z godzinami, 📞 dzwoni.', '']] },
  { n: 16, d: '20.12.2026', v: 'Rodzina 1.9.58 · Ramka 1.6.8', it: [['🛒 Szybkie zakupy na ramce: stałe podstawy z ikonkami (mleko, chleb, masło, woda 5 l, ziemniaki, cebula, szynka, pomidor, ogórek, mąka, cukier, coś słodkiego…) – bez rzeczy z apteczki.', 'r'], ['🌙 Lampka nocna także na wygaszaczu (prawy dolny róg).', 'r'], ['💊 Apteczka: przycisk „Opcje” znów rozwija menu (i inne przełączniki zapamiętują się poprawnie).', 't']] },
  { n: 15, d: '19.12.2026', v: 'Rodzina 1.9.57 · Ramka 1.6.7', it: [['🎯 Zajęcia po lekcjach dodajesz wyraźnym przyciskiem „＋ Dodaj zajęcia” (możesz dodać kilka w jednym dniu); „Zapisz” też dopisze to, co wpisałeś.', ''], ['📚 Plan lekcji na stronie dziecka przewija się w bok, nie rozpycha ekranu.', '']] },
  { n: 14, d: '19.12.2026', v: 'Rodzina 1.9.56 · Ramka 1.6.6', it: [['✍️ Karteczki piszą się nową odręczną czcionką z polskimi znakami (ą, ę, ś, ż…).', 'r']] },
  { n: 13, d: '19.12.2026', v: 'Rodzina 1.9.55 · Ramka 1.6.5', it: [['🚪 „Zaczyna od” pokazuje godziny z dzwonków: 1. lekcja · 8:00–8:45, 2. lekcja · 8:55–9:40…', '']] },
  { n: 12, d: '19.12.2026', v: 'Rodzina 1.9.54 · Ramka 1.6.4 · skrypt v4', it: [['💾 Plan lekcji i dzwonki zapisują się same przy każdej zmianie – nic nie zginie, nawet bez „Zapisz”.', ''], ['🎒 WF, basen i inne zajęcia sportowe: w Kalendarzu Google co tydzień przypomnienie dzień wcześniej o 22:00 „spakuj na jutro”. Tworzy się samo z planu lekcji i zajęć.', ''], ['🔧 Wymaga nowego skryptu arkusza (wersja 4).', '']] },
  { n: 11, d: '19.12.2026', v: 'Rodzina 1.9.53 · Ramka 1.6.3', it: [['🔔 Plan lekcji: po zmianie godziny czy przerwy okno zostaje w tym samym miejscu (nie skacze na górę); tabelka dzwonków węższa.', '']] },
  { n: 10, d: '19.12.2026', v: 'Rodzina 1.9.52 · Ramka 1.6.2', it: [['🆕 „Co nowego” – po każdej aktualizacji zobaczysz tu, co się zmieniło. Wrócisz do tego w Więcej / Opcjach.', ''], ['🔔 Plan lekcji: dzwonki szkoły wpisujesz raz (godzina 1. lekcji, długości lekcji i przerw), a w każdym dniu tylko „od której lekcji” i przedmioty. Godziny wybierasz z list – bez zegara, który ucinał się na ramce.', ''], ['🔧 Aplikacja sama powie, kiedy trzeba wgrać nowy skrypt arkusza – z instrukcją krok po kroku.', '']] },
  { n: 9, d: '19.12.2026', v: 'Rodzina 1.9.51 · Ramka 1.6.1', it: [['💡 Smart Life: świeży stan urządzeń, czytelne kolory (żółte = włączone, wyblakłe = offline), odświeżanie co 15 s.', 'r']] },
  { n: 8, d: '19.12.2026', v: 'Rodzina 1.9.50 · Ramka 1.6', it: [['🎓 Samouczek – chmurki objaśniające każdy ekran. Włączysz go w Więcej (telefon) albo w Opcjach (ramka).', '']] },
  { n: 7, d: '19.12.2026', v: 'Rodzina 1.9.49 · Ramka 1.5.2', it: [['📚 Plan lekcji jako tabelka: wejście, od której lekcji, przedmioty z listy, przerwy, wyjście, zajęcia po lekcjach, kopiowanie dnia.', '']] },
  { n: 6, d: '19.12.2026', v: 'Rodzina 1.9.47 · Ramka 1.5', it: [['🧠 Memory do 24 par.', 'r'], ['➕ Matematyka: wybierasz zakres – do 10, 20, 100, 1000 albo własny.', 'r'], ['🖼️ Kafelek „Ramka w domu” w siatce Pulpitu.', 't'], ['📶 Wi-Fi dla gości: wybór sieci z listy.', 't']] },
  { n: 5, d: '19.12.2026', v: 'Rodzina 1.9.46 · Ramka 1.4', it: [['📚 Nauka na ramce: czytanie, pisanie po śladzie, dodawanie, odejmowanie, tabliczka mnożenia, dzielenie – tryb „Uciekający czas” z rekordami.', 'r'], ['🎨 Malowanie na ramce z wysyłką do rodziców.', 'r'], ['🎨 „Rysunki dzieci” na Pulpicie – po jednym od każdego dziecka.', 't'], ['⏳ Widać wszystkie odliczania, także Twoje własne.', '']] },
  { n: 4, d: '19.12.2026', v: 'Ramka 1.3.1–1.3.2', it: [['🎂 Odliczania do urodzin wszystkich domowników; Wigilia od Adwentu, Pascha od Środy Popielcowej.', 'r'], ['📝 Karteczki większe, przesuwane palcem, zamykane ✕.', 'r']] },
  { n: 3, d: '19.12.2026', v: 'Rodzina 1.9.43 · Ramka 1.3', it: [['🧭 Przewodnik pierwszego uruchomienia krok po kroku (arkusz, uprawnienia).', ''], ['⬆️ Aktualizacje same z folderu na Dysku.', ''], ['📺 Ramkę łączysz 6-znakowym kodem: Więcej → Połącz ramkę.', '']] },
  { n: 2, d: '19.12.2026', v: 'Ramka 1.2.1', it: [['🎡 Koło losowania: domownicy z awatarami, goście ze zwierzątkami, kostki i moneta.', 'r']] }
];
const newsFor = e => e.it.filter(x => !x[1] || (x[1] === 'r') === !!window.FRAME);
function newsHtml(all) {
  const seen = +S.newsSeen || 0, L = NEWS.filter(e => (all || e.n > seen) && newsFor(e).length);
  return L.map(e => `<div style="margin:10px 0"><div class="mut" style="font-size:.8em">${e.d} · ${esc(e.v)}${e.n > seen ? ' · <b style="color:#22c55e">NOWE</b>' : ''}</div>${newsFor(e).map(x => `<div style="margin:4px 0">${esc(x[0])}</div>`).join('')}</div>`).join('');
}
function newsShow(all) {
  const h = newsHtml(all); if (!h) return toast('Nic nowego');
  sheet(`<h2>🆕 Co nowego</h2>${h}<div class="row2"><button class="b pri" onclick="S.newsSeen=${NEWS[0].n};saveAll();closeSheet()">Super!</button></div>`);
}
function newsMaybe() {
  if (S.newsSeen == null) { S.newsSeen = NEWS[0].n; saveAll(); return; } // pierwsza instalacja – bez listy zmian
  if (+S.newsSeen >= NEWS[0].n || $('#wiz') || $('.tutov') || $('#sheet.on')) return;
  newsShow(false); S.newsSeen = NEWS[0].n; saveAll();
}
if (!window.FRAME) { if (typeof vMore === 'function') { const v0 = vMore; vMore = function () { return `<div class="card"><div class="btns"><button class="b" onclick="newsShow(true)">🆕 Co nowego</button></div></div>` + v0(); }; } }
else { const f0 = window.frRender; window.frRender = function () { const x = f0.apply(this, arguments); if (frView === 'opts') { const w = $('#fr .vw'); if (w && !$('#newsB')) w.insertAdjacentHTML('afterbegin', `<div class="opt" id="newsB"><button class="hb pri" onclick="newsShow(true)">🆕 Co nowego</button></div>`); } return x; }; }
setTimeout(newsMaybe, 2500);

// ---------- wersja skryptu arkusza (Rodzina.gs) – prośba o wgranie nowego ----------
const GS_NEED = 4;
async function gsCheck(manual) {
  if (!S.url || !S.key) return;
  const r = await post(S.url, { key: S.key, action: 'ver' }); if (!r) return manual && toast('Brak połączenia z arkuszem');
  const v = r.ok ? +r.gs || 0 : (/klucz/i.test(r.err || '') ? -1 : 0); if (v < 0) return;
  S.gsVer = v; saveAll();
  if (v >= GS_NEED) return manual && toast('Skrypt arkusza aktualny (wersja ' + v + ') ✓');
  if (!manual && S.gsAsk && Date.now() - S.gsAsk < 12 * 36e5) return; S.gsAsk = Date.now(); saveAll();
  gsDlg(v);
}
function gsDlg(v) {
  const fld = S.updLink || UPD_LINK;
  sheet(`<h2>🔧 Trzeba wgrać nowy skrypt arkusza</h2><p>Ta wersja aplikacji potrzebuje nowszego skryptu w arkuszu rodziny (masz wersję ${v || 'starszą'}, potrzebna ${GS_NEED}). Bez tego część funkcji nie zadziała. Zrób to <b>na komputerze</b>, zajmie 3 minuty:</p>
  <ol style="padding-left:20px;line-height:1.55">
  <li>Otwórz folder z programami i plik <b>Rodzina-skrypt-v${GS_NEED}.txt</b>. Zaznacz cały tekst (<kbd>Ctrl</kbd>+<kbd>A</kbd>) i skopiuj (<kbd>Ctrl</kbd>+<kbd>C</kbd>).</li>
  <li>Otwórz <b>swój arkusz rodziny</b> → menu <b>Rozszerzenia → Apps Script</b>.</li>
  <li>Kliknij w kod, zaznacz wszystko (<kbd>Ctrl</kbd>+<kbd>A</kbd>), wklej nowy (<kbd>Ctrl</kbd>+<kbd>V</kbd>) i zapisz (ikona dyskietki albo <kbd>Ctrl</kbd>+<kbd>S</kbd>).</li>
  <li>Niebieski <b>Wdróż → Zarządzaj wdrożeniami</b> → ołówek ✏️ → przy „Wersja” wybierz <b>Nowa wersja</b> → <b>Wdróż</b>. Adres się nie zmienia, w aplikacjach nic nie przestawiasz.</li>
  <li>Jeśli Google zapyta o zgodę – <b>Zezwól</b> (jak przy pierwszej konfiguracji).</li></ol>
  <div class="btns"><button class="b pri" onclick="N&&N.openUrl?N.openUrl('${esc(fld)}'):window.open('${esc(fld)}')">📂 Otwórz folder</button><button class="b" onclick="(N&&N.share)?N.share('AS Rodzina – folder',${JSON.stringify(fld).replace(/"/g, '&quot;')}):0">📧 Wyślij link na komputer</button></div>
  <div class="row2"><button class="b" onclick="closeSheet()">Później</button><button class="b pri" onclick="closeSheet();gsCheck(true)">Zrobione – sprawdź</button></div>`);
}
if (!window.FRAME) { if (typeof vMore === 'function') { const v1 = vMore; vMore = function () { const ok = (+S.gsVer || 0) >= GS_NEED; return `<div class="card"><div class="rowb"><span>Skrypt arkusza: <b style="color:${ok ? '#22c55e' : '#f59e0b'}">${S.gsVer == null ? '?' : 'wersja ' + S.gsVer}${ok ? ' ✓' : ' – do aktualizacji'}</b></span><button class="b sm" onclick="gsCheck(true)">Sprawdź</button></div></div>` + v1(); }; } }
setTimeout(() => gsCheck(false), 8000); setInterval(() => gsCheck(false), 6 * 36e5);
