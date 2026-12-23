---
schema_version: 3
id: "pr-feature-cli-aufrufe-offene-379492a"
title: "cli-aufrufe: Offene Fragen, Entscheidungen und Fehler nach #334"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T21:04:58.275Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/cli-aufrufe-offene-punkte"
base: "main"
worktree: ".claude/worktrees/feature-cli-aufrufe-offene-punkte"
created_at: "2026-12-23T21:04:58.275Z"
updated_at: "2026-12-23T21:19:19.704Z"
github:
  number: 348
  url: "https://github.com/MichaelKayos/Minimap/pull/348"
  node_id: "PR_kwDOWAAyNc8AAAABZl0B8Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "16ddd914451977f3b33d3d6734bedb8dd08c8ce3"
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
    skipped: 6
    failing_names: []
  additions: 176
  deletions: 16
  changed_files: 11
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T21:05:04Z"
  updated_at: "2026-12-23T21:19:17Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T21:19:19.704Z"
---

# cli-aufrufe: Offene Fragen, Entscheidungen und Fehler nach #334

`pr-feature-cli-aufrufe-offene-379492a` · [#348](https://github.com/MichaelKayos/Minimap/pull/348) · Stufe: in-development

## Worum es geht

Nacharbeit zu #334: die offenen Fragen klären, die vermuteten Fehler nachstellen und beheben, die Reste aufräumen.

## Tickets

- `.scratch/cli-aufrufe/issues/57`, `58`, `59`, `61`, `62`, `63`: in Arbeit
- `.scratch/cli-aufrufe/issues/60`: wird nicht gebaut (Nutzerentscheidung)
- `.scratch/agent-inbox/issues/13-orchestrator-fragen.md`: Rückfragen des Autopiloten über das Ticket, in Arbeit; damit erledigt sich `.scratch/erweiterungen/issues/40`
- `.scratch/design-systems/issues/14-bug-alte-tokens-nach-ungueltigen.md`: in Arbeit

## Änderungen

- noch keine

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Ticket 64 (echte CLIs, macOS) bleibt außerhalb dieses PRs

## Offen

- cli-aufrufe 43 und 44 sowie agenten-zugriff 23 bis 30 sind nicht Teil dieses PRs

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-cli-aufrufe-offene-379492a -->

## Kommentare
