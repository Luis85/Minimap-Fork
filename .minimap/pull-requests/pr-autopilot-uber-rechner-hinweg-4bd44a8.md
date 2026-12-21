---
schema_version: 2
id: "pr-autopilot-uber-rechner-hinweg-4bd44a8"
title: "Autopilot über Rechner hinweg: Plan, ADR 0029/0030, Tickets"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "minimap/session-6f84"
  base: "main"
  worktree: null
created_at: "2026-12-19T06:02:31Z"
updated_at: "2026-12-20T14:24:10.220Z"
github:
  number: 125
  url: "https://github.com/MichaelKayos/Minimap/pull/125"
  node_id: "PR_kwDOWAAyNc8AAAABYN0e-A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "d41ea207240e16dca06be7a2e498ad29d71562fb"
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
  additions: 7039
  deletions: 372
  changed_files: 176
  commits: 55
  closing_issues: []
  updated_at: "2026-12-19T17:08:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:24:10.220Z"
---

# Autopilot über Rechner hinweg: Plan, ADR 0029/0030, Tickets

`pr-autopilot-uber-rechner-hinweg-4bd44a8` · [#125](https://github.com/MichaelKayos/Minimap/pull/125) · Stufe: keine

Grilling vom 2026-12-19 (Q85–Q115): Tickets auf einem Rechner schreiben, auf einem anderen – auch ohne Fenster – vom Autopilot umsetzen lassen.

- Plan: `.scratch/always-on-agents/specs/rechneruebergreifend.md`
- ADR 0029 „Der Autopilot holt und spult vor“ (Ausnahme zu „kein Fetch“; Minimap pusht weiter nie)
- ADR 0030 „Minimap ohne Fenster“ (`minimap autopilot <Ordner>`, Sperre je Ordner)
- Glossar: Priorität, Prüfbremse, Auf anderem Rechner, Frage offen
- Tickets: always-on-agents/18–28, workflow-board/59–62, the-minimap-cli/01–06; Aufgaben an den Autopilot übergeben, Clickdummies 18 und 59 sowie Recherche 19 bei der Person

Nur Doku und Tickets, kein Code.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
