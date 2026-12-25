# Pitayas Mobile – aplikacja na telefon (Android/iPhone), rdzeń OTA i moduły

> Plik przekazania projektu między narzędziami AI (Claude Code ⇄ Antigravity ⇄ inne).
> Przeczytaj go w całości, zanim cokolwiek zmienisz. **Nie ma tu żadnych sekretów** – hasła i klucze są poza repozytorium i nie wolno ich kopiować do kodu, logów ani rozmów.
> Stan na: 2026-10-29. Jeśli zmieniasz architekturę albo sposób wdrażania, zaktualizuj ten plik.

## 1. Czym to jest
Jedna aplikacja **Pitayas** na Androida i iPhone'a (Capacitor): ekran startowy z modułami — **Deck** (panel przycisków), **Mango Cam** (kamera jako webcam, aplikacja Mango Cam na komputerze; Wi‑Fi albo kabel USB, na iPhonie przez wtyczkę PitayasUsb, port 8196), **Convert** (konwersja na telefonie), **Media** (pobieranie), **Screen** (telefon jako monitor przez USB), **Gear** (sprzęt komputera przez Decka), **Osint** (katalog osób z konta Pitayas + wyszukiwanie przez Pitayas Osint na komputerze) — oraz ustawienia, konto Pitayas, powiadomienia, panel admina i plan „Co dalej”.
Rdzeń i moduły są pobierane z GitHuba, więc zmiany trafiają do telefonów bez nowej instalacji.

## 2. Zasady od właściciela
- **Tylko aktualizacje rdzenia/modułów (OTA).** Nie wymagaj nowego APK/IPA; moduły mają wykrywać wtyczki natywne (`Capacitor.isPluginAvailable`) i mieć zapas dla powłoki 0.1.0. Nową powłokę wydajesz tylko za zgodą.
- Wygląd: matowy, płaski; natywny Liquid Glass tylko na przyciskach, które stoją w miejscu (pasek startu, pasek modułu, nagłówek strony). Ekrany (Ustawienia, Moduły, Konto, Panel admina…) to **pełne strony z przyciskiem „wstecz”**, nie okienka.
- Gest „wstecz”: przesunięcie od lewej krawędzi (strona zagnieżdżona pokazuje pod spodem poprzednią, bez migania ekranu startowego).
- Nie ogłaszaj w kanale (`manifest.json`) wersji powłoki, zanim jej APK/IPA nie zostanie zbudowane (telefony dostałyby 404).

## 3. Gdzie co leży i jak wydawać
| Co | Jak |
|---|---|
| Zmiana rdzenia/modułu | edytuj `www/core/*` albo `modules/<id>/*`, **podbij wersję** (`core.json` + `CORE_VERSION`; `module.json`), `npm run channel`, commit z `updates/` i `www/`, push na `main` |
| Kanał aktualizacji | `updates/manifest.json` + `updates/core/<ver>/` + `updates/modules/<id>/<ver>/` (generuje `scripts/channel.js`; zostają 4 ostatnie wersje) — telefon czyta go z `raw.githubusercontent.com/Pitayas-Team/Pitayas-Mobile/main/updates/` |
| Nowa powłoka (APK/IPA) | podbij `version` w `package.json`, `versionCode/versionName` w `android/app/build.gradle`, `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` w Xcode; commit, tag `v<wersja>` (np. `v0.3.0-beta`), push → GitHub Actions (`.github/workflows/release.yml`) buduje APK i IPA |
| Z kodu | `npm install`, `npm run channel`, `npx cap sync`, `npx cap open android` |

