---
stage: verify
resolved_from: ready-for-agent
---

# 82: Remote Control auf der Startseite freigeben

**What to build:** Das Smartphone-Symbol steht auch in der Titelleiste der Startseite und öffnet denselben Dialog.

**Type:** task

**Blocked by:** None

**Status:** resolved

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 94

## Abnahmekriterien

- [x] Auf der Startseite lässt sich Remote Control aktivieren und ein Handy koppeln, ohne dass ein Projekt offen ist.
  - Prüfung: standard · E2E · tests/e2e/jobs/18-vom-handy-weiterarbeiten/projekt-vom-handy-oeffnen.e2e.mjs
- [x] Beim Laden des Fensters steht das Symbol noch nicht da, im Projekt weiter genau einmal.
  - Prüfung: standard · Komponententest · tests/unit/renderer/src/App.test.ts

## Comments

**2026-12-26:** Gebaut. `Entwurf grün` für `ad3bf257b3` ([Lauf 51946226315](https://github.com/MichaelKayos/Minimap/actions/runs/51946226315)). Der Nachweis zum Laden und im Projekt kam danach dazu, lokal grün. Von Hand zu prüfen: am iPhone.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
