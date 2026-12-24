---
schema_version: 3
id: "pr-feature-praesentations-f1a5fe2"
title: "Präsentations-Whiteboard: über der App zeichnen und leere Whiteboards speichern"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T11:27:10.446Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/praesentations-whiteboard"
base: "main"
worktree: ".claude/worktrees/feature-praesentations-whiteboard"
created_at: "2026-12-23T11:27:10.446Z"
updated_at: "2026-12-23T12:27:29.701Z"
github:
  number: 338
  url: "https://github.com/MichaelKayos/Minimap/pull/338"
  node_id: "PR_kwDOWAAyNc8AAAABZa2zXw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "242825f6718db49350a7885f5c7cee2888776c9d"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 2
    skipped: 10
    failing_names: []
  additions: 2056
  deletions: 0
  changed_files: 26
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T11:31:35Z"
  updated_at: "2026-12-23T12:27:28Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T12:27:29.701Z"
---

# Präsentations-Whiteboard: über der App zeichnen und leere Whiteboards speichern

`pr-feature-praesentations-f1a5fe2` · [#338](https://github.com/MichaelKayos/Minimap/pull/338) · Stufe: in-development

## Worum es geht

Wer mit Minimap präsentiert, soll schnell etwas aufmalen und festhalten können. Ein Umschalter in der Titelzeile legt ein Whiteboard über die App in ihrer aktuellen Ansicht. Ein zweiter Knopf öffnet ein leeres Whiteboard über die ganze App, das sich speichern lässt. Werkzeuge: Laserpointer, Stift, Pfeile und Notizen per Doppelklick.

## Tickets

- `.scratch/app-whiteboards/issues/01-clickdummy.md`: offen

## Änderungen

- Plan: `.scratch/app-whiteboards/specs/praesentation.md`
- Clickdummy: `.scratch/app-whiteboards/prototype/praesentation/`

## Prüfung

- [x] `npm run check:fast` (auf `dea804714`; danach die betroffenen Unit-Tests, alle in der CI)
- [x] Betroffene E2E: lokal die drei Whiteboard-Journeys, die übrigen in der CI (Linux)
- [x] `npm run quality:change`
- [x] [`CI grün`](https://github.com/MichaelKayos/Minimap/actions/runs/51439384136) auf `78d65901f`, dem letzten Commit mit Code
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Clickdummy durchklicken

## Offen

- Die App selbst ist noch nicht geändert. Die Annahmen des Plans warten auf eine Entscheidung.
- Bibliothek, Vorlagen und großer Editor bleiben in PR #79.

<!-- minimap-pr: pr-feature-praesentations-f1a5fe2 -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
