---
schema_version: 3
id: "pr-feature-analytics-laufzeit-bd2a8d7"
title: "Laufzeit von App und Harness je Umgebung untersuchen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T15:15:36.401Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/analytics-laufzeit"
base: "feature/analytics-dienst"
worktree: ".claude/worktrees/feature-analytics-dienst"
created_at: "2027-01-02T15:15:36.401Z"
updated_at: "2027-01-02T15:22:51.909Z"
github:
  number: 76
  url: "https://github.com/Luis85/Minimap-Fork/pull/76"
  node_id: "PR_kwDOWhOD9c8AAAABcVoz7g"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "fcf692db6f1726da3261a6db94b907bbf371f357"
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
  additions: 792
  deletions: 80
  changed_files: 40
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T15:22:47Z"
  updated_at: "2027-01-02T15:22:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T15:22:51.909Z"
---

# Laufzeit von App und Harness je Umgebung untersuchen

`pr-feature-analytics-laufzeit-bd2a8d7` · [#76](https://github.com/Luis85/Minimap-Fork/pull/76) · Stufe: in-development

## Worum es geht

**Was:** Zeiten für Zugriffsprüfung, Operation, Session, Adapter und Warten auf das Modell erfassen.

**Nutzen:** Zeitanteile mit übergeordneten Aufrufen und Versionen untersuchen.

**Outcome:** Agenten lesen abgeschlossene Messungen ohne Eingaben und Ergebnisse.

**Vorhaben:** neben der Roadmap

## Tickets

Fortsetzung von [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/issues/26-werkzeuganalyse.md). Grundlage #64. Reihenfolge der Entwürfe #74 → #75 → #76 → #77 → #78.

## Von Hand prüfen

Eine Operation ausführen und anschließend `analytics.read` mit `section=spans` aufrufen. Die Kennung der übergeordneten Messung mit der Operation vergleichen.

## Offen

Die Messungen können sich zeitlich überlappen. Das Profil speichert bis zu 2048 Intervalle. Der separate Autopilot hält seine Messungen im Speicher.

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
<!-- minimap-pr: pr-feature-analytics-laufzeit-bd2a8d7 -->

## Kommentare