## 4. Struktura
```
www/index.html        ładowarka rdzenia (wpisuje wersję wbudowaną channel.js)
www/core/             app.js (całość aplikacji), app.css, visi.js (twarz agenta, kopia z modules/agent), admin.js (panel admina, ładowany tylko adminom), egg.js, core.json
modules/<id>/         module.json, module.js, module.css, icon.png (deck, mangocam, convert, media, screen, gear, osint)
www/modules/          kopia modułów wbudowanych w powłokę (generuje channel.js)
www/runners/notifications.js   BackgroundRunner: sprawdzanie powiadomień w tle
scripts/channel.js    składa updates/ i sprawdza zgodność wersji rdzenia
scripts/flags.json    zdalne przełączniki (np. wyłączenie natywnego szkła)
android/              Java: MainActivity (pełny ekran), PitayasDevicePlugin (aplikacja domowa, start po włączeniu, jasność, pełny ekran, instalacja APK), BootReceiver
ios/                  projekt Xcode
native/pitayas-glass  wtyczka iOS: natywne szklane przyciski; native/pitayas-usb – gniazdo dla modułu Screen
updates/              WYNIK channel.js – commituj
```
Moduł Deck kopiuje `render.js`/`render.css` z `Pitayas-Deck/shared` (pole `copyFrom` w `module.json`), a moduł Osint — `sync.js` z `Pitayas-Osint/shared/sync.js`.

**Moduł Osint:** osoby w `localStorage` (`pitayas-osint`), zdjęcia w IndexedDB (`pitayas-osint`/`photos`); synchronizacja z kontem przez `account.pitayas.eu` (`/api/sync/osint` i `osintfoto`; gdy serwer kont w ustawieniach to admin.pitayas.eu, moduł używa account.pitayas.eu — ta sama baza sesji) przy otwarciu, po zmianie i co 60 s. Zakładka „Szukaj” wymaga Pitayas Osint na komputerze (port 8199, `optional`) zalogowanego na to samo konto — szczegóły w `Pitayas-Osint/AGENTS.md` §3b.

**Moduł Agent** (`modules/agent`): okno rozmowy z Pitayas Agent (serwer `https://agent.pitayas.eu/`, w localStorage `pitayas-agent-server` można podać inny) — zakładki Rozmowa (odpowiedzi w tle, karty „Zatwierdź / Odrzuć”), Dziś, Ustawienia (awatar, imię, charakter, połączenia Google/IMAP/Notion/Spotify/Gemini, powiadomienia, Claude Code, pamięć). Token: `api.account()`. Logowanie Google/Spotify otwiera zewnętrzną przeglądarkę (Google blokuje WebView). Twarz agenta to **visi** (github.com/joshkim456/visi, MIT): rdzeń bez Reacta złożony do `modules/agent/visi.js` (`window.PitayasVisi`, WebGL) skryptem `scripts/build-visi.sh [wersja]` + `visi-LICENSE.txt` (skrypt poszerza postać w shaderze – `WIDEN=0.78`, bo visi 0.2.0 rysuje ją węższą niż na obrazkach z README); moduł ładuje go sam. Twarz słucha przy pisaniu, myśli w trakcie odpowiedzi, „mówi” przy nowej wiadomości z nastrojem z `meta.feel` (serwer wycina znacznik `[[warm]]` z odpowiedzi modelu); ustawienia: Twarz/Zdjęcie/Litera, 7 postaci, barwy w kolorze agenta. Bez WebGL zostaje litera. Ten sam module.js/module.css obsługuje stronę agent.pitayas.eu (serwer agenta podaje pliki z tego folderu; `window.PITAYAS_AGENT_WEB`) – zmiana wyglądu działa w obu miejscach. Czcionki marki w module: `sans-*.woff2` (Google Sans Flex), `serif-bold.woff2` (Caladea), licencje w `fonts-OFL.txt`. **Każde płótno visi musi mieć rozmiar z CSS** (inaczej rośnie w nieskończoność – visi bierze szerokość z clientWidth × DPR). Galeria postaci: miniatury rysowane raz na ukrytym płótnie (`face.thumb`) i zwalniane, żeby nie trzymać 7 kontekstów WebGL. Opis serwera: `Pitayas-Agent/AGENTS.md`.

