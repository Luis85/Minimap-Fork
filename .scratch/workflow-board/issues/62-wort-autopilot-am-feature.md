# 62: Wort „Autopilot“ am Feature

**What to build:** Ein markiertes Feature zeigt leise „Autopilot“ an Karte und Board-Kopf; „Autopilot an/aus“ im Kontextmenü und in „Feature bearbeiten“, „Alle Features des Epics“ am Epic.

**Type:** task

**Blocked by:** 59, always-on-agents/20

**Status:** ready-for-agent

Plan: [always-on-agents/specs/rechneruebergreifend.md](../../always-on-agents/specs/rechneruebergreifend.md), Q105.

## Abnahmekriterien

- [ ] Wort an Feature-Karte und im Kopf des Boards, nur bei `autopilot: true`.
  - Prüfung: standard · Komponententests · studio
- [ ] Umschalten im Kontextmenü der Karte und in „Feature bearbeiten“; „Alle Features des Epics“ im Kontextmenü der Epic-Karte.
  - Prüfung: standard · E2E-Journey · studio

## Comments

2026-12-19: Übergabe an den Autopilot.
