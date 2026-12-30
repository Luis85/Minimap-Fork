---
schema_version: 3
id: "pr-feature-check-definition-of-done-1798659"
title: "Check „Definition of Done“"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:51:25.453Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/check-definition-of-done"
base: "main"
worktree: ".claude/worktrees/check-definition-of-done"
created_at: "2026-12-30T19:51:25.453Z"
updated_at: "2026-12-30T19:51:40.609Z"
github:
  number: 439
  url: "https://github.com/MichaelKayos/Minimap/pull/439"
  node_id: "PR_kwDOWAAyNc8AAAABbo7b4Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "89837e75b9c2d1306e1ea380e9d98f3f9c2516d4"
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
  additions: 74
  deletions: 0
  changed_files: 2
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:51:37Z"
  updated_at: "2026-12-30T19:51:39Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:51:40.609Z"
---

# Check „Definition of Done“

`pr-feature-check-definition-of-done-1798659` · [#439](https://github.com/MichaelKayos/Minimap/pull/439) · Stufe: in-development

## Worum es geht

**Was:** Jeder Pull Request dieses Projekts zeigt die Definition of Done als Check. Der Mensch liest sie dort und akzeptiert sie oder lehnt sie ab.

**Für wen:** Wer Pull Requests am Handy abnimmt.

**Nutzen:** Die Regeln stehen dort, wo entschieden wird, und der neue Check mit Dokument lässt sich an echten Pull Requests ausprobieren.

**Outcome:** Annahme: Nach einigen Pull Requests ist klar, ob der Check Pflicht werden soll.

**Vorhaben:** neben der Roadmap

## Tickets

Keins. Der Check nutzt `.scratch/checks/issues/24-check-mit-dokument.md`.

## Von Hand prüfen

- Nach dem Merge am Handy einen offenen Pull Request öffnen: Unter „Prüfungen“ steht „Definition of Done“ mit „Wartet auf dich“.

## Offen

- Der Check ist bewusst keine Pflicht und sperrt keinen Merge.
- Er braucht ein Minimap mit dem Stand von #434; eine ältere Version meldet die Datei als ungültig.

## Änderungen

<details>
<summary>Für Reviewer</summary>

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-check-definition-of-done-1798659 -->

## Kommentare
