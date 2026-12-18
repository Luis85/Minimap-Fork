# 109: Laufzeiten der E2E automatisch nachziehen

**What to build:** `tests/e2e/timings.json` bleibt aktuell, ohne dass jemand daran denkt: Der Nachtlauf schreibt die Zeiten je Spec-Datei fort, und eine Datei ohne Zeit bekommt einen Schätzwert statt null.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 3. Für 17 von 105 Dateien fehlt eine Zeit (alle neun von Job 17, dazu neue in 01, 07, 08, 12, 16); die drei Teile unter Linux brauchten 144, 164 und 223 s.

## Abnahmekriterien

- [ ] Ein Skript bildet `timings.json` aus den `result.json` der Teile eines Laufs (Median über die letzten Läufe, soweit vorhanden).
  - Prüfung: standard · Unit-Test mit zwei Berichten · manual
- [ ] Der Nachtlauf auf `main` schlägt die neuen Zeiten als Pull Request vor, wenn sich ein Teil um mehr als 10 % verschiebt.
  - Prüfung: standard · Pull Request nach einem Nachtlauf · manual
- [ ] Eine Datei ohne Zeit zählt bei der Aufteilung mit dem Median aller Dateien.
  - Prüfung: standard · Unit-Test der Aufteilung · manual
- [ ] Die drei Teile unter Linux liegen danach höchstens 20 % auseinander.
  - Prüfung: standard · Zeiten aus einem PR-Lauf · manual

## Comments
