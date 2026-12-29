# 10: Agenten lesen Läufe auch über MCP

**What to build:** Ein Agent fragt Stand, Ausgabe und Ergebnis eines Workflow-Laufs mit einem einfachen Aufruf ab.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Gilt für alle Workflows. Heute liefern `workflows.watch-runs` und `workflows.watch-triggers` Läufe und Auslöser nur als Strom, und Ströme gehen über MCP nicht. Ein Agent kann dort einen Lauf starten, aber sein Ergebnis nicht lesen.
- Ein Lauf enthält sein ganzes Journal; die Antwort braucht darum eine kurze Form und eine mit Einzelheiten.

## Abnahmekriterien

- [ ] Über MCP lassen sich Läufe auflisten und ein Lauf mit Status, laufendem Schritt, Grund eines Halts, Ausgaben und Dauer lesen.
  - Prüfung: standard · Aufruf über MCP · manual
- [ ] Auslöser und ihr Zustand sind ebenso lesbar.
  - Prüfung: standard · Aufruf über MCP · manual
- [ ] Aufruf und Strom nutzen dieselbe Lesefunktion.
  - Prüfung: review · Durchsicht des Diffs · manual
- [ ] Lange Verläufe kommen begrenzt und seitenweise; Geheimnisse stehen in keiner Antwort.
  - Prüfung: critical · Unit-Test · manual

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
