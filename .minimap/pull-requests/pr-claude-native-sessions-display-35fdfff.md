---
schema_version: 3
id: "pr-claude-native-sessions-display-35fdfff"
title: "native-agent-sessions: Reiter Umgebung (Clickdummy, Tickets 57–59)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T13:18:26.178Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/native-sessions-display-aaa928"
base: "main"
worktree: ".claude/worktrees/claude-native-sessions-display-aaa928"
created_at: "2026-12-19T11:34:25Z"
updated_at: "2026-12-22T14:24:12.757Z"
github:
  number: 165
  url: "https://github.com/MichaelKayos/Minimap/pull/165"
  node_id: "PR_kwDOWAAyNc8AAAABYQWnSA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "fb1ad1fe487f57857747016d02662f38eb095a42"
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
    passing: 4
    failing: 0
    pending: 15
    skipped: 9
    failing_names: []
  additions: 838
  deletions: 9
  changed_files: 11
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-19T11:34:25Z"
  updated_at: "2026-12-22T14:24:11Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T14:24:12.757Z"
---

# native-agent-sessions: Reiter Umgebung (Clickdummy, Tickets 57–59)

`pr-claude-native-sessions-display-35fdfff` · [#165](https://github.com/MichaelKayos/Minimap/pull/165) · Stufe: in-development

## Worum es geht

Agenten-Sessions bekommen in der Begleitfläche einen Reiter **Umgebung**, nach der Seitenleiste der Claude-Desktop-App: wo die Session arbeitet (Lokal, Ordner, Branch, Repository, Worktrees, Anweisungen, Gedächtnis), welche Dateien sie erzeugt hat und, später, ihre Hintergrundaufgaben.

Dieser PR enthält nur Planung, keinen App-Code:

- Clickdummy `.scratch/native-agent-sessions/prototype/umgebung/` (`npm run clickdummy -- native-agent-sessions/umgebung`), vom Nutzer angenommen.
- Entscheidungen 6 und 7 in `.scratch/native-agent-sessions/spec.md`.
- Ticket 57 (Umgebung und Dateien) an den Autopilot übergeben (`ready-for-agent`).
- Ticket 58 (Hintergrundaufgaben) wartet auf 57 und die Erkundung 59 (`needs-info`).
- Ticket 59 (Erkundung, was Claude Code und Codex über Subagents und Hintergrundbefehle melden) liegt bei einer Person (`ready-for-human`).

## Offen

Draft, bis die Umsetzung von 57 dazukommt.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
