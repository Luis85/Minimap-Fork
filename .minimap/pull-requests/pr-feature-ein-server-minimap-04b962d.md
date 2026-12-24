---
schema_version: 3
id: "pr-feature-ein-server-minimap-04b962d"
title: "Agenten: ein Server minimap und dem Menschen etwas zeigen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T07:50:44.754Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/ein-server-minimap"
base: "main"
worktree: ".claude/worktrees/feature-ein-server-minimap"
created_at: "2026-12-24T07:50:44.754Z"
updated_at: "2026-12-24T07:52:15.817Z"
github:
  number: 351
  url: "https://github.com/MichaelKayos/Minimap/pull/351"
  node_id: "PR_kwDOWAAyNc8AAAABZvdi3A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "63b7b3406d0f658b1b920b7c3c25125a3506a46a"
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
    skipped: 14
    failing_names: []
  additions: 73
  deletions: 21
  changed_files: 9
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T07:52:08Z"
  updated_at: "2026-12-24T07:52:10Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T07:52:15.817Z"
---

# Agenten: ein Server minimap und dem Menschen etwas zeigen

`pr-feature-ein-server-minimap-04b962d` · [#351](https://github.com/MichaelKayos/Minimap/pull/351) · Stufe: in-development

## Worum es geht

Eine Session bekommt heute bis zu zwei MCP-Server von Minimap. Künftig ist es einer, `minimap`, mit einem Token und einem Zustellweg je Anbieter (ADR 0047). Dazu kann ein Agent dir Datei, Ticket, Session oder Ansicht zeigen, wenn du ihm die Stufe „Steuern“ gibst.

## Tickets

- `.scratch/agenten-zugriff/issues/` 10 und 23 bis 30
- `.scratch/cli-aufrufe/issues/64`: Prüfung mit echten Programmen unter Windows

## Änderungen

Noch kein Code.

## Prüfung

- [ ] `npm run check:push`
- [ ] E2E der betroffenen Specs (CI)
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

-

## Offen

- Berührt dieselben Dateien wie #343 (Interaktionsseiten); wer zuletzt kommt, führt zusammen

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-ein-server-minimap-04b962d -->

## Kommentare
