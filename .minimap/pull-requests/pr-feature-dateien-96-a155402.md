---
schema_version: 3
id: "pr-feature-dateien-96-a155402"
title: "Dateisuche und Markdown-Index je Umgebung nutzen (dateien/96)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T20:11:57.169Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-96"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-96"
created_at: "2027-01-01T20:11:57.169Z"
updated_at: "2027-01-01T20:18:39.727Z"
github:
  number: 47
  url: "https://github.com/Luis85/Minimap-Fork/pull/47"
  node_id: "PR_kwDOWhOD9c8AAAABcKUwwg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "caaaba4139b533a89af45eb735e67a119512834b"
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
  additions: 977
  deletions: 260
  changed_files: 26
  commits: 16
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T20:18:00Z"
  updated_at: "2027-01-01T20:18:32Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T20:18:39.727Z"
---

# Dateisuche und Markdown-Index je Umgebung nutzen (dateien/96)

`pr-feature-dateien-96-a155402` · [#47](https://github.com/Luis85/Minimap-Fork/pull/47) · Stufe: in-development

## Worum es geht

**Was** – Die Dateiliste, Textsuche und der Markdown-Index hängen an der Umgebung. Aufbau auf #30 mit Ordnerüberwachung und Vorschau aus #44.

**Nutzen** – Fenster und Aufrufer ohne Fenster teilen denselben Index. Eine neue Suche beendet nur den eigenen Lauf.

**Outcome** – Annahme ist, dass die Dienste auch ohne Fenster nutzbar sind und eine geschlossene Umgebung keine Suche zurücklässt. Geschützte Dateien bleiben dem Besitzer vorbehalten.

**Vorhaben** – Minimap rund machen

## Tickets

- [dateien/95](https://github.com/Luis85/Minimap-Fork/blob/feature/dateien-96/.scratch/dateien/issues/95-dateien-ohne-fenster-ordnerwaechter-und-vorschau-haengen-an.md)
- [dateien/96](https://github.com/Luis85/Minimap-Fork/blob/feature/dateien-96/.scratch/dateien/issues/96-dateien-ohne-fenster-dateiliste-textsuche-und-markdown-index.md)

## Von Hand prüfen

Zwei Fenster öffnen und parallel suchen. In einem Fenster die Suche wechseln und im anderen Treffer öffnen. Linkvorschläge und Rückverweise prüfen.

## Offen

Zusammenbau und Prüfungen auf #30.

<!-- minimap-pr: pr-feature-dateien-96-a155402 -->

## Kommentare
