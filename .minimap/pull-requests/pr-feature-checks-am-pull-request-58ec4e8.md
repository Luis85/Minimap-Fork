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
updated_at: "2026-12-30T17:11:07.695Z"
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
  head_sha: "fa76df3f9dadcac39a37ed6c36f9e18ea57866c9"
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
    passing: 8
    failing: 3
    pending: 0
    skipped: 21
    failing_names:
      - "Betroffene Unit-Tests (Linux, 1/2)"
      - "Betroffene Unit-Tests (Linux, 2/2)"
      - "Entwurf grün"
  additions: 1281
  deletions: 202
  changed_files: 44
  commits: 7
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T16:29:07Z"
  updated_at: "2026-12-30T17:11:07Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T17:11:07.695Z"
---

# Checks an einem Pull Request

`pr-feature-checks-am-pull-request-58ec4e8` · [#424](https://github.com/MichaelKayos/Minimap/pull/424) · Stufe: in-development

## Worum es geht

**Was:** An einem Pull Request lassen sich eigene Checks anlegen, die nur dort gelten. Die Checks des Projekts stehen in jedem Pull Request und sind dort fest. Checks bekommen Kategorie, Labels und Quelldateien und können auf eine Prüfung zeigen, die nur in der CI läuft.

**Für wen:** Agenten und CLI bedienen alles (18, 19, 20, 22). Am Handy legt der Mensch eigene Checks an, ändert und löscht sie (21). „Speichern“ legt gleich einen Commit im Branch an und pusht ihn. Checks, deren Quelldateien der Pull Request ändert, tragen „Betrifft diese Änderung“.

**Nutzen:** Was nur für eine Änderung wichtig ist, lässt sich genau dort prüfen, ohne die Checks aller anderen zu ändern.

**Outcome:** Annahme: Wer einen Pull Request abnimmt, sieht an einer Stelle, welche Prüfungen für diese Änderung wesentlich sind und wie sie ausgingen.

![Gebaute Handyansicht: eigene Checks und Checks des Projekts, Formular, Aufklappen und Rückfrage beim Löschen](https://raw.githubusercontent.com/MichaelKayos/Minimap/b2ae545aad21ae8a038aa6fdcd07d2c1f64e00c3/alle.png)

Gebaute Handyseite mit Testdaten.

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
- Am Handy unter „Prüfungen“ einen Check anlegen, ändern und löschen: Jeder Schritt steht als Commit im Branch.

## Offen

- Eigene Checks lassen sich am Handy noch nicht freigeben, starten oder beurteilen (Ticket 23).
- Liegt der Branch in keinem Ordner auf dem Rechner, sind die Checks nur lesbar.
- Stehen fremde ungepushte Commits im Branch, wird committet, aber nicht gepusht; das Handy sagt es.
- Hooks und Signaturen: Dann geht der Commit nur im Terminal.
- Checks am Pull Request starten nicht von selbst.
- Der Schutz der Pflicht-Checks gilt nur über Minimap. Eine Änderung der Datei direkt im Branch steht im Diff.
- Ein Remote-Check wurde noch an keinem echten Pull Request gesehen.
- Der Push an GitHub vom Handy aus ist nur gegen ein lokales Git-Remote getestet.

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
