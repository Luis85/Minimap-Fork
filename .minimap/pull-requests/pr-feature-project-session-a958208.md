---
schema_version: 3
id: "pr-feature-project-session-a958208"
title: "Project Session Persistence"
stage: "ideation"
claim:
  status: "claimed"
  since: "2026-12-26T13:21:00.335Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/project-session-persistence"
base: "feature/remote-pr-stack"
worktree: ".claude/worktrees/feature-project-session-persistence"
created_at: "2026-12-26T13:21:00.335Z"
updated_at: "2026-12-26T13:27:05.825Z"
github:
  number: 389
  url: "https://github.com/MichaelKayos/Minimap/pull/389"
  node_id: "PR_kwDOWAAyNc8AAAABaXQSOw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:ideation"
  milestone: null
  head_sha: "ba6b5572786f23372a85aa6e8c9d7e13c6ab200e"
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
    passing: 0
    failing: 0
    pending: 1
    skipped: 0
    failing_names: []
  additions: 112
  deletions: 0
  changed_files: 2
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T13:27:02Z"
  updated_at: "2026-12-26T13:27:04Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T13:27:05.825Z"
---

# Project Session Persistence

`pr-feature-project-session-a958208` · [#389](https://github.com/MichaelKayos/Minimap/pull/389) · Stufe: ideation

## Worum es geht

**Was:** Einzelne Sessions lassen sich als reine Metadaten auf dem Git-Branch `sessions` veröffentlichen. Chat-Inhalte bleiben lokal.

**Nutzen:** Wer einen Pull Request im Knowledge-Graphen öffnet, kann die zugehörige Session auch ohne lokalen Chat finden.

**Outcome:** Annahme – zwei Arbeitskopien erkennen dieselbe freigegebene Session als einen Knoten mit derselben PR-Verknüpfung.

~~~mermaid
flowchart LR
  A[Lokale Session] --> B[Metadaten prüfen und freigeben]
  B --> C[Branch sessions]
  C --> D[Session im Knowledge-Graphen]
  D --> E[Pull Request]
~~~

**Vorhaben:** Mit anderen zusammen arbeiten

Direkte Basis ist #385. Die Verteilung orientiert sich an #388 und funktioniert unabhängig von der Inbox.

## Tickets

[Entwurf und Abnahme A1–A4](https://github.com/MichaelKayos/Minimap/blob/feature/project-session-persistence/.scratch/sessions/specs/project-session-persistence.md). Noch keine Umsetzungstickets.

## Von Hand prüfen

Eine Session mit PR-Bezug veröffentlichen. In einer zweiten Arbeitskopie zweimal abrufen. Den einzelnen Knoten und seine Kante prüfen und die gesamte Branch-Historie auf Chat-Inhalte kontrollieren.

## Offen

Welche Verknüpfungen braucht die erste Version? Wie lassen sich veröffentlichte Zuordnungen korrigieren oder zurückziehen?

## Änderungen

<details>
<summary>Für Reviewer</summary>

Der Draft dokumentiert den Vorschlag. Er legt keinen Datenbranch an und veröffentlicht keine Sessions. Die öffentliche ID bleibt von der lokalen Anbieter-ID getrennt.

</details>

## Prüfung

Git akzeptiert den Branchnamen `sessions`. Die Abnahme mit zwei Arbeitskopien folgt bei der Umsetzung.

<!-- minimap-pr: pr-feature-project-session-a958208 -->

## Kommentare
