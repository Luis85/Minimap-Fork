# 131: Auch mittlere Entwürfe kommen bei den Unit-Tests an die 20 Minuten

**What to build:** Kein Entwurf wird rot, nur weil seine betroffenen Unit-Tests auf einem langsamen Rechner länger als 20 Minuten brauchen.

**Type:** bug

**Status:** ready-for-agent

Folgt auf Fork #59 (große Entwürfe in drei Teilen).

## Befund

Fork #60 ändert 16 Dateien, darunter wenige unter `src/main`, und wählt damit 1.087 von 4.917 Testdateien. `draftTestParts` (`scripts/lib/draft-tests.mjs`) gibt dafür einen Teil, denn nur `src/shared` und mehr als 100 Module zählen als groß. Derselbe Code brauchte im Lauf 53273680151 knapp 17 Minuten; im Lauf 53277120971 endete er nach 20, ohne einen roten Test. Viele der gewählten Tests liegen unter `tests/unit/main/app` und sind langsam. Andere kleine Entwürfe brauchten 3 bis 10 Minuten.

## Abnahmekriterien

- [x] Die Zahl der Teile richtet sich nach dem, was wirklich läuft, oder nach einer einfachen Regel, die Fälle wie Fork #60 erfasst. Kleine Entwürfe belegen weiter nur einen Rechner.
  - Prüfung: critical · Unit-Test mit den geänderten Dateien von Fork #60 und einem kleinen Entwurf
  - Beleg: test · `tests/unit/scripts/test-reach.test.ts` am Code dieses Repositorys: Dateien wie in Fork #60 mehr als ein Teil, ein kleiner Entwurf einer; `draft-tests.test.ts` für die Schwelle und die Verteilung der Leser
- [ ] Kein Teil eines solchen Entwurfs braucht länger als 14 Minuten. Die Grenze von 20 Minuten und die Auswahl der Tests bleiben.
  - Prüfung: critical · zwei CI-Läufe

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02, weiterer Fall: Fork #66, Lauf 53290423713, Teil 1 von 3, nach 20 Minuten abgebrochen, kein roter Test. Seine 1.279 betroffenen Testdateien waren nach 10 Minuten grün. Danach fuhr dieser Teil allein noch die Tests, die geänderte Dateien als Daten lesen, und kam damit in 8,5 Minuten nicht zu Ende; die Regeltests fehlten noch.
- 2027-01-02, gebaut: „Umfang“ zählt die erreichten Tests aus den Importen im Quelltext. Für Fork #60 ergibt das 1.085, Vitest wählte 1.087. Je 700 Tests gibt es einen Teil, höchstens vier; die Leser verteilen sich auf alle Teile. Die alte Regel über `src/shared` und mehr als 100 Module entfällt: Ein Entwurf dort bekommt einen bis vier Teile statt immer drei.
- 2027-01-02, Kosten: Ein Entwurf, der fast alles trifft, belegt einen Runner mehr als bisher. Die Rechenzeit der Tests bleibt gleich, dazu kommt je Teil etwa eine Minute zum Einrichten.
- 2027-01-02, offen: Das zweite Kriterium zeigt sich erst an Entwürfen nach dem Merge, denn dieser hier läuft selbst in einem Teil. Fork #60 und #66 sind die passenden Fälle.
- 2027-01-02, nach der Durchsicht des Delivery Managers: Schwelle von 900 auf 700 gesenkt. Gleichmäßig gerechnet wären 900 Dateien auf dem langsamen Runner von Fork #60 16 bis 17 Minuten gewesen, 700 sind rund 13. Der Test am Code dieses Repositorys verlangt nur noch mehr als einen Teil.
