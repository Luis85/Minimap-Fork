---
schema_version: 3
id: "pr-feature-analytics-basis-6e8b774"
title: "Gemeinsamer Analysestand für MCP und Export"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T15:06:21.832Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/analytics-basis"
base: "feature/tool-analyse"
worktree: ".claude/worktrees/feature-analytics-basis"
created_at: "2027-01-02T15:06:21.832Z"
updated_at: "2027-01-02T15:18:51.072Z"
github:
  number: 74
  url: "https://github.com/Luis85/Minimap-Fork/pull/74"
  node_id: "PR_kwDOWhOD9c8AAAABcVleuQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "d9bb474bb6551c33875a3faf23df0bdbb0cb3500"
  head_repository: "Luis85/Minimap-Fork"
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
  additions: 62
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T15:18:18Z"
  updated_at: "2027-01-02T15:18:19Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T15:18:51.072Z"
---

# Gemeinsamer Analysestand für MCP und Export

`pr-feature-analytics-basis-6e8b774` · [#74](https://github.com/Luis85/Minimap-Fork/pull/74) · Stufe: in-development

## Worum es geht

**Was:** Einen Analysestand über alle Abschnitte lesen und Quellen zusammenführen.

**Nutzen:** Auswertungen bleiben während der Abfrage vergleichbar.

**Outcome:** Agenten erkennen fehlende Daten und können denselben Stand seitenweise untersuchen.

**Vorhaben:** neben der Roadmap

## Tickets

Fortsetzung von [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/issues/26-werkzeuganalyse.md). Grundlage #64. Reihenfolge der Entwürfe #74 → #75 → #76 → #77 → #78.

## Von Hand prüfen

Mit `analytics.snapshot` einen Stand anlegen. Mit gleicher Auswahl über `analytics.read` zwischen Tageswerten, Sessions und Vorschauen wechseln. Die Freigabe zurückziehen und den Vorschauabruf wiederholen.

## Offen

Ein Stand gilt für höchstens fünf Minuten. Bei bereits aggregierten Daten hat das Transkript nur innerhalb desselben Tages und Werkzeugs Vorrang.

## Änderungen

<details>
<summary>Für Reviewer</summary>

[Technischer Vertrag und Grenzen](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/specs/werkzeuganalyse.md)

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

## Kommentare
<!-- minimap-pr: pr-feature-analytics-basis-6e8b774 -->

## Kommentare