## 5. Jak to działa
- `www/core/app.js` to jeden duży plik: komputery (adresy i porty), moduły, aktualizacje (rdzeń, moduły, powłoka — na Androidzie pobiera APK i otwiera instalator), konto Pitayas, powiadomienia, strony (`openSheet`), gesty, szkło (`syncGlass`), panel admina (`window.PitayasAdmin`, plik `admin.js`).
- **Ekran główny ma trzy zakładki** (`selectTab('home'|'modules'|'account')`, pasek `#navbar`): **Start** (powitanie, nowości, ulubione moduły, komputer), **Moduły** (`renderModules`: otwieranie, gwiazdka, pobieranie, usuwanie), **Konto** (`renderAccount`: logowanie albo dane konta). Dzwonek i Ustawienia są zawsze w prawym górnym rogu; Ustawienia i podstrony to nadal pełne strony (`openSheet`). Ulubione: `localStorage` `pitayas-favs` (brak wpisu = wszystkie zainstalowane). Aplikacja Watch nie ma zakładek – konto otwiera się tam jako strona.
- **Nowości na Starcie** (`renderNews`): karty z serwera kont (`GET api/news`), edytowane w admin.pitayas.eu → „Nowości w aplikacji” albo w Panelu admina w telefonie. Pole `target`: puste = strona z opisem, `tab:modules|account`, `roadmap`, `module:<id>`, `https://…`. Dopóki serwer nie poda listy, działa zapas `scripts/news.json` (kanał, `manifest.news`). Ikony: `assets/nowosci/<id>.webp` → `updates/news/`. Karta znika po 14 dniach; bez nowości stoi tam twarz agenta (`agentFace`, `www/core/visi.js` = kopia z `modules/agent`, robi ją `channel.js`), bez rozmowy.
- **Pasek zakładek** (`#navbar`) jest poza `#home` (position: fixed), więc nie rusza się przy przewijaniu. HTML to matowa pigułka (dotknięcie albo przeciągnięcie). Na iPhonie z iOS 26 w aplikacji **1.0.5+** (`app/src-tauri/plugins/pitayas-native`, Swift) `syncGlass` wysyła jeden element `kind: 'bar'`, a wtyczka stawia w tym miejscu szklaną kapsułę (`GlassTabBar`, `UIGlassEffect`) i szklane przyciski nagłówka; HTML jest wtedy ukryty. Dotknięcie wraca zdarzeniem `pitayas-glass-tap` { id, index }. Aplikacja 1.0.0–1.0.4 nie ma wtyczki (pasek matowy), a stara (Capacitor) ma starszą: trzy szklane przyciski.
- **Podgląd na symulatorze:** wypchnięcie gałęzi `podglad-ios` z workflow `ios-podglad.yml` buduje aplikację na symulator iOS 26 w GitHub Actions i oddaje zrzuty ekranu (artefakt `zrzuty`). Tak sprawdzaj wygląd natywnych rzeczy bez iPhone'a.
- **Pliki poza aplikacją:** Android 1.0.5+ – `PitayasFiles.save` (Pobrane/Pitayas) i `Share` (`PitayasFiles.kt`); iPhone 1.0.5+ – `Share` (arkusz systemowy) i folder Pitayas w aplikacji Pliki. Moduły sprawdzają `isPluginAvailable` i mają zapas dla starszych aplikacji.
- **Moduł Mango Cam w tle** (0.2.4+): po wyjściu z modułu kamera nadaje dalej (localStorage `mango-cam-bg`, domyślnie tak) — wideo przenosi się do ukrytego elementu `.mcam-bg-video` (iPhone i JPEG czytają z niego klatki), a pigułka `.mcam-pill` wraca do modułu (klik kafelka `#tiles [data-open=mangocam]` albo lista aplikacji) lub zatrzymuje kamerę. Po schowaniu całej aplikacji system i tak wstrzymuje aparat (to wymagałoby natywnej usługi). Obrót/kadr ustawia komputer (`{type:'view'}`), szczegóły w `Mango-Cam/mango-cam/README.md`.
- **Moduł Media** nie łączy się z komputerem (program na komputer wycofany): używa serwera `https://pitayas.eu/media/` (konto z dostępem do Media): `auth/me`, `api/analyze`, `api/ticket` z tokenem w `Authorization`, plik z jednorazowego adresu `dl?ticket=…`.
- **Moduł Transfer** (`modules/transfer`): wysyłanie i odbieranie jak na pitayas.eu/transfer; `pt.js` i `qr.js` to kopie z `Pitayas-Transfer/public` (`copyFrom`), `jsqr.js` czyta kody QR z aparatu. Odebrane pliki są zapisywane kawałkami w `DOCUMENTS/Transfer`. Do testów: localStorage `pitayas-transfer-server`, `pitayas-media-server`.
- **Różnice nowej aplikacji (Tauri):** pliki modułów mają inne pochodzenie niż strona (`asset://`), więc `new Worker(plik modułu)` nie działa – patrz `withLocalWorker` w Convert. Widoczność modułów (wszyscy / wybrane konta / wkrótce / wyłączony), nazwy i opisy ustawia się w panelu → Moduły w aplikacji (`modSets` z `GET api/access`); `flags.soon` jest puste i nie używaj go.
- API modułu: `Pitayas.register({ id, probe, open | mount, pause, resume, unmount })`; `api` ma `pc()`, `host()`, `port()`, `url()`, `probe()`, `toast()`, `close()`, `switcher()`, `Plugins`.
- Serwer kont (`https://admin.pitayas.eu/`) daje dostęp do modułów dla testerów, powiadomienia, panel admina i plan.
- **Przerwa techniczna** (status.pitayas.eu, od rdzenia 4.3.20): `refreshAccess()` zapisuje `maintenance` z `/api/access` (`ls` `pitayas-maint`), a `openModule(id)` przy trwającej przerwie pokazuje komunikat zamiast otwierać moduł.

