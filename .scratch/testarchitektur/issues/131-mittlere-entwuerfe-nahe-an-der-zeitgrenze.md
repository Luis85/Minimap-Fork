# 131: Auch mittlere Entwürfe kommen bei den Unit-Tests an die 20 Minuten

**What to build:** Kein Entwurf wird rot, nur weil seine betroffenen Unit-Tests auf einem langsamen Rechner länger als 20 Minuten brauchen.

**Type:** bug

**Status:** ready-for-agent

Folgt auf Fork #59 (große Entwürfe in drei Teilen).

## Befund

Fork #60 ändert 16 Dateien, darunter wenige unter `src/main`, und wählt damit 1.087 von 4.917 Testdateien. `draftTestParts` (`scripts/lib/draft-tests.mjs`) gibt dafür einen Teil, denn nur `src/shared` und mehr als 100 Module zählen als groß. Derselbe Code brauchte im Lauf 53273680151 knapp 17 Minuten; im Lauf 53277120971 endete er nach 20, ohne einen roten Test. Viele der gewählten Tests liegen unter `tests/unit/main/app` und sind langsam. Andere kleine Entwürfe brauchten 3 bis 10 Minuten.

## Abnahmekriterien

- [ ] Die Zahl der Teile richtet sich nach dem, was wirklich läuft, oder nach einer einfachen Regel, die Fälle wie Fork #60 erfasst. Kleine Entwürfe belegen weiter nur einen Rechner.
  - Prüfung: critical · Unit-Test mit den geänderten Dateien von Fork #60 und einem kleinen Entwurf
- [ ] Kein Teil eines solchen Entwurfs braucht länger als 14 Minuten. Die Grenze von 20 Minuten und die Auswahl der Tests bleiben.
  - Prüfung: critical · zwei CI-Läufe

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
