---
schema_version: 3
id: "pr-feature-analytics-katalog-1f1897e"
title: "Katalogsuche mit Treffern und damaliger Sicht untersuchen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T15:17:53.868Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/analytics-katalog"
base: "feature/analytics-laufzeit"
worktree: ".claude/worktrees/feature-analytics-dienst"
created_at: "2027-01-02T15:17:53.868Z"
updated_at: "2027-01-02T15:23:03.704Z"
github:
  number: 77
  url: "https://github.com/Luis85/Minimap-Fork/pull/77"
  node_id: "PR_kwDOWhOD9c8AAAABcVo87A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "8ebcd541d3bfad503442fbd6df11b855727725a7"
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
  additions: 425
  deletions: 99
  changed_files: 25
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T15:22:58Z"
  updated_at: "2027-01-02T15:23:00Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T15:23:03.704Z"
---

# Katalogsuche mit Treffern und damaliger Sicht untersuchen

`pr-feature-analytics-katalog-1f1897e` · [#77](https://github.com/Luis85/Minimap-Fork/pull/77) · Stufe: in-development

## Worum es geht

**Was:** Suchtreffer mit Rang, Schema und historischer Sicht protokollieren.

**Nutzen:** Agenten erkennen, welche Werkzeuge in der Antwort verfügbar waren.

**Outcome:** Suchtexte bleiben in der getrennt freizugebenden Vorschau.

**Vorhaben:** neben der Roadmap

## Tickets

Fortsetzung von [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/issues/26-werkzeuganalyse.md). Grundlage #64. Reihenfolge der Entwürfe #74 → #75 → #76 → #77 → #78.

## Von Hand prüfen

Mit `search-catalog` eine Suche ausführen und über `analytics.read` mit `section=searches` die verfügbaren Treffer prüfen. Für eine belegte Suche `catalog.at` aufrufen.

## Offen

Die frühere Sicht ist nur bei kompatibler Katalogkennung rekonstruierbar. Der maskierte Suchtext benötigt weiterhin eine Freigabe. Die Reihenfolge belegt keine Absicht.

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
<!-- minimap-pr: pr-feature-analytics-katalog-1f1897e -->

## Kommentare