## 6. Testowanie
Telefonu nie masz — rdzeń i moduły sprawdzaj w Chromium: `python3 -m http.server` w folderze projektu, otwórz `/www/index.html` (Playwright, emulacja telefonu/tabletu), ustaw `localStorage` (`pitayas-account`, `pitayas-pcs`, `pitayas-modules`). Do kont użyj lokalnego serwera `Pitayas-Accounts` na osobnym `PITAYAS_HOME`. **Nie sprawdzisz** natywnych rzeczy (Android, iOS, Liquid Glass, USB, pełny ekran) — napisz o tym wprost.

## 7. Znane ograniczenia
- Kod natywny Androida nie jest kompilowany lokalnie (brak SDK) — błędy wychodzą dopiero w GitHub Actions.
- Pełny ekran na Androidzie i natywne szkło wymagają testu na prawdziwym telefonie.

## 8. Zasady wspólne
- **Język:** interfejs, komentarze, opisy zmian i odpowiedzi po polsku. Marka „Pitayas”; kolory: róż pitai `#ff4fa6`, ciemne tło `#121116`.
- **Wygląd:** matowy, spokojny, czytelny — **nie „AI slop”**: bez świecących gradientów w tytułach, poświat pod przyciskami i udawanego szkła w CSS. Prawdziwe szkło tylko natywne (iOS 26) na elementach, które się nie ruszają.
- **Pitaya Core:** folder `core/` w aplikacji to **kopia** z projektu `Pitayas-Core`. Nie edytuj jej w aplikacji — zmieniaj w `Pitayas-Core` i uruchom `~/Pitayas-Projects/ADMIN/sync-core.sh`. Każda aplikacja rejestruje się w `~/.config/Pitayas/apps/<id>.json` i wystawia kanał sterowania (kontrakt Core 0.2, dla przyszłego Pitaya Hub).
- **Lista zmian:** po **każdej** zmianie w aplikacji dopisz wpis: `node ~/Pitayas-Projects/ADMIN/changelog.js add <id> <feature|fix|change> "opis po polsku"`. `<id>` = nazwa folderu bez „Pitayas-”, małymi literami (np. `screen`, `mobile`, `accounts`, `admin`, `website`). Wpisy trafiają do opisu wydania na GitHubie.
- **Git:** commity jako właściciel (`Pitayas <inbox@rakunek.com>`), krótki opis po polsku, **bez** `Co-Authored-By` i wzmianek o narzędziach AI. Push tylko na bieżącą gałąź, bez force-push bez zgody.
- **Budowanie i wydania:** nie buduj, nie pakuj i nie publikuj wersji bez wyraźnej prośby właściciela. Wydania robi **Pitayas Admin** (`ADMIN/cli.js`, GitHub Releases organizacji Pitayas-Team). Po budowie nie uruchamiaj aplikacji właściciela.
- **Sekrety:** hasła, tokeny, klucze i pliki `.env` nigdy do kodu, logów, commitów ani rozmów.
- **Uczciwość:** nie masz telefonu, iPhone'a ani Windowsa — wyraźnie napisz, czego nie dało się sprawdzić, zamiast twierdzić, że działa.
- **Praca na serwerze:** projekty leżą w `~/Pitayas-Projects` na serwerze rakunek.com (kopia na komputerze właściciela to zapas). Nie startuj zbędnych procesów w tle ani dodatkowych sesji/agentów.

