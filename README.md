# Mockowanie API w erze agentów AI

Prezentacja na webinar AI_Testers 2

## Slajdy w PDF

**[mockowanie-api-w-erze-agentow-ai.pdf](mockowanie-api-w-erze-agentow-ai.pdf)** pozwala przejrzeć prezentację bez uruchamiania, także bezpośrednio na GitHubie. Każdy slajd jest w stanie końcowym, a slajdy ze zmieniającymi się scenami mają osobną stronę na każdą scenę (razem 87 stron). Animacje, notatki i edytor działają tylko w wersji HTML.

## Co jest w prezentacji

Webinar przechodzi przez tydzień mockowania z kursu AI_Testers 2: od pierwszego `page.route()` do blokady zapisów, która działa nawet wtedy, gdy zawiedzie prompt. Poniżej streszczenie każdej części i lekcje kursu, które rozwijają jej temat. Opisy lekcji, slajdy i prompty są w repozytorium [ait2moc1-mocking-opisy-lekcji](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji).

Pierwsze cztery rozdziały zawierają pętle z agentem. Każda pokazuje zlecenie, propozycję agenta, problem, poprawkę i dowód, że poprawka działa.

### Otwarcie

Trzy stany sklepu, które na prawdziwym backendzie trudno wywołać: błąd 500, żądanie wstrzymane na trzy sekundy i pusta lista produktów. W teście ustawiamy je na żądanie. Ta kontrola ma swoją cenę: mock nie wie, że backend zmienił kontrakt, a agent nie zawsze trzyma się promptu. Tydzień w liczbach to wzrost od 1 do 84 testów, 5 skilli, 2 hooki, 4 shardy w CI i 1 prawdziwe zamówienie.

### Dubler backendu

Przypomnienie dla osób spoza tygodnia mockowania. Pięć rodzajów dublerów (dummy, stub, fake, mock, spy) i wniosek, że odpowiedzi z `page.route()` to zwykle stuby. Schemat przechwycenia: `route.fulfill()` odpowiada zamiast backendu, `route.fallback()` oddaje request handlerowi niżej, a `route.continue()` wysyła go do sieci. Pierwszy mock rejestrujemy przed `goto()`, bo request o listę produktów wychodzi już podczas nawigacji. Pierwsza pętla z agentem naprawia test zakładający kolejność produktów. Po niej trzy pytania do zadania po każdej zmianie agenta i zestawienie, kiedy mockowanie się opłaca, a kiedy nie.

Lekcje uzupełniające:

- [S01L01 Mockowanie - teoria](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s01l01-mockowanie-teoria)
- [S01L06 Tworzymy pierwsze testy na mockach](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s01l06-pierwsze-testy-na-mockach)

### Dane na zawołanie

Skąd brać dane dla mocka. Generator z Fakerem tworzy 200 produktów jedną funkcją. Losuje to, co nieistotne, a test ustawia pola, które sprawdza. Poproszony o analizę generatora agent znalazł błąd, którego typecheck nie widzi: `updatedAt` bywał wcześniejszy niż `createdAt`. Losowe dane też muszą spełniać reguły aplikacji i API, co pokazują przykłady za krótkiego imienia i formatu kodu pocztowego. Ruch nagrywamy do HAR, a skill `har-to-mock` odświeża `products.json` z prawdziwego API. Agent chciał przy okazji usunąć nagrywanie potrzebne do diagnozy, stąd wniosek, że skill jest instrukcją dla agenta, a nie systemem uprawnień. Rozdział zamyka porównanie trzech źródeł danych: Fakera, HAR i `products.json` jako migawki kontraktu.

Lekcje uzupełniające:

- [S01L02 Tworzymy generator danych z Faker.js](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s01l02-generator-danych-faker)
- [S01L03 Tworzymy plik CLAUDE.md](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s01l03-plik-claude-md)
- [S02L01 Pliki HAR i dynamiczne mocki z Claude Code](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s02l01-pliki-har-i-dynamiczne-mocki)
- [S02L04 Tworzymy skill do aktualizacji mocków z plików HAR](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s02l04-skill-har-to-mock)

### Gdy sieć zawodzi

