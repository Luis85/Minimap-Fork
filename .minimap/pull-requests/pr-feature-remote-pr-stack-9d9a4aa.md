---
schema_version: 3
id: "pr-feature-remote-pr-stack-9d9a4aa"
title: "PRs im Chatbaum anlegen und von PRs abzweigen"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-26T11:44:20.105Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/remote-pr-stack"
base: "feature/remote-backlog"
worktree: ".claude/worktrees/feature-remote-pr-stack"
created_at: "2026-12-26T11:44:20.105Z"
updated_at: "2026-12-26T13:00:18.759Z"
github:
  number: 385
  url: "https://github.com/MichaelKayos/Minimap/pull/385"
  node_id: "PR_kwDOWAAyNc8AAAABaWH4Rg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "cdac6bde4690415d6cfeb5fd9d797bf80b6c4d9f"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 2
    failing: 0
    pending: 0
    skipped: 12
    failing_names: []
  additions: 165
  deletions: 0
  changed_files: 2
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T11:46:18Z"
  updated_at: "2026-12-26T13:00:17Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T13:00:18.759Z"
---

# PRs im Chatbaum anlegen und von PRs abzweigen

`pr-feature-remote-pr-stack-9d9a4aa` · [#385](https://github.com/MichaelKayos/Minimap/pull/385) · Stufe: design

## Worum es geht

**Was:** Der erste Chat ist die Wurzel. Jeder weitere Chat und jeder PR bekommt einen Zettel mit einem Kerngedanken. Antippen öffnet die Unterhaltung. Die aufklappbare Liste und die frei verschiebbare Karte zeigen denselben Baum.

**Nutzen:** Wer nach einer Pause weiterarbeitet, findet den Gedanken wieder, aus dem eine Änderung entstanden ist. Die PR-Nummern in der geöffneten Ansicht zeigen, worauf der Code heute aufbaut.

**Outcome:** Annahme – auf dem Handy lässt sich vom ersten Chat bis zum dritten PR und zurück zu einem Seitengespräch navigieren, ohne den Zusammenhang zu verlieren.

![Gedankenbaum mit dem ersten Chat, dem PR-Stack und zwei Seitengesprächen](https://raw.githubusercontent.com/MichaelKayos/Minimap/c5dfdcd2224ad6a94b9fae41a2d602e0b127efc5/gedanken.png)

**Vorhaben:** Von unterwegs weiterarbeiten

**Basis im Umsetzungsstack:** #387 (feature/remote-backlog).

## Tickets

Designrunde vor dem Ticketschnitt. [Konzept und Abnahme A1–A9](https://github.com/MichaelKayos/Minimap/blob/feature/remote-pr-stack/.scratch/remote-control/specs/pr-stack.md) · [Clickdummy und Anleitung](https://github.com/MichaelKayos/Minimap/tree/feature/remote-pr-stack/.scratch/remote-control/prototype/pr-stack)

## Von Hand prüfen

- Im Clickdummy „Server ohne Fenster“ öffnen, einen weiteren PR abzweigen und von der Liste zur Karte wechseln.
- Über „Alles zeigen“ den ganzen Baum einpassen. „Geräte koppeln“ öffnen und über den Querverweis zum Watcher und zurück springen.
- In der Variante „Geänderte Git-Basis“ den Weg zu #385 mit dem aktuellen PR-Stack im Zettel vergleichen.

## Offen

Querverweise und Anordnung der Zettel mit dem Nutzer abstimmen. Für zusammengeführte Gespräche die Auswahl des sichtbaren Vorgängers klären. Der Einstieg für bestehende PRs ohne Chat ist offen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Clickdummy verwendet die Nummern aus dem Stack von #372 und simulierte Gespräche. Ein Zettel behält seinen Platz, wenn sich die Git-Basis ändert.
- Abzweigen und Verknüpfen wirken nur bis zum Neuladen. Es entstehen keine echten Sessions, Branches oder PRs.
- Ein Revert entfernt nur Entwurf, Clickdummy und die zugehörigen Angaben im PR-Eintrag.

</details>

## Prüfung

Clickdummy als einzelne HTML-Datei gebaut. Im Browser bei 360 und 1040 Pixeln beide Ansichten, Abzweigen und Querverweise durchgespielt. Zusätzlich nur den ersten Chat, 24 Zettel, lange Titel, abweichende Git-Basis, Verschieben und simulierten Zwei-Finger-Zoom geprüft. Die Abnahme auf einem echten Handy steht aus.

<!-- minimap-pr: pr-feature-remote-pr-stack-9d9a4aa -->

## Kommentare
