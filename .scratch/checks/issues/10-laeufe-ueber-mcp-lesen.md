---
stage: verify
---

# 10: Agenten lesen Läufe auch über MCP

**What to build:** Ein Agent fragt Stand, Ausgabe und Ergebnis eines Workflow-Laufs mit einem einfachen Aufruf ab.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Gilt für alle Workflows. Heute liefern `workflows.watch-runs` und `workflows.watch-triggers` Läufe und Auslöser nur als Strom, und Ströme gehen über MCP nicht. Ein Agent kann dort einen Lauf starten, aber sein Ergebnis nicht lesen.
- Ein Lauf enthält sein ganzes Journal; die Antwort braucht darum eine kurze Form und eine mit Einzelheiten.

## Abnahmekriterien

- [x] Über MCP lassen sich Läufe auflisten und ein Lauf mit Status, laufendem Schritt, Grund eines Halts, Ausgaben und Dauer lesen.
  - Prüfung: standard · Aufruf über MCP · manual
  - Beleg: test · tests/unit/main/app/face-parity.test.ts, tests/unit/main/app/workflow-run-parity.test.ts
- [x] Auslöser und ihr Zustand sind ebenso lesbar.
  - Prüfung: standard · Aufruf über MCP · manual
  - Beleg: test · tests/unit/main/app/face-parity.test.ts, tests/unit/main/app/workflow-run-parity.test.ts
- [x] Aufruf und Strom nutzen dieselbe Lesefunktion.
  - Prüfung: review · Durchsicht des Diffs · manual
  - Beleg: diff · src/main/workflow/runs/feeds.ts, `readRuns` und `readTriggers`
- [x] Lange Verläufe kommen begrenzt und seitenweise; Geheimnisse stehen in keiner Antwort.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/shared/workflows/run-report.test.ts, tests/unit/main/app/workflow-rights.test.ts

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
- 2026-12-29 · Gebaut als `workflows.list-runs`, `workflows.show-run` und `workflows.list-triggers`, über MCP mit `call-operation`. Texte über 8.000 Zeichen behalten ihr Ende, je Antwort höchstens 100 Läufe oder Schritte. Die Dauer zählt einen Halt durch Minimap nicht mit; darauf baut 07 auf.