Kontrolowane awarie zamiast czekania, aż zdarzą się same. Każdy kod HTTP daje w UI inną scenę: 500 kończy się komunikatem po czterech próbach, 401 przekierowaniem na `/login`, a brak towaru to stan biznesowy, nie awaria. Kody bierzemy z kontraktu API, bez wymyślania statusów, których API nie zwraca. W pętli z agentem agent najpierw obserwuje każdy stan przez Playwright MCP. Znaleziony przy tym błąd aplikacji zgłaszamy, zamiast utrwalać go w asercji. Status 500 i `route.abort()` dają ten sam ekran, ale test potrzebuje innego dowodu: odpowiedzi ze statusem albo zdarzenia `requestfailed`. Dalej licznik w domknięciu (dwa razy abort, za trzecim razem dane) i bramka, dzięki której asercja trafia w stan „Processing...” bez `waitForTimeout`. Na koniec `route.fetch()`, czyli prawdziwa odpowiedź z API z jednym polem podmienionym w teście.

Lekcje uzupełniające:

- [S03L03 Manualne mocki w przeglądarce](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s03l03-manualne-mocki-w-przegladarce)
- [S03L04 Mockujemy negatywne kody HTTP](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s03l04-negatywne-kody-http)
- [S04L01 Mockujemy problemy z siecią w testach](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s04l01-problemy-z-siecia-w-testach)
- [S05L03 Automatyzujemy stronę zamówienia z agentem](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l03-automatyzujemy-checkout-z-agentem)

### Mock, który pamięta

Koszyk ma pięć endpointów, więc zaczynamy od ich mapy z nagrania `cart.har`. Po pierwszym dodaniu produktu przycisk Update Cart wysyła PUT, nie POST. Mock koszyka trzyma stan w domknięciu: POST dopisuje pozycję, GET oddaje to, co zbudowały wcześniejsze requesty, a każdy test dostaje własny, pusty koszyk. Audyt po tygodniu pracy pokazuje, że 9 zielonych testów nie dowodziło jakości kodu: gałąź POST nie miała testu, a trace nigdy nie powstawał. Kolejność rejestracji tras ma znaczenie, bo ostatnio zarejestrowana trasa sprawdza request pierwsza. Na koniec `storageState`: zamiast osobnego logowania w 29 testach, na które API odpowiadało 429 Too Many Requests, są dwa logowania na przebieg.

Lekcje uzupełniające:

- [S04L02 Pokrywamy mockami koszyk zakupowy](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s04l02-mocki-koszyka-zakupowego)
- [S04L03 Robimy refactor kodu z Claude Code](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s04l03-refactor-z-claude-code)
- [S04L04 Implementujemy storageState](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s04l04-storagestate)

### Kontrakt

Quiz: backend zmienia nazwę pola `stockQuantity`. W ilu z 84 testów asercja zależy od prawdziwej odpowiedzi API z tym polem? W żadnym. To wynik analizy kodu z kursu, nie pomiar. Zestaw na mockach potwierdza zachowanie frontendu, ale o zgodności z API nic nie mówi. Kontrakt leży pod `/v3/api-docs` i już dziś widać w nim dryf: frontend wysyła przy rejestracji pole `roles`, którego nie ma w `UserRegisterDto`. Walidacja mocków względem schematu jest poza kursem (skrypt w `notes/checkMocks.mjs`). Rozdział zamyka zestawienie czterech sposobów pilnowania mocków.

Lekcje uzupełniające:

- [S02L04 Tworzymy skill do aktualizacji mocków z plików HAR](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s02l04-skill-har-to-mock)
- [S05L03 Automatyzujemy stronę zamówienia z agentem](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l03-automatyzujemy-checkout-z-agentem)
- [S05L06 Rozwiązanie pracy domowej](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l06-rozwiazanie-pracy-domowej)

### Od doświadczeń do reguł

