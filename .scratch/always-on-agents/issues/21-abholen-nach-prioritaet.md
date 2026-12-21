---
stage: build
---

# 21: Abholen nach Priorität

**What to build:** Der Wächter holt in der Reihenfolge, die der Nutzer im Feature Backlog festlegt: Epics, darin Features, dann Features ohne Epic, je Feature die kleinste Ticketnummer zuerst.

**Type:** task

**Blocked by:** workflow-board/60

**Status:** ready-for-agent

Plan: [specs/rechneruebergreifend.md](../specs/rechneruebergreifend.md), Q87, ändert Q9.

## Abnahmekriterien

- [ ] Die Reihenfolge „Als Nächstes“ im Dialog und beim Abholen folgt den Listen aus workflow-board/60; nicht gelistete Features am Ende ihrer Liste alphabetisch.
  - Prüfung: standard · Unit-Tests mit gemischten Listen · manual
- [ ] Q9 in `spec.md` als geändert vermerkt.
  - Prüfung: standard · Spec nennt Q87 · manual

## Comments

2026-12-19: Übergabe an den Autopilot.

2026-12-21: Gebaut in Welle 1 (c1f79d116), gemeinsame Prüfung in [PR 296](https://github.com/MichaelKayos/Minimap/pull/296).

Erste Integrationsläufe: [Schnellprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50772290630/job/156677706049) meldete „Unused type exports: SyncResult“, [Typprüfung](https://github.com/MichaelKayos/Minimap/actions/runs/50773286897/job/156681020074) „cleanup.test.ts(13,3): error TS2532: Object is possibly undefined“. Beides korrigiert. Windows-E2E abgebrochen nach Zeitüberschreitungen. Der Einzeltest mcp-endpunkt-endet-mit-der-app scheitert auch auf der unveränderten Basis d41ea2072 mit „Test timeout of 45000ms exceeded“.
