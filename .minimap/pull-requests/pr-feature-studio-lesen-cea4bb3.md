---
schema_version: 3
id: "pr-feature-studio-lesen-cea4bb3"
title: "Studio lesen über Fenster, CLI und MCP (design-studio/30)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T08:53:14.724Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/studio-lesen"
base: "feature/dateien-94"
worktree: ".claude/worktrees/feature-studio-lesen"
created_at: "2027-01-02T08:53:14.724Z"
updated_at: "2027-01-02T08:53:51.159Z"
github:
  number: 61
  url: "https://github.com/Luis85/Minimap-Fork/pull/61"
  node_id: "PR_kwDOWhOD9c8AAAABcRofAg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "bd3da48fd9d584db235fbec46d30301e50c1a989"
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
  additions: 59
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T08:53:33Z"
  updated_at: "2027-01-02T08:53:50Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T08:53:51.159Z"
---

# Studio lesen über Fenster, CLI und MCP (design-studio/30)

`pr-feature-studio-lesen-cea4bb3` · [#61](https://github.com/Luis85/Minimap-Fork/pull/61) · Stufe: in-development

## Worum es geht

**Was:** Die sechs Lesewege des Studios aus Schritt 9 erhalten gemeinsame Operationen für Fenster, CLI und MCP.

**Nutzen:** Prototypen, Quellen, Rückmeldungen, Aufträge und Dev-Browser-Ziele lassen sich im richtigen Projekt auch ohne Fenster abrufen.

**Outcome:** Der Prüftab bleibt an das Fenster gebunden. Ohne Fenster erhält der Aufrufer dafür den Grund `no-window`.

**Vorhaben:** Minimap rund machen

## Tickets

- [design-studio/30](https://github.com/Luis85/Minimap-Fork/blob/001028d60ab4545c93befb0496c28a09d2b878b2/.scratch/design-studio/issues/30-studio-lesen-prototypen-rueckmeldungen-auftraege-und-pruefta.md)

## Von Hand prüfen

Zwei Projekte öffnen und die Ergebnisse im Fenster und in der CLI vergleichen. Den Prüftab ohne Fenster abfragen.

## Änderungen

Entwurf auf Basis von #57, Gruppe ST-1.

## Prüfung

- [ ] Zugriffsrechte, Trennung der Projekte und Ende der Beobachtung
- [ ] Automatisierte Prüfungen

## Offen

Implementierung und Prüfung laufen.

<!-- minimap-pr: pr-feature-studio-lesen-cea4bb3 -->

## Kommentare
