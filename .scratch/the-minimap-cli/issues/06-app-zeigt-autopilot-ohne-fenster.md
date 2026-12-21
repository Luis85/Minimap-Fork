---
stage: build
---

# 06: App zeigt Autopilot ohne Fenster

**What to build:** Hält ein `minimap autopilot`-Prozess einen Ordner, zeigt die App mit Fenster dessen Autopilot als „läuft ohne Fenster“ und schaltet ihn dort nicht ein.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [always-on-agents/specs/rechneruebergreifend.md](../../always-on-agents/specs/rechneruebergreifend.md), Q91; ADR 0030. Abgespalten aus 01 (Größe).

## Abnahmekriterien

- [ ] Knopf und Dialog „Autopilot“ zeigen bei gehaltener Sperre „läuft ohne Fenster“; Einschalten ist aus, Wort in beiden Katalogen.
  - Prüfung: standard · Komponententests · studio
- [ ] Endet der Prozess ohne Fenster, gilt der Ordner wieder als frei.
  - Prüfung: standard · Unit-Test mit Fake-Sperre · manual

## Comments

2026-12-19: Übergabe an den Autopilot.

2026-12-21: Gebaut in Welle 2 (6874d02ad), gemeinsame Prüfung in [PR 296](https://github.com/MichaelKayos/Minimap/pull/296).

Erste Integrationsläufe: [Schnellprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50772290630/job/156677706049) meldete „Unused type exports: SyncResult“, [Typprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50773286897/job/156681020074) „cleanup.test.ts(13,3): error TS2532: Object is possibly undefined“. Beides korrigiert. Windows-E2E abgebrochen nach Zeitüberschreitungen. Der Einzeltest mcp-endpunkt-endet-mit-der-app scheitert auch auf der unveränderten Basis d41ea2072 mit „Test timeout of 45000ms exceeded“.
