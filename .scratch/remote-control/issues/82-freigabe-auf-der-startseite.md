---
stage: build
---

# 82: Remote Control auf der Startseite freigeben

**What to build:** Das Smartphone-Symbol steht auch in der Titelleiste der Startseite und öffnet denselben Dialog.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 94

## Abnahmekriterien

- [ ] Auf der Startseite lässt sich Remote Control aktivieren und ein Handy koppeln, ohne dass ein Projekt offen ist.
  - Prüfung: standard · E2E · tests/e2e/jobs/18-vom-handy-weiterarbeiten/projekt-vom-handy-oeffnen.e2e.mjs
- [ ] Beim Laden des Fensters steht das Symbol noch nicht da, im Projekt weiter genau einmal.
  - Prüfung: standard · Komponententest · tests/unit/renderer/src/App.test.ts

## Comments

**2026-12-26:** Gebaut, CI steht aus. Am iPhone noch nicht geprüft.
