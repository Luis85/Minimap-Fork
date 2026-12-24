---
schema_version: 3
id: "pr-feature-konten-je-projekt-0517c36"
title: "Konten je Projekt wählen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T09:53:49.386Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/konten-je-projekt"
base: "main"
worktree: ".claude/worktrees/feature-konten-je-projekt"
created_at: "2026-12-24T09:53:49.386Z"
updated_at: "2026-12-24T09:53:56.473Z"
github:
  number: 356
  url: "https://github.com/MichaelKayos/Minimap/pull/356"
  node_id: "PR_kwDOWAAyNc8AAAABZxauRw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "60440bb80d5ad404393e0052873c94a4aae19c1b"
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
    skipped: 1
    failing_names: []
  additions: 152
  deletions: 0
  changed_files: 5
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T09:53:53Z"
  updated_at: "2026-12-24T09:53:56Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T09:53:56.473Z"
---

# Konten je Projekt wählen

`pr-feature-konten-je-projekt-0517c36` · [#356](https://github.com/MichaelKayos/Minimap/pull/356) · Stufe: in-development

## Worum es geht

Je Projekt lässt sich wählen, welche Konten darin gelten, etwa alle im einen und nur zwei im anderen. Dazu kommen zwei Folgearbeiten aus #267: Ordnerregeln kennen weitere Konten, und ein Chat lässt sich nach einem Wechsel der Anmeldung auf Klick fortsetzen.

## Tickets

- `.scratch/mehrere-konten/issues/18-konten-je-projekt.md`: offen
- `.scratch/mehrere-konten/issues/19-sessions-ausgeschalteter-konten.md`: offen
- `.scratch/mehrere-konten/issues/20-chat-nach-geaenderter-anmeldung.md`: offen

## Änderungen

- Entscheidungen D19 bis D22 in `.scratch/mehrere-konten/specs/konten.md`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Auswahl mit echten Konten

## Offen

- Tickets 12, 13, 16 und 17 gehören nicht dazu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-konten-je-projekt-0517c36 -->

## Kommentare
