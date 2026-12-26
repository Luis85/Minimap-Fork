---
schema_version: 3
id: "pr-feature-project-session-a958208"
title: "Project Session Persistence"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T13:21:00.335Z"
blocked_by: []
arbeitsstand: null
branch: "feature/project-session-persistence"
base: "feature/remote-pr-stack"
worktree: ".claude/worktrees/feature-project-session-persistence"
created_at: "2026-12-26T13:21:00.335Z"
updated_at: "2026-12-26T13:21:00.335Z"
github: null
---

# Project Session Persistence

`pr-feature-project-session-a958208` · noch nicht auf GitHub · Stufe: ideation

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
