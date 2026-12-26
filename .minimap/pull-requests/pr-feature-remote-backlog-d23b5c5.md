---
schema_version: 3
id: "pr-feature-remote-backlog-d23b5c5"
title: "Remote Control - Feature-Backlog, Planung und Arbeitsstände"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T11:59:07.129Z"
blocked_by: []
arbeitsstand: null
branch: "feature/remote-backlog"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-remote-backlog"
created_at: "2026-12-26T11:59:07.129Z"
updated_at: "2026-12-26T11:59:07.129Z"
github: null
---

# Remote Control - Feature-Backlog, Planung und Arbeitsstände

`pr-feature-remote-backlog-d23b5c5` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Das Backlog am Handy hat drei Bereiche. Im Feature-Backlog verwalte ich Epics, Features, Tickets und ihre PRs. In der Planung bereite ich neue PRs vor. Unter Arbeitsstände sehe ich meine PRs, ihren Fortschritt und offene Blocker.

**Nutzen:** Ein lokaler Projektordner mit Markdown und Frontmatter reicht für den gesamten Ablauf. Git, GitHub und Azure DevOps können Daten abgleichen. Auch während ein Anbieter nicht antwortet, kann ich weiterarbeiten.

**Outcome:** Annahme – vom ersten Epic bis zum abgeschlossenen lokalen PR gelingt jeder Schritt ohne Integration. Ein hängender Abgleich verzögert weder die Navigation noch das Speichern.

~~~mermaid
flowchart TD
  F[Feature-Backlog] -->|Tickets auswählen| P[Planung]
  P -->|Lokalen PR übernehmen| A[Arbeitsstände]
  A -->|Ticket öffnen| F
  F <--> M[Markdown und Frontmatter]
  P <--> M
  A <--> M
  M <-.-> S[Optionaler Abgleich mit Git, GitHub und Azure DevOps]
~~~

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

Noch keine Umsetzungstickets. [Entwurf und Abnahme A1–A6](https://github.com/MichaelKayos/Minimap/blob/feature/remote-backlog/.scratch/remote-control/specs/backlog.md)

## Von Hand prüfen

- Ohne Git und Anbieter ein Epic mit Feature und Tickets anlegen, einen PR planen, übernehmen und nach Neustart abschließen.
- Während eines blockierten Abgleichs zwischen den Ansichten wechseln und lokal speichern.

## Offen

Kompatibilität der bestehenden Epic-Konfiguration und der PR-Einträge ohne Git-Felder klären. Die vorgeschlagenen Zeitziele am Referenzgerät prüfen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Aufbau auf #372 und Beitrag zum Zielbild #386.
- Heute liest das Backlog die PRs aus Git-Branches. Der Entwurf macht die lokalen Dateien zur gemeinsamen Grundlage aller drei Bereiche.
- Ein Revert entfernt nur Entwurf, Verweis und PR-Eintrag. Keine Bestandsdaten werden migriert.

</details>

## Prüfung

Die Abnahme beschreibt den vollständigen lokalen Ablauf, konkurrierende Änderungen und verzögerte Antworten. Die Laufzeitmessungen folgen bei der Umsetzung.

## Kommentare
