---
schema_version: 3
id: "pr-feature-praesentations-f1a5fe2"
title: "Präsentations-Whiteboard: über der App zeichnen und leere Whiteboards speichern"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T11:27:10.446Z"
blocked_by: []
arbeitsstand: null
branch: "feature/praesentations-whiteboard"
base: "main"
worktree: ".claude/worktrees/feature-praesentations-whiteboard"
created_at: "2026-12-23T11:27:10.446Z"
updated_at: "2026-12-23T11:27:10.446Z"
github: null
---

# Präsentations-Whiteboard: über der App zeichnen und leere Whiteboards speichern

`pr-feature-praesentations-f1a5fe2` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Wer mit Minimap präsentiert, soll schnell etwas aufmalen und festhalten können. Ein Umschalter in der Titelzeile legt ein Whiteboard über die App in ihrer aktuellen Ansicht. Ein zweiter Knopf öffnet ein leeres Whiteboard über die ganze App, das sich speichern lässt. Werkzeuge: Laserpointer, Stift, Pfeile und Notizen per Doppelklick.

## Tickets

- `.scratch/app-whiteboards/issues/01-clickdummy.md`: offen

## Änderungen

- Plan: `.scratch/app-whiteboards/specs/praesentation.md`
- Clickdummy: `.scratch/app-whiteboards/prototype/praesentation/`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Clickdummy durchklicken

## Offen

- Die App selbst ist noch nicht geändert. Die Annahmen des Plans warten auf eine Entscheidung.
- Bibliothek, Vorlagen und großer Editor bleiben in PR #79.

## Kommentare
