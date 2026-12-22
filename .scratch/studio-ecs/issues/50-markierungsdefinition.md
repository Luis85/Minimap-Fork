---
stage: build
---

# 50: Zielzuordnung aus einer einzigen Definition ausführen

**What to build:** studio:assignTarget als versionierte Datentabelle beschreiben. Die Adapter liefern geordnete Bewertungen und den Abstand. Die Schutzregeln für Route, bestätigte Ziele und Kollisionen bleiben in reanchor.ts.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 11, 49

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Schwellen 45, 90 und 30 sowie alle vier Ergebnisse stammen aus der Tabelle. Eine andere Zeilenfolge ist ohne Änderung des Auswerters prüfbar.
  - Prüfung: critical · Die Prüftabelle mit vertauschten Zeilen ändert nur die ausgewählte Regel · manual
- [ ] Der Vergleich mit der bisherigen Funktion liefert für 1.260 Parametersätze dieselbe Entscheidung. Ohne Zweitplatzierten entsteht keine Mehrdeutigkeit.
  - Prüfung: critical · Sieben Abstände und beide Schlüsselzustände ergeben null Abweichungen zur Altregel · manual
- [ ] Der echte Reanchor-Korpus bleibt grün. Eine Kopie mit Abstand 32 beeinflusst weder die Vorgabe noch eine schon begonnene Messung.
  - Prüfung: review · Die ursprüngliche Zuordnung für 95/64 bleibt nach einem Kopielauf unverändert · manual

## Comments

22.12.2026 · In #292 begonnen. Prüfung am gemeinsamen Stand.
