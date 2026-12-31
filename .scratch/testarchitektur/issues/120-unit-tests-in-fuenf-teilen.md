# 120: Die Unit-Tests der CI laufen in fünf statt vier Teilen

**What to build:** Ein langsamer Runner lässt die Unit-Tests unter Linux nicht mehr an der Zeitgrenze scheitern.

**Type:** bug

**Status:** ready-for-agent

Verwandt: testarchitektur/72 (Aufteilung und Zusammenführen)

## Befund

Teil 3 von 4 brauchte in drei Läufen am 31.12.2026 10,2, 14,6 und über 15 Minuten. Im dritten (Lauf 52882466484, #448) waren alle 13.896 Tests grün, dann brach die Grenze von 15 Minuten den Job ab. Dieselben Tests brauchten dort zusammen rund anderthalbmal so lang wie im schnellsten Lauf.

## Entscheidung

Fünf Teile, die Grenze bleibt bei 15 Minuten (Projektleitung, 31.12.2026). Kein Test fällt weg. Die Zahl der Teile steht nur noch in `matrix`.

## Acceptance criteria

- [x] Die CI teilt die Unit-Tests unter Linux in fünf Teile, der Sammeljob führt alle zusammen.
  - Prüfung: standard · Unit-Test über den Workflow · `tests/unit/scripts/ci-workflows.test.ts`
- [ ] Im Lauf des Pull Requests laufen zusammen so viele Tests wie vorher in vier Teilen, und jeder Teil bleibt unter 15 Minuten.
  - Prüfung: review · Zahlen der Jobs im Lauf
