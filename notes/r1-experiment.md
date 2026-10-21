# Eksperyment R1: co się dzieje z requestem, gdy handler `page.route()` rzuca wyjątek

Data: 2026-10-21. Lokalny serwer HTTP liczył żądania `POST /api/v1/orders`. Żywe API nie brało udziału. Strona miała przycisk wysyłający `fetch('/api/v1/orders', { method: 'POST' })`, a handler `page.route('**/api/v1/orders')` rzucał `ReferenceError` przed `route.fulfill()`.

| Środowisko | Próby | POST dotarł do serwera | Pozostałe |
|---|---|---|---|
| Biblioteka Playwright 1.62.1 (`playwright-core`, Chrome) | 4 | 0 | request zawisł bez odpowiedzi, wyjątek jako unhandled rejection |
| Playwright MCP, `browser_run_code_unsafe` (wersja w tej sesji) | 4 | 1 | 3 razy request zawisł; wywołanie narzędzia kończyło się błędem `ReferenceError` |

Dodatkowo w obecnym Playwright MCP `setTimeout` jest dostępny w `browser_run_code_unsafe` (`typeof setTimeout === 'function'`), więc warunek z incydentu S05L03 (handler odwołujący się do `setTimeout`) dziś się nie odtwarza.

W kodzie Playwright 1.62.1 `RouteHandler.handle()` przekazuje wyjątek dalej (`lib/coreBundle.js`, okolice linii 59746). Do sieci przez `_innerContinue(true)` idzie request, którego żaden handler nie obsłużył (`fallback()` na dnie stosu albo brak pasującej trasy).

Wniosek na slajd: zachowanie po wyjątku w handlerze nie jest gwarancją w żadną stronę. W bibliotece request zawisał, przez MCP raz poszedł do sieci. Dlatego handler nie może rzucać (try/catch i `route.abort()`), zapis blokuje fail-closed guard, a po zestawie robimy audyt backendu.

Skrypty eksperymentu leżały w scratchpadzie sesji i nie są częścią prezentacji.
