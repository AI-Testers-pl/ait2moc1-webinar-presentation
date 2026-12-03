# Mockowanie API w erze agentów AI

Prezentacja na webinar AI_Testers 2: 67 slajdów, 184 stany, 78,75 minuty treści i slajd „Pytania” na około 10 minut Q&A.

## Slajdy w PDF

**[mockowanie-api-w-erze-agentow-ai.pdf](mockowanie-api-w-erze-agentow-ai.pdf)** pozwala przejrzeć prezentację bez uruchamiania, także bezpośrednio na GitHubie. Każdy slajd jest w stanie końcowym, a slajdy ze zmieniającymi się scenami mają osobną stronę na każdą scenę (razem 87 stron). Animacje, notatki i edytor działają tylko w wersji HTML.

Po zmianach w slajdach wygeneruj PDF ponownie: `npm install`, potem `npm run pdf` (potrzebny Chrome).

## Uruchomienie

Otwórz `index.html` w Chrome lub Edge. Wszystko działa lokalnie, bez internetu i bez instalowania pakietów. Pełny ekran włącza klawisz **F**.

| Klawisz | Działanie |
|---|---|
| →, ↓, Page Down, Spacja, Enter, klik | Kolejny element, potem slajd |
| ←, ↑, Page Up, Backspace | Cofnięcie elementu, potem slajdu |
| F | Pełny ekran |
| E | Edytor tekstów i pozycji (Esc zamyka) |
| O | Notatki z czasem, głównym wnioskiem i tym, co powiedzieć przy każdym kliknięciu |
| R | Powtórzenie wejścia bieżącego slajdu |
| Home / End | Początek / koniec |

Cofnięcie i wejście z adresu `#id-slajdu` pokazują stan końcowy, a każde kliknięcie przerywa trwającą animację. `index.html?motion=off` wyłącza ruch, a `?particles=low` zmniejsza liczbę cząsteczek pyłu. Przy spadkach płynności pył zmniejsza się też sam.

## Scenariusz

| Część | Czas | Treść |
|---|---|---|
| Otwarcie | ok. 5,5 min | okładka, o mnie, hak z opisu kursu, cena kontroli, tydzień w liczbach |
| 01 Dubler backendu | ok. 7 min | przypomnienie podstaw, `page.route()`, pierwsza pętla z agentem |
| 02 Dane na zawołanie | ok. 9 min | Faker, HAR, skill `har-to-mock`, migawka kontraktu |
| 03 Gdy sieć zawodzi | ok. 10 min | kody HTTP, 500 kontra `abort()`, bramka, `route.fetch()` |
| 04 Mock, który pamięta | ok. 7 min | koszyk ze stanem, LIFO, `storageState` |
| 05 Kontrakt | ok. 8 min | quiz „84 testy”, `/v3/api-docs`, dryf, walidacja mocków (poza kursem) |
| 06 Od doświadczeń do reguł | ok. 9 min | CLAUDE.md, skille, hooki, subagenci |
| 07 Zielone lokalnie, czerwone w CI | ok. 7,5 min | sharding, koszt, diagnoza |
| 08 Prawdziwe zamówienie | ok. 12 min | incydent, co wiemy, `writeGuard`, zakres guarda, warstwy obrony |
| Zakończenie | ok. 3,5 min | co zostaje, cytat, pytania, podziękowanie |

Pętle z agentem (Zlecenie, Propozycja, Problem, Poprawka, Dowód) są w rozdziałach 1–4. Rozdział 6 pokazuje, gdzie te doświadczenia zapisaliśmy.

## Motyw „Przechwycone”

Pył w tle to spokojna dekoracja marki AI_Testers i nie oznacza ruchu sieciowego. Większe kropki ze smugą to konkretne requesty między przeglądarką, `page.route()`, guardem i API. Zielona linia to droga, którą request przeszedł, a czerwona przerywana z ✕ to odcinek, do którego nie dotarł. Pasek Network w prawym górnym rogu pokazuje requesty slajdu, na części slajdów ze źródłem odpowiedzi: `mock`, `guard` albo `real`. Etykieta „Mock” nad trasą requestu oznacza, że odpowiedział mock.

## Fakty i dowody

- `notes/drift-analysis.md`: analiza statyczna do quizu „84 testy”, test po teście.
- `notes/r1-experiment.md`: lokalny eksperyment z wyjątkiem w handlerze `page.route()` (Playwright 1.62.1 i Playwright MCP).
- `notes/checkMocks.mjs`: walidacja `products.json` względem `ProductDto` z `/v3/api-docs`, ta sama co na slajdzie.

## Zrzuty aplikacji

Ekrany sklepu pochodzą z prawdziwej aplikacji kursu (aitesters.byst.re). Stany błędów, koszyka i checkoutu powstają przez te same mocki `page.route()` co w testach kursu. Prawdziwy koszyk i zamówienia pozostają nietknięte, a skrypt porównuje koszyk przed zrzutami i po nich.

```sh
npm install
APP_USER=… APP_PASS=… APP_ADMIN_USER=… APP_ADMIN_PASS=… npm run capture
```

`assets/app/shots.js` zawiera pozycje elementów (np. przycisku Add to Cart) i treść alertu checkoutu. Na ich podstawie kursor, requesty i lupy trafiają w prawdziwe miejsca na zrzutach. Danych logowania nie zapisujemy w plikach.

## Edycja

Treść, notatki, czasy i kod są w `slides.js`. Pomocnicze funkcje (`card`, `callout`, `phases`, `loopSlide`, `shotFrame`, `zoom`, `netStrip`, `terminal`) budują elementy slajdów. Kroki odsłaniania opisują atrybuty `data-reveal` (pojawia się od kroku) i `data-until` (znika od kroku). Animacje są w `motion.js`, pył i requesty w `field.js`.

Poprawki z edytora E zapisują się w przeglądarce. **Eksportuj zmiany** zapisuje je do pliku. Zapisz go jako `text-overrides.js` obok `index.html`, żeby przenieść poprawki na inny komputer.

## Kontrole

```sh
npm test                                      # nawigacja, edytor, pole cząsteczek
npm run validate                              # kroki, notatki, czas 80 min, zasady redakcyjne, lokalne zasoby
node scripts/check-browser.mjs [katalog]      # każdy stan na file:// w Chrome, opcjonalnie ze zrzutami
```

Przed webinarem zrób próbę na docelowym laptopie z udostępnianiem ekranu na platformie webinaru. Sprawdź płynność i czytelność zrzutów po stronie widza.
