---
stage: build
---

# 04: `minimap autopilot status`

**What to build:** `minimap autopilot status <Ordner>` zeigt Schalter, Sperre und die letzten Läufe des Ordners aus `autopilot-runs.json`, ohne Verbindung zur App.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [always-on-agents/specs/rechneruebergreifend.md](../../always-on-agents/specs/rechneruebergreifend.md), Q92.

## Abnahmekriterien

- [ ] Liest Einstellungen, Sperre und Verlauf mit den vorhandenen Schemas; Ausgabe als Text oder `--json`.
  - Prüfung: standard · Unit-Tests mit Beispieldateien unter `fixtures/` · manual
- [ ] Ohne Datei oder bei ungültiger Datei: leerer Stand, Exitcode 0.
  - Prüfung: standard · Unit-Test · manual

## Comments

2026-12-19: Übergabe an den Autopilot.

2026-12-21: Gebaut in Welle 4 (123d3f867), gemeinsame Prüfung in [PR 296](https://github.com/MichaelKayos/Minimap/pull/296).

Erste Integrationsläufe: [Schnellprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50772290630/job/156677706049) meldete „Unused type exports: SyncResult“, [Typprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50773286897/job/156681020074) „cleanup.test.ts(13,3): error TS2532: Object is possibly undefined“. Beides korrigiert. Windows-E2E abgebrochen nach Zeitüberschreitungen. Der Einzeltest mcp-endpunkt-endet-mit-der-app scheitert auch auf der unveränderten Basis d41ea2072 mit „Test timeout of 45000ms exceeded“.
