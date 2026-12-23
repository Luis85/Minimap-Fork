---
schema_version: 3
id: "pr-feature-autopiloten-b630144"
title: "Mehrere Autopiloten: Pull-Request-Ereignisse starten Workflows"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T07:29:18.661Z"
blocked_by: []
arbeitsstand: null
branch: "feature/autopiloten"
base: "main"
worktree: ".claude/worktrees/feature-autopiloten"
created_at: "2026-12-23T07:29:18.661Z"
updated_at: "2026-12-23T07:29:18.661Z"
github: null
---

# Mehrere Autopiloten: Pull-Request-Ereignisse starten Workflows

`pr-feature-autopiloten-b630144` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Ein Projekt soll mehrere Autopiloten nebeneinander einsetzen: Ein Ereignis aus dem Katalog, auch eines eines Pull Requests, startet einen Workflow, der ohne Bestätigung je Schritt arbeitet. Der erste Anwendungsfall ist eine Kette: `ready-for-dev` startet die Umsetzung, ein PR ohne Entwurfsstatus das Review, ein Merge die Retro. Einrichten geht mit wenigen Klicks; ein Agent kann dasselbe vorschlagen, einschalten tut ein Mensch. Diese Stufe liefert Entwurf und Plan, noch keinen Code der App.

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

- Clickdummy und Plan entstehen, Tickets folgen nach der Abnahme des Entwurfs.

## Kommentare
