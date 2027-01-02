# 132: Die Unit-Tests der CI laufen in sechs statt fünf Teilen

**What to build:** Ein langsamer Runner lässt die Unit-Tests unter Linux auch mit den seit Jahresende dazugekommenen Tests nicht an der Zeitgrenze scheitern.

**Type:** bug

**Status:** ready-for-agent

Verwandt: testarchitektur/72 (Aufteilung und Zusammenführen), testarchitektur/120 (fünf statt vier Teile)

## Befund

Teil 4 von 5 brauchte in acht vollen Läufen am 01. und 02.01.2027 zwischen 8,9 und 14 Minuten. Im Lauf 53277991418 (#488) brach die Grenze von 15 Minuten ihn ab: Alle Testdateien waren nach 834 Sekunden fertig und der Bericht hochgeladen, der Abbruch traf das Aufräumen danach. Teil 1 von 5 kam im selben Lauf auf 13,3 Minuten. Es fehlt Luft, kein Test hängt.

## Entscheidung

Sechs Teile, die Grenze bleibt bei 15 Minuten (Delivery Manager, 02.01.2027). Kein Test fällt weg, die Auswahl bleibt. Ein besseres Verteilen auf fünf Teile reicht nicht, weil in einem langsamen Lauf mehrere Teile nahe an der Grenze liegen.

## Acceptance criteria

- [x] Die CI teilt die Unit-Tests unter Linux in sechs Teile. Der Sammeljob startet nur, wenn alle sechs grün sind und ihren Bericht hochgeladen haben.
  - Prüfung: standard · Unit-Test über den Workflow · `tests/unit/scripts/ci-workflows.test.ts`
- [ ] In einem vollen Lauf laufen zusammen alle Testdateien, und jeder Teil bleibt unter 15 Minuten.
  - Prüfung: review · Zahlen der Jobs im Lauf
