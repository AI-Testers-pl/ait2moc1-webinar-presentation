# Mockowanie API w erze agentów AI

Prezentacja na webinar AI_Testers 2 (około 80 minut treści i 10 minut Q&A). Etap A: 6 slajdów wzorcowych do przeglądu przed pełną treścią.

## Uruchomienie

Otwórz `index.html` w Chrome lub Edge. Wszystko działa lokalnie, bez internetu i bez instalowania pakietów. Pełny ekran włącza klawisz **F**.

| Klawisz | Działanie |
|---|---|
| →, ↓, Page Down, Spacja, Enter, klik | Kolejny element, potem slajd |
| ←, ↑, Page Up, Backspace | Cofnięcie elementu, potem slajdu |
| F | Pełny ekran |
| E | Edytor tekstów i pozycji (Esc zamyka) |
| O | Notatki z czasem i głównym wnioskiem slajdu |
| R | Powtórzenie wejścia bieżącego slajdu |
| Home / End | Początek / koniec |

Cofnięcie i wejście z adresu `#id-slajdu` pokazują stan końcowy, a każde kliknięcie przerywa trwającą animację. `index.html?motion=off` wyłącza ruch, a `?particles=low` zmniejsza liczbę cząsteczek pyłu. Przy spadkach płynności pył zmniejsza się też sam.

## Motyw „Przechwycone”

Pył w tle to spokojna dekoracja marki AI_Testers i nie oznacza ruchu sieciowego. Większe kropki ze smugą to konkretne requesty między przeglądarką, `page.route()`, guardem i API. Pasek Network w prawym górnym rogu pokazuje requesty slajdu ze źródłem odpowiedzi: `mock`, `guard` albo `real`.

## Zrzuty aplikacji

Ekrany sklepu pochodzą z prawdziwej aplikacji kursu (aitesters.byst.re). Stany błędów i koszyka powstają przez te same mocki `page.route()` co w testach kursu, więc prawdziwy koszyk i zamówienia pozostają nietknięte. Skrypt porównuje koszyk przed zrzutami i po nich.

```sh
npm install                                   # playwright-core, tylko do zrzutów i testów przeglądarkowych
APP_USER=… APP_PASS=… npm run capture         # zapisuje assets/app/*.jpg i assets/app/shots.js
```

`shots.js` zawiera pozycje elementów (np. przycisku Add to Cart). Na ich podstawie kursor i requesty trafiają w prawdziwe miejsca na zrzutach. Danych logowania nie zapisujemy w plikach.

## Edycja

Treść, notatki, czasy i kod są w `slides.js`. Pomocnicze funkcje (`codeWindow`, `appFrame`, `netStrip`, `zoom`) budują elementy slajdów. Kroki odsłaniania opisują atrybuty `data-reveal` (pojawia się od kroku) i `data-until` (znika od kroku), a fokus kodu `data-steps`. Animacje są w `motion.js`, pył i requesty w `field.js`.

Poprawki z edytora E zapisują się w przeglądarce. **Eksportuj zmiany** zapisuje je do pliku. Zapisz go jako `text-overrides.js` obok `index.html`, żeby przenieść poprawki na inny komputer.

## Kontrole

```sh
npm test                                      # nawigacja, edytor, pole cząsteczek
npm run validate                              # kroki, notatki, zasady redakcyjne, lokalne zasoby
node scripts/check-browser.mjs [katalog]      # każdy stan na file:// w Chrome, opcjonalnie ze zrzutami
```

Przed webinarem zrób próbę na docelowym laptopie z udostępnianiem ekranu na platformie webinaru. Sprawdź płynność i czytelność kodu po stronie widza.
