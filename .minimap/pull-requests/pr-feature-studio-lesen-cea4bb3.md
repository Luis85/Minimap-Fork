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
updated_at: "2027-01-02T10:49:57.784Z"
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
  head_sha: "4a9caa54525661ea134012e5a8c299cc1146216f"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 11
    failing: 0
    pending: 0
    skipped: 11
    failing_names: []
  additions: 1943
  deletions: 287
  changed_files: 45
  commits: 16
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T08:53:33Z"
  updated_at: "2027-01-02T10:49:55Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T10:49:57.784Z"
---

# Studio lesen über Fenster, CLI und MCP (design-studio/30)

`pr-feature-studio-lesen-cea4bb3` · [#61](https://github.com/Luis85/Minimap-Fork/pull/61) · Stufe: in-development

## Worum es geht

**Was:** Die sechs Lesewege des Studios aus Schritt 9 erhalten gemeinsame Operationen für Fenster, CLI und MCP.

**Nutzen:** Prototypen, Quellen, Rückmeldungen, Aufträge und Dev-Browser-Ziele lassen sich im richtigen Projekt auch ohne Fenster abrufen.

**Outcome:** Der Prüftab bleibt an das Fenster gebunden. Ohne Fenster erhält der Aufrufer dafür den Grund `no-window`.

**Vorhaben:** Minimap rund machen

## Tickets

- [design-studio/30](https://github.com/Luis85/Minimap-Fork/blob/feature/studio-lesen/.scratch/design-studio/issues/30-studio-lesen-prototypen-rueckmeldungen-auftraege-und-pruefta.md)

## Von Hand prüfen

Zwei Projekte öffnen und die Ergebnisse im Fenster und in der CLI vergleichen. Den Prüftab ohne Fenster abfragen.

## Änderungen

Entwurf auf Basis von #57, Gruppe ST-1. [Soll/Ist der Zielarchitektur](https://github.com/Luis85/Minimap-Fork/blob/4a9caa54525661ea134012e5a8c299cc1146216f/docs/zielarchitektur-soll-ist.md)

- API 1.30 führt zwei Einzelaufrufe und vier Ströme ein. Die vier zusätzlichen Einzelabfragen für MCP verwenden jeweils den ersten Stand des zugehörigen Stroms.
- Ein Leser je Umgebung und Sicht trennt die Nachführung im Fenster von reinen Lesezugriffen. Der erste Stand wartet auf die Ergebnisdateien.
- Der Prüftab benötigt `view`, die übrigen Wege `see`. Host und Renderer behalten ihre Laufzeitaufgaben.

## Prüfung

- [x] Zugriffsrechte, Trennung der Projekte und Ende der Beobachtung
- [x] `check:push` und `quality:change` gegen #57
- [x] [Entwurfsprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53282941223)

## Offen

Drei Fälle sind lokal fehlgeschlagen. Die vollständige erste E2E-Stufe bestand in der CI mit 342 Fällen. Die Schreibwege des Studios bleiben separat.

<!-- minimap-pr: pr-feature-studio-lesen-cea4bb3 -->

## Kommentare
