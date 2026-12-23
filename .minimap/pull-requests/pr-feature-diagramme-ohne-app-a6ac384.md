---
schema_version: 3
id: "pr-feature-diagramme-ohne-app-a6ac384"
title: "Systemkontext-Diagramm ohne laufende App"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T17:08:22.091Z"
blocked_by: []
arbeitsstand: null
branch: "feature/diagramme-ohne-app"
base: "main"
worktree: ".claude/worktrees/feature-diagramme-ohne-app"
created_at: "2026-12-23T17:08:22.091Z"
updated_at: "2026-12-23T17:08:22.091Z"
github: null
---

# Systemkontext-Diagramm ohne laufende App

`pr-feature-diagramme-ohne-app-a6ac384` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Wer ein unbekanntes Projekt klont, lässt sich von seinem Agenten ein Systemkontext-Diagramm als Bild zeigen, ohne Minimap zu starten oder das Projekt zu bauen. Der Agent schreibt das C4-Modell; Prüfen, Anordnen und Zeichnen übernimmt der vorhandene Kern aus `src/shared/interactions/c4/`. Zuerst entsteht das neue Layout für den Systemkontext als Clickdummy.

## Tickets

-

## Änderungen

-

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

-

## Offen

-

## Kommentare
