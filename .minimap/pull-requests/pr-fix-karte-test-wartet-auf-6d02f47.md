---
schema_version: 3
id: "pr-fix-karte-test-wartet-auf-6d02f47"
title: "Test der Projektkarte wartet auf das ausgelieferte Bild"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T23:58:02.157Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/karte-test-wartet-auf-auslieferung"
base: "main"
worktree: ".claude/worktrees/fix-karte-test-wartet-auf-auslieferung"
created_at: "2026-12-31T23:58:02.157Z"
updated_at: "2027-01-01T00:01:32.692Z"
github:
  number: 464
  url: "https://github.com/MichaelKayos/Minimap/pull/464"
  node_id: "PR_kwDOWAAyNc8AAAABb-DQ1Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "a677bbe713e0d776dd102f0c91a6d525bc926c00"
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
    pending: 1
    skipped: 0
    failing_names: []
  additions: 115
  deletions: 11
  changed_files: 3
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T00:01:29Z"
  updated_at: "2027-01-01T00:01:32Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T00:01:32.692Z"
---

# Test der Projektkarte wartet auf das ausgelieferte Bild

`pr-fix-karte-test-wartet-auf-6d02f47` · [#464](https://github.com/MichaelKayos/Minimap/pull/464) · Stufe: in-development

## Worum es geht

**Was:** Ein Test zum Schutz der Zugangsdaten in der Projektkarte fiel auf `main` einmal aus, obwohl das Produkt richtig arbeitet. Er wartet jetzt auf das wirklich ausgelieferte Bild.

**Nutzen:** Ein roter Lauf heißt wieder, dass etwas kaputt ist, und hält keinen Merge grundlos auf.

**Outcome:** Der Test fällt nicht mehr wegen eines langsamen Rechners aus.

**Vorhaben:** neben der Roadmap

## Tickets

- `remote-control/538` · Nacharbeit am Test, das Ticket selbst bleibt, wie es ist

## Von Hand prüfen

nichts

## Offen

nichts

## Änderungen

<details>
<summary>Für Reviewer</summary>

- **Ursache, nachgestellt:** Der Testhelfer wartete, bis ein Durchgang die Akten gelesen hatte, und danach fest 20 ms. Mit 60 ms Verzögerung sah der Test wie in der CI noch das Bild davor (`seq: 1`).
- **Jetzt:** `next()` wartet auf einen Durchgang, der nach dem Anstoß begann, und darauf, dass genau sein Bild beim Leser ankam.
- Der verzögerte Fall steht als eigener Test da. Keine Prüfung ist gelockert; am Produkt ändert sich nichts.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Betroffene Tests fünfmal hintereinander grün
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-karte-test-wartet-auf-6d02f47 -->

## Kommentare
