---
schema_version: 3
id: "pr-feature-analytics-mcp-bcff13b"
title: "Verlauf und Dateisuche als MCP-Momentaufnahme lesen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T15:19:51.685Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/analytics-mcp"
base: "feature/analytics-katalog"
worktree: ".claude/worktrees/feature-analytics-dienst"
created_at: "2027-01-02T15:19:51.685Z"
updated_at: "2027-01-02T15:23:16.758Z"
github:
  number: 78
  url: "https://github.com/Luis85/Minimap-Fork/pull/78"
  node_id: "PR_kwDOWhOD9c8AAAABcVpHkg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "f1324ee2dd2a472174d0a43cc6f2fbbfe659b788"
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
  additions: 445
  deletions: 52
  changed_files: 26
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T15:23:12Z"
  updated_at: "2027-01-02T15:23:13Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T15:23:16.758Z"
---

# Verlauf und Dateisuche als MCP-Momentaufnahme lesen

`pr-feature-analytics-mcp-bcff13b` · [#78](https://github.com/Luis85/Minimap-Fork/pull/78) · Stufe: in-development

## Worum es geht

**Was:** Dateinamen, Texttreffer und Sessionverlauf per MCP lesen.

**Nutzen:** Agenten erhalten begrenzte Antworten für bisherige Streams.

**Outcome:** Antworten melden Kürzungen und beachten Zugriffsrechte.

**Vorhaben:** neben der Roadmap

## Tickets

Fortsetzung von [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/analytics-mcp/.scratch/kosten/issues/26-werkzeuganalyse.md). Grundlage #64. Reihenfolge der Entwürfe #74 → #75 → #76 → #77 → #78.

## Von Hand prüfen

Mit `call-operation` die Operationen `sessions.timeline-snapshot`, `files.search-snapshot` und `files.search-text-snapshot` abrufen. Bei einem großen Ergebnis das Feld `truncated` prüfen.

## Offen

Die Momentaufnahme begrenzt Antwortgröße und Zeilenanzahl. Die vorhandenen Streams bleiben für laufende Aktualisierungen verfügbar.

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
<!-- minimap-pr: pr-feature-analytics-mcp-bcff13b -->

## Kommentare