## swc-ios – aplikacja „SwC Gry” (Szkoła w Chmurze), 2026-11-19
- Budowana tylko workflow `.github/workflows/swc-ios.yml` (ręcznie, bez podpisu – AltStore/SideStore). Od 0.5.0 workflow dokłada (tylko w tej kompilacji, projekt Pitayas bez zmian): wtyczkę `swc-ios/native/SwcAppPlugin.swift` (klucz urządzenia do wspólnych danych), rozszerzenie z widżetami `swc-ios/native/SwcWidgets/` (WidgetKit, iOS 17+, „Passa” i „Otwarte stoły”, Liquid Glass na przezroczystym ekranie iOS 26) – przez `swc-ios/native/add-native.rb` (gem xcodeproj) – oraz skrypt tła Background Runnera `swc-ios/public/runners/swc-inbox.js` (etykieta `com.pitayas.swc.inbox`).
- Widżety w `SwcWidgets.swift`: „Passa”, „Otwarte stoły” i „Chmurkowy pupil” (od 2026-11-26; dane `pet` z serwera SwC, obrazki PNG pobiera i cache'uje `SwcPetImg` w App Group; niezbudowane, kod pisany bez kompilatora).
- Wspólne dane aplikacji i widżetu: App Group `group.com.pitayas.swc`; AltStore/SideStore zmieniają identyfikator – kod czyta prawdziwy z `ALTAppGroups` w Info.plist. Paczka jest podpisywana „ad hoc” z uprawnieniami (`App.entitlements`, `SwcWidgets.entitlements`), żeby AltStore/SideStore je przeniosły. Z widżetem aplikacja zajmuje 2 identyfikatory darmowego konta Apple.
- W SwC nie ma pytania o sieć lokalną (workflow wyłącza `requestLocalNetworkAccess()` w AppDelegate tej kompilacji).
- Kod natywny pisany bez Maca – pierwsza kompilacja pokaże ewentualne błędy. Nie sprawdzone na iPhonie.
- **Start i brak sieci (2026-11-19):** Capacitor 8 otwiera `server.errorPath` (`swc-ios/public/index.html`) przy każdym nieudanym wczytaniu, także przerwanym (kod -999 / WebKit 102: przekierowanie na serwer testowy, szybkie stuknięcie). `SwcAppPlugin.swift` (`SwcNavGuard`) podmienia `navigationDelegate` na nakładkę, która takie błędy pomija, a resztę przekazuje Capacitorowi. `index.html`: najpierw „Łączę ze Szkołą w Chmurze” (ciche próby ~9 s), dopiero potem „Brak połączenia”; sprawdza dalej co 5 s, po zdarzeniu `online` i po powrocie do aplikacji – po odpowiedzi serwera wchodzi sam (bez restartu). Sprawdzanie: `fetch(..., { mode: 'no-cors' })` (strona aplikacji ma pochodzenie `capacitor://localhost`, serwer nie wysyła CORS – dlatego stary ekran nigdy nie wracał). Cel = ostatni serwer z `SwcApp.status().server` (zapisuje go strona przez `setServer`), przycisk „Połącz z oficjalnym serwerem”. `offline.html` tylko przekierowuje na `index.html`.
- Grafiki ekranu (`public/img/chmurka.png`, `brak-sieci.png`, `polaczono.png`) i `Splash.png` (chmurka z logo na granacie `#113f87`, 2732×2732) to rendery z Blendera na serwerze: `~/swc-render/app-offline.py` (`MODE=logo|off|on`), `~/swc-render/render-app.sh`; kontur logo i wygaszenie końców kabli dokłada PIL. Czcionka Sen jest w paczce (`public/fonts/`). Kolor tła aplikacji: `#113f87`.
- **Widżety:** dane przykładowe tylko w galerii widżetów; bez klucza albo przy 401/403 widżet prosi o połączenie (`SwcNotLinked`); znacznik „🧪 Testowy”, gdy `base` nie jest `swc.pitayas.eu`. Wtyczka ma nowe metody `setServer`, `clear` (a `status` zwraca `base` i `server`).
