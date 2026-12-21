---
stage: build
---

# 24: Prüfbremse

**What to build:** Der Wächter holt nichts Neues, solange eine einstellbare Zahl seiner Tickets in der Prüfspalte steht und ihr Branch noch nicht gemergt ist.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [specs/rechneruebergreifend.md](../specs/rechneruebergreifend.md), Q96.

## Abnahmekriterien

- [ ] Lokale Einstellung „Prüfbremse“, ab Werk 5, 0 = ohne Grenze.
  - Prüfung: standard · Unit-Test der Einstellungen · manual
- [ ] Gezählt werden Tickets mit Autopilot-Worktree dieses Rechners in einer Prüfspalte, deren Branch nicht in den ausgecheckten Branch gemergt ist (Prüfung aus ADR 0016, auch Squash-Merge); bei erreichter Zahl kein Abholen und Zustand „wartet auf Prüfung (n)“.
  - Prüfung: standard · Unit-Tests der Zählung und des Wächters · manual

## Comments

2026-12-19: Übergabe an den Autopilot.

2026-12-21: Gebaut in Welle 2 (8b4570244), gemeinsame Prüfung in [PR 296](https://github.com/MichaelKayos/Minimap/pull/296).

Erste Integrationsläufe: [Schnellprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50772290630/job/156677706049) meldete „Unused type exports: SyncResult“, [Typprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50773286897/job/156681020074) „cleanup.test.ts(13,3): error TS2532: Object is possibly undefined“. Beides korrigiert. Windows-E2E abgebrochen nach Zeitüberschreitungen. Der Einzeltest mcp-endpunkt-endet-mit-der-app scheitert auch auf der unveränderten Basis d41ea2072 mit „Test timeout of 45000ms exceeded“.