Gdzie zapisać to, czego nauczyły pętle z agentem. CLAUDE.md jest zawsze w kontekście, skill to procedura ładowana na żądanie, hook uruchamia kod przy skonfigurowanym zdarzeniu agenta, a kod testów blokuje niezależnie od agenta. Agent najpierw ogląda aplikację przez Playwright MCP, a dopiero potem pisze lokatory i asercje. CLAUDE.md urósł w ciągu tygodnia z 89 do 592 linii, dlatego procedury przenosimy do skilli. Slajdy pokazują pięć skilli z kursu i dwa hooki: PreToolUse blokuje `git push --force`, a Stop nie pozwala zakończyć pracy z błędem typecheck. Na koniec lider i czterech subagentów, którzy równolegle pisali testy panelu admina (z 48 do 76 testów).

Lekcje uzupełniające:

- [S01L03 Tworzymy plik CLAUDE.md](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s01l03-plik-claude-md)
- [S02L03 Tworzymy pierwszy skill w Claude Code](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s02l03-pierwszy-skill)
- [S03L02 Tworzymy własne hooki w Claude Code](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s03l02-hooki-w-claude-code)
- [S05L03 Automatyzujemy stronę zamówienia z agentem](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l03-automatyzujemy-checkout-z-agentem)
- [S05L04 Piszemy testy panelu admina z subagentami](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l04-panel-admina-z-subagentami)

### Zielone lokalnie, czerwone w CI

Zestaw w CI dzielimy na 4 shardy, a `merge-reports` składa z nich jeden raport HTML. Sharding ma koszt: cztery maszyny pracują łącznie dłużej niż jeden runner, więc opłaca się dopiero przy długim zestawie. Potem celowo zepsuty test (dwa produkty z tym samym ID) i diagnoza krok po kroku: raport, zrzut ekranu, trace, Error Context dla agenta, odtworzenie lokalnie, HAR i Playwright MCP. Wniosek: diagnoza zaczyna się od dowodów, więc artefakty muszą istnieć, zanim test padnie.

Lekcje uzupełniające:

- [S04L05 Praca domowa](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s04l05-praca-domowa)
- [S05L01 Sharding testów na CI](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l01-sharding-testow-w-ci)
- [S05L02 Debugujemy failujące testy](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l02-debugowanie-failujacych-testow)

### Prawdziwe zamówienie

Incydent z kursu. Podczas eksploracji checkoutu przez Playwright MCP zakaz w prompcie nie zatrzymał zapisu. Handler trasy rzucił wyjątek, a `POST /api/v1/orders` dotarł do żywego API i utworzył prawdziwe zamówienie. To obserwacja z jednej sesji MCP, nie ogólna reguła Playwrighta. Lokalne powtórki dały różne wyniki, więc zachowanie po wyjątku nie jest gwarancją w żadną stronę, a handler nie może rzucać. Slajdy pokazują, którędy request mija mock: przez wyjątek, `continue()`, za późną rejestrację trasy albo pusty `fallback()`. Odpowiedzią jest `writeGuard`, auto fixture, który niezamockowany zapis z listy kończy kontrolowanym błędem 500. Guard łapie tylko requesty, które zejdą do niego przez `fallback()`. `continue()` go omija, a zapisów koszyka guard nie obejmuje. Zielony raport nie wystarczy, dlatego blokadę potwierdza osobny spec i audyt stanu backendu. Rozdział zamykają warstwy obrony, od promptu do audytu.

Lekcje uzupełniające:

- [S05L03 Automatyzujemy stronę zamówienia z agentem](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l03-automatyzujemy-checkout-z-agentem)
- [S05L04 Piszemy testy panelu admina z subagentami](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l04-panel-admina-z-subagentami)
- [S05L06 Rozwiązanie pracy domowej](https://github.com/AI-Testers-pl/ait2moc1-mocking-opisy-lekcji/tree/master/opisy_lekcji/ait2moc1s05l06-rozwiazanie-pracy-domowej)

### Zakończenie

Pięć wniosków do zabrania. Mock daje kontrolę nad stanami, których backend nie da na życzenie. Mock nie wie o zmianie kontraktu, więc pilnujemy go walidacją i migawkami. Agent przyspiesza pracę, ale obserwację, plan i diff oceniasz Ty. Reguły zapisujemy tam, gdzie zadziałają: w CLAUDE.md, skillu, hooku albo kodzie. Zapisy blokujemy w kodzie testów, bo prompt nie jest zabezpieczeniem.
