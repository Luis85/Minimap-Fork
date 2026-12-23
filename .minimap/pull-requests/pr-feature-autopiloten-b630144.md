---
schema_version: 3
id: "pr-feature-autopiloten-b630144"
title: "Mehrere Autopiloten: Pull-Request-Ereignisse starten Workflows"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-23T07:29:18.661Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/autopiloten"
base: "main"
worktree: ".claude/worktrees/feature-autopiloten"
created_at: "2026-12-23T07:29:18.661Z"
updated_at: "2026-12-23T07:31:09.446Z"
github:
  number: 333
  url: "https://github.com/MichaelKayos/Minimap/pull/333"
  node_id: "PR_kwDOWAAyNc8AAAABZWpmbQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "2ecd62f0dfcdfc6e15cbaaf315ec9a6ac2c8cd1d"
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
    skipped: 11
    failing_names: []
  additions: 54
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T07:31:03Z"
  updated_at: "2026-12-23T07:31:06Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T07:31:09.446Z"
---

# Mehrere Autopiloten: Pull-Request-Ereignisse starten Workflows

`pr-feature-autopiloten-b630144` · [#333](https://github.com/MichaelKayos/Minimap/pull/333) · Stufe: design

## Worum es geht

Ein Projekt soll mehrere Autopiloten nebeneinander einsetzen: Ein Ereignis aus dem Katalog, auch eines eines Pull Requests, startet einen Workflow, der ohne Bestätigung je Schritt arbeitet. Der erste Anwendungsfall ist eine Kette: `ready-for-dev` startet die Umsetzung, ein PR ohne Entwurfsstatus das Review, ein Merge die Retro. Einrichten geht mit wenigen Klicks; ein Agent kann dasselbe vorschlagen, einschalten tut ein Mensch. Diese Stufe liefert Entwurf und Plan, noch keinen Code der App.

## Tickets

- `.scratch/workflows/issues/70-clickdummy-autopiloten.md` · offen
- `.scratch/workflows/issues/71-pull-request-ereignisse.md` · offen
- `.scratch/workflows/issues/72-ereignisdaten-als-eingaben.md` · offen
- `.scratch/workflows/issues/73-abschluss-durch-fakten.md` · offen
- `.scratch/workflows/issues/74-unbeaufsichtigter-agentenschritt.md` · offen
- `.scratch/workflows/issues/75-ereignis-auswaehlen.md` · offen
- `.scratch/workflows/issues/76-ansicht-autopiloten.md` · offen
- `.scratch/workflows/issues/77-drei-vorlagen.md` · offen
- `.scratch/workflows/issues/78-agent-schlaegt-autopilot-vor.md` · offen

## Änderungen

- Plan `.scratch/workflows/specs/autopiloten.md`
- Clickdummy `.scratch/workflows/prototype/autopiloten/`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- `npm run clickdummy -- workflows/autopiloten`, Weg im README

## Offen

- Abnahme des Entwurfs, der Entscheidungen 5–12 und der drei offenen Fragen im Plan.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-autopiloten-b630144 -->

## Kommentare
