---
schema_version: 3
id: "pr-docs-idee-lokale-checks-42e3448"
title: "Lokale Checks: Plan und Tickets"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T11:58:52.888Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/idee-lokale-checks"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-29T11:58:52.888Z"
updated_at: "2026-12-29T12:18:15.201Z"
github:
  number: 414
  url: "https://github.com/MichaelKayos/Minimap/pull/414"
  node_id: "PR_kwDOWAAyNc8AAAABbL-TjA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "d1edf31e8dc1a4111ac522477d241d5ef8a864b8"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 601
  deletions: 0
  changed_files: 14
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-29T12:18:14Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T12:18:15.201Z"
---

# Lokale Checks: Plan und Tickets

`pr-docs-idee-lokale-checks-42e3448` · [#414](https://github.com/MichaelKayos/Minimap/pull/414) · Stufe: in-review

## Worum es geht

**Was:** Plan und zwölf Tickets für lokale Checks. Ein Check ist eine YAML-Datei in `.minimap/checks/`, die auf ein Skript oder auf weitere Checks zeigt. Die Workflow Runtime führt ihn bei Ereignissen eines Pull Requests auf dem eigenen Rechner aus und misst seine Laufzeit. Agenten können Checks und Workflows über die Agenten-API bedienen; Checks werden eine Kern-Erweiterung nach der Zielarchitektur. Dieser Stand enthält nur den Plan, noch keinen Code.

**Nutzen:** Ein Projekt kann seine Pull Requests prüfen, ohne auf eine CI zu warten oder eine zu haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/` 01, 02, 03, 10 und 12 · bereit
- `.scratch/checks/issues/` 04 bis 09 und 11 · warten auf Triage und die offenen Vorschläge V1 bis V8 in `.scratch/checks/spec.md`

## Von Hand prüfen

Die Vorschläge V1 bis V8 entscheiden.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-idee-lokale-checks-42e3448 -->

## Kommentare
