---
schema_version: 3
id: "pr-feature-analytics-dienst-6361729"
title: "Technische Einzelmessungen und Zusammenhänge je Umgebung"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T15:13:17.524Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/analytics-dienst"
base: "feature/analytics-basis"
worktree: ".claude/worktrees/feature-analytics-dienst"
created_at: "2027-01-02T15:13:17.524Z"
updated_at: "2027-01-02T15:22:40.712Z"
github:
  number: 75
  url: "https://github.com/Luis85/Minimap-Fork/pull/75"
  node_id: "PR_kwDOWhOD9c8AAAABcVorOQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "ca0e2a0ee152b4ec5d52ce8fa332842d10a1640a"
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
    pending: 2
    skipped: 0
    failing_names: []
  additions: 648
  deletions: 60
  changed_files: 44
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T15:22:37Z"
  updated_at: "2027-01-02T15:22:38Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T15:22:40.712Z"
---

# Technische Einzelmessungen und Zusammenhänge je Umgebung

`pr-feature-analytics-dienst-6361729` · [#75](https://github.com/Luis85/Minimap-Fork/pull/75) · Stufe: in-development

## Worum es geht

**Was:** Technische Aufrufe, Agentenbezüge und Verbrauch je Arbeitsschritt getrennt von Vorschauinhalten lesen.

**Nutzen:** Langsame Aufrufe und belegte Delegationen untersuchen.

**Outcome:** Die lokale Zeitgrenze lässt sich je Umgebung ändern, auch auf unbegrenzt.

**Vorhaben:** neben der Roadmap

## Tickets

Fortsetzung von [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/issues/26-werkzeuganalyse.md). Grundlage #64. Reihenfolge der Entwürfe #74 → #75 → #76 → #77 → #78.

## Von Hand prüfen

Unter Kosten → Analyse die technischen Einzelmessungen von 30 Tagen auf „Ohne Zeitlimit“ stellen. Über MCP `calls`, `agents` und `analytics.trace` ohne Vorschaufreigabe lesen.

## Offen

Die Zeitgrenze gilt je Umgebung. Die vorhandenen Quellen können unvollständig sein. Eingaben und Ergebnisse bleiben getrennt und auf sieben Tage begrenzt.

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
<!-- minimap-pr: pr-feature-analytics-dienst-6361729 -->

## Kommentare
