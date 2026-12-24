---
schema_version: 3
id: "pr-feature-remote-control-ausbauen-bf98757"
title: "Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten"
stage: "in-development"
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
updated_at: "2026-12-24T11:48:33.919Z"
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
    - "stage:in-development"
  milestone: null
  head_sha: "254cd6b38d657de9042c4d295bda2479393d935f"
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
    passing: 7
    failing: 0
    pending: 0
    skipped: 20
    failing_names: []
  additions: 3169
  deletions: 0
  changed_files: 28
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T10:21:10Z"
  updated_at: "2026-12-24T11:48:33Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T11:48:33.919Z"
---

# Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten

`pr-feature-remote-control-ausbauen-bf98757` · [#358](https://github.com/MichaelKayos/Minimap/pull/358) · Stufe: in-development

## Worum es geht

Remote Control zeigt auf dem Handy künftig alle laufenden Sessions und Pull Requests mit Details und startet native Sessions. Sessions, die nur lesbar sind, bekommen eine eigene Ansicht. Auch die Leseansicht am Rechner wird überarbeitet. Dieser Stand enthält zwei Clickdummies und den Plan, noch keinen App-Code.

## Tickets

- `.scratch/remote-control/issues/01-clickdummy.md` (angenommen)
- `.scratch/remote-control/issues/02-clickdummy-leseansicht.md` (wartet auf Annahme)

## Änderungen

- `.scratch/remote-control/specs/ausbau.md`: Anforderungen A1 bis A4, Entscheidungen 1 bis 6, Vorschläge 7 bis 11
- `.scratch/remote-control/prototype/ausbau/`: Clickdummy der Handyseite
- `.scratch/remote-control/prototype/leseansicht/`: Clickdummy der Leseansicht am Rechner, mit heutigem Stand

## Prüfung

- [x] Statische Builds, 2,5 und 2,7 MB von 4 MB
- [x] Typprüfung nur der Entwürfe. Die volle Prüfung mit `tsconfig.web.json` brach lokal am Speicher ab.
- [x] Zehn Abläufe automatisch durchgeklickt, Bilder bei 320 bis 1280 px
- [ ] `npm run check:fast`
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

`npm run clickdummy -- remote-control/ausbau` und `npm run clickdummy -- remote-control/leseansicht`

## Offen

Die Vorschläge 7 bis 11 im Plan warten auf eine Entscheidung.

<!-- minimap-pr: pr-feature-remote-control-ausbauen-bf98757 -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
