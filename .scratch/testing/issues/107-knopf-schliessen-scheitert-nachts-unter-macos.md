# 107: „Knopf Schließen“ scheitert nachts unter macOS

**What to build:** Die Journey `jobs/16-minimap-einstellen/knopf-schliessen-beendet.e2e.mjs` scheitert in der nächtlichen E2E unter macOS mit „Der absichtlich abgestürzte Hauptprozess wurde nicht beendet.“

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Die Journey `jobs/16-minimap-einstellen/knopf-schliessen-beendet.e2e.mjs` scheitert in der nächtlichen E2E unter macOS mit „Der absichtlich abgestürzte Hauptprozess wurde nicht beendet.“

Lauf 50000350955 vom 17. Dezember 2026, macOS, Teil 3/3: „Minimap einstellen › Knopf Schließen › mit „in den Tray“ verbirgt Schließen, mit „beenden“ beendet das letzte Fenster die App“ (21,4 s). 66 Fälle bestanden, einer gescheitert.

## Was passieren sollte

Die Journey besteht auf allen drei Systemen, ohne das System abzufragen (`e2e/no-platform-checks`).

## Abnahmekriterien

- [ ] Die Ursache ist benannt (Journey, Treiber oder App) und unter `## Comments` beschrieben.
  - Prüfung: review · Diagnose-Artefakt des Laufs gelesen · manual
- [ ] Ein Test stellt den Fehler nach und besteht nach dem Fix.
  - Prüfung: standard · rot vor, grün nach dem Fix · manual
- [ ] Die nächtliche E2E unter macOS ist für diese Journey grün; in einem Flake-Lauf scheitert sie nicht.
  - Prüfung: standard · Nachtlauf und Flake-Lauf grün · manual

## Comments

- 2026-12-18: aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md). Die Datei hat noch keinen Eintrag in `tests/e2e/timings.json`, ist also neu.
