---
schema_version: 3
id: "pr-feature-checks-am-pull-request-58ec4e8"
title: "Checks an einem Pull Request"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T16:28:46.057Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/checks-am-pull-request"
base: "main"
worktree: ".claude/worktrees/checks-am-pull-request"
created_at: "2026-12-30T16:28:46.057Z"
updated_at: "2026-12-30T16:29:11.142Z"
github:
  number: 424
  url: "https://github.com/MichaelKayos/Minimap/pull/424"
  node_id: "PR_kwDOWAAyNc8AAAABblvbJA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "7163ab874b6763369803e52d25e35b446cc30055"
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
    pending: 1
    skipped: 0
    failing_names: []
  additions: 1239
  deletions: 202
  changed_files: 44
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T16:29:07Z"
  updated_at: "2026-12-30T16:29:10Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T16:29:11.142Z"
---

# Checks an einem Pull Request

`pr-feature-checks-am-pull-request-58ec4e8` · [#424](https://github.com/MichaelKayos/Minimap/pull/424) · Stufe: in-development

## Worum es geht

**Was:** An einem Pull Request lassen sich eigene Checks anlegen, die nur dort gelten. Die Checks des Projekts stehen in jedem Pull Request und sind dort fest. Checks bekommen Kategorie, Labels und Quelldateien und können auf eine Prüfung zeigen, die nur in der CI läuft.

**Schon gebaut, bisher für Agenten und CLI:** Tickets 18, 19 und 20. **Offen:** die Ansicht am Handy (21) und welche Checks zu geänderten Dateien passen (22).

**Nutzen:** Was nur für eine Änderung wichtig ist, lässt sich genau dort prüfen, ohne die Checks aller anderen zu ändern.

**Outcome:** Annahme: Wer einen Pull Request abnimmt, sieht an einer Stelle, welche Prüfungen für diese Änderung wesentlich sind und wie sie ausgingen.

![Clickdummy am Handy: eigene Checks und Checks des Projekts an einem Pull Request](https://raw.githubusercontent.com/MichaelKayos/Minimap/8e51f0d8897faa58c73716f84a899998ca115fd0/a1.png)

Clickdummy, noch nicht gebaut.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/18-kategorie-labels-quelldateien.md`
- `.scratch/checks/issues/19-checks-die-woanders-laufen.md`
- `.scratch/checks/issues/20-checks-am-pull-request.md`
- `.scratch/checks/issues/21-checks-am-pull-request-am-handy.md`
- `.scratch/checks/issues/22-wesentliche-tests-zu-geaenderten-dateien.md`

## Von Hand prüfen

- An einem Pull Request mit `checks.save` und `pull` einen Check anlegen: Er steht dort und in keinem anderen.
- Einen Check mit `remote: <Name eines CI-Checks>` anlegen: Am Pull Request steht das Ergebnis der CI.

## Offen

- Checks am Pull Request starten nicht von selbst.
- Der Schutz der Pflicht-Checks gilt nur über Minimap. Eine Änderung der Datei direkt im Branch steht im Diff.
- Ein Remote-Check wurde noch an keinem echten Pull Request gesehen.
- Das ADR zur Ablage neben der Akte fehlt noch.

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

<!-- minimap-pr: pr-feature-checks-am-pull-request-58ec4e8 -->

## Kommentare
