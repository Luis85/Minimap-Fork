---
schema_version: 3
id: "pr-docs-idee-lokale-checks-42e3448"
title: "Lokale Checks über die Workflow Runtime"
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
updated_at: "2026-12-29T12:46:02.740Z"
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
  head_sha: "5412ae65c236fd2264a4ee229c671ce1a466ff50"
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
  additions: 1802
  deletions: 32
  changed_files: 50
  commits: 13
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-29T12:46:02Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T12:46:02.740Z"
---

# Lokale Checks über die Workflow Runtime

`pr-docs-idee-lokale-checks-42e3448` · [#414](https://github.com/MichaelKayos/Minimap/pull/414) · Stufe: in-review

## Worum es geht

**Was:** Lokale Checks: YAML-Dateien in `.minimap/checks/`, die auf ein Skript oder auf weitere Checks zeigen. Die Workflow Runtime führt sie aus, Agenten können sie bedienen. Dieser PR trägt Plan und Umsetzung und bleibt Entwurf, bis Checks von Hand laufen (Ticket 04).

**Schon gebaut:**
- Checkdefinitionen lesen und prüfen (01). Noch ruft es niemand auf.
- Befehle und Skripte können ihren Exit-Code als Ergebnis liefern, für alle Workflows (02).
- Agenten lesen Läufe und Auslöser mit einem Aufruf: `workflows.list-runs`, `workflows.show-run`, `workflows.list-triggers` (10).
- ADR 0067: Checks als Kern-Erweiterung, mit einem Versuch als Test (12).

**Nutzen:** Ein Projekt kann seine Pull Requests prüfen, ohne auf eine CI zu warten oder eine zu haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/` 01, 02, 10 · gebaut, in Prüfung
- `.scratch/checks/issues/` 12 · geschrieben, wartet auf die Zustimmung des Nutzers
- `.scratch/checks/issues/` 03 bis 09 und 11 · offen

## Von Hand prüfen

- ADR 0067 lesen und zustimmen.
- Im Editor eines Workflows an einem Skriptschritt „Exit-Code als Ergebnis“ einschalten.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-idee-lokale-checks-42e3448 -->

## Kommentare
