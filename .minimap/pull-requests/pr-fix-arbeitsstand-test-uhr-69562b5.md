---
schema_version: 3
id: "pr-fix-arbeitsstand-test-uhr-69562b5"
title: "Der Test des Arbeitsstand-Editors wackelt nicht mehr"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T09:41:58.138Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/arbeitsstand-test-uhr"
base: "main"
worktree: ".claude/worktrees/fix-arbeitsstand-test-uhr"
created_at: "2026-12-31T09:41:58.138Z"
updated_at: "2026-12-31T09:42:50.273Z"
github:
  number: 454
  url: "https://github.com/MichaelKayos/Minimap/pull/454"
  node_id: "PR_kwDOWAAyNc8AAAABbzTwwg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "2d456a0b2870151fe450d1448a4413728b37a1c3"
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
  additions: 102
  deletions: 10
  changed_files: 3
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T09:42:47Z"
  updated_at: "2026-12-31T09:42:49Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T09:42:50.273Z"
---

# Der Test des Arbeitsstand-Editors wackelt nicht mehr

`pr-fix-arbeitsstand-test-uhr-69562b5` · [#454](https://github.com/MichaelKayos/Minimap/pull/454) · Stufe: in-development

## Worum es geht

**Was:** Ein Test des Editors für Arbeitsstände ist auf langsamen Rechnern verlässlich.

**Nutzen:** Er wurde in der CI ohne Zusammenhang mit der Änderung rot und hielt fertige Arbeit auf.

**Outcome:** Dieser Test wird nicht mehr zufällig rot.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/testarchitektur/issues/121-uhr-des-entwurfs-laeuft-in-spaeteren-test.md` · Nachprüfen

## Von Hand prüfen

nichts

## Offen

nichts

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur `WorkContextEditor.test.ts`: Offene Entwürfe enden mit ihrem Test, und jeder Test liest den Speicher seines eigenen Aufbaus. Kein Produktcode.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Mit 150, 300 und 400 ms Wartezeit grün; vorher ab 150 ms jedes Mal rot
- [x] `npm run check:push`, `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-arbeitsstand-test-uhr-69562b5 -->

## Kommentare
