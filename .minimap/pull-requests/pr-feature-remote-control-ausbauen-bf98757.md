---
schema_version: 3
id: "pr-feature-remote-control-ausbauen-bf98757"
title: "Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-24T10:10:18.528Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/remote-control-ausbauen"
base: "main"
worktree: ".claude/worktrees/feature-remote-control-ausbauen"
created_at: "2026-12-24T10:10:18.528Z"
updated_at: "2026-12-24T10:21:13.164Z"
github:
  number: 358
  url: "https://github.com/MichaelKayos/Minimap/pull/358"
  node_id: "PR_kwDOWAAyNc8AAAABZx2hhA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "2bb504ba70df58aa99fa9f2608de829c42744acb"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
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
  additions: 2506
  deletions: 0
  changed_files: 19
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T10:21:10Z"
  updated_at: "2026-12-24T10:21:12Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T10:21:13.164Z"
---

# Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten

`pr-feature-remote-control-ausbauen-bf98757` · [#358](https://github.com/MichaelKayos/Minimap/pull/358) · Stufe: design

## Worum es geht

Remote Control zeigt auf dem Handy künftig alle laufenden Sessions und Pull Requests mit Details und startet native Sessions. Sessions, die nur lesbar sind, bekommen eine eigene Ansicht. Dieser Stand enthält den Clickdummy und den Plan, noch keinen App-Code.

## Tickets

- `.scratch/remote-control/issues/01-clickdummy.md` (wartet auf Annahme)

## Änderungen

- `.scratch/remote-control/specs/ausbau.md`: Anforderungen A1 bis A4 und sechs offene Vorschläge
- `.scratch/remote-control/prototype/ausbau/`: Clickdummy aus echten Komponenten der App

## Prüfung

- [x] Statischer Build, 2,5 MB von 4 MB
- [x] Typprüfung nur der Entwürfe. Die volle Prüfung mit `tsconfig.web.json` brach lokal am Speicher ab.
- [x] Sechs Abläufe automatisch durchgeklickt, Bilder bei 320, 390 und 1280 px
- [ ] `npm run check:fast`
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

`npm run clickdummy -- remote-control/ausbau`

## Offen

Die Vorschläge 1 bis 6 im Plan warten auf eine Entscheidung.

<!-- minimap-pr: pr-feature-remote-control-ausbauen-bf98757 -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
