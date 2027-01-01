---
schema_version: 3
id: "pr-feature-mobiler-projektstart-d3745e5"
title: "Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen"
stage: "design"
claim:
  status: "claimed"
  since: "2027-01-01T11:47:40.070Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/mobiler-projektstart"
base: "main"
worktree: ".claude/worktrees/feature-mobiler-projektstart"
created_at: "2027-01-01T11:47:40.070Z"
updated_at: "2027-01-01T12:05:00.782Z"
github:
  number: 28
  url: "https://github.com/Luis85/Minimap-Fork/pull/28"
  node_id: "PR_kwDOWhOD9c8AAAABcEmc8A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:design"
    - "claimed"
  milestone: null
  head_sha: "1cbb416aa40d0b6be0bc530be9b3e3a30f1598a1"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 42
    failing_names: []
  additions: 139
  deletions: 0
  changed_files: 2
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T11:56:01Z"
  updated_at: "2027-01-01T11:56:11Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T12:05:00.782Z"
features:
  - "remote-control"
---

# Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen

`pr-feature-mobiler-projektstart-d3745e5` · [#28](https://github.com/Luis85/Minimap-Fork/pull/28) · Stufe: design

## Worum es geht

**Was:** Nach der Projektwahl auf dem Handy kann ich direkt schreiben, einen Chat fortsetzen oder einen offenen Pull Request ansehen. Beim ersten Öffnen des Tages zeigt Minimap je Projekt und Gerät einen kurzen Überblick im Chat.

**Nutzen:** Wer schon eine Aufgabe hat, kann sie direkt eingeben. Wer Orientierung braucht, sieht den letzten Stand und einen begründeten nächsten Schritt.

**Outcome:** Wir nehmen an, dass der erste Auftrag ohne Umweg über eine Agentenliste gelingt. Im Durchlauf sollen auch zwei Chats desselben Agenten eindeutig unterscheidbar bleiben.

```mermaid
flowchart TD
    P[Projekt öffnen] --> S[Chat mit freier Eingabe]
    S -. einmal am Tag .-> T[Tagesüberblick im Chat]
    S --> N[Idee oder Aufgabe schreiben]
    S --> F[Chat fortsetzen]
    S --> R[Offenen PR ansehen]
    R -. auf Wunsch als Bezug .-> N
    N --> A[Erstes Senden bindet den Agenten]
    F --> B[Verlauf und Owner bleiben]
```

**Vorhaben:** Von unterwegs weiterarbeiten

[Überblick](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart.md) · [Bildschirm](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/bildschirm.md) · [Anwendungsfälle](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/anwendungsfaelle.md) · [Datenmodell](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md) · [Architektur](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md) · [Datenflüsse](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenfluesse.md)

## Tickets

Designentwurf ohne Umsetzungstickets. Die referenzierten Arbeiten an Sessions, Composer und Remote Control bleiben eigenständig.

## Von Hand prüfen

- Nordlicht zuerst am Rechner, dann auf dem iPhone und dort ein zweites Mal öffnen. Wann erscheint der Tagesüberblick?
- Einen Auftrag schreiben, bevor der Überblick vorliegt. Der ruhende Composer hat eine Zeile.
- Von zwei Chats mit Mia genau den gewünschten öffnen, antworten und zum ursprünglichen Entwurf zurückkehren.
- Einen PR nur ansehen und anschließend die Variante mit bewusst gewähltem Bezug durchspielen.
- Die Bestätigung nach dem ersten Senden unterbrechen. Wie erkennt man, ob der Chat schon existiert?

## Offen

- Im [Designreview](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md#offene-designfragen) sind unter anderem die Zuordnung alter Chats, der Tagesvermerk, die Quellen des Überblicks und der Arbeitsort bei PR-Bezug zu klären.
- Die Ausgestaltung des aktiven Composers wird getrennt bearbeitet.
- Die Freigaben für Konzept und Software-Design stehen aus. Keine Umsetzung und keine Übergabe an den Autopiloten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Drei Textskizzen für den ersten Aufruf, die Rückkehr und ein leeres Projekt.
- Zehn Anforderungen mit sechs Alltagssituationen und zehn Gegenproben.
- Session mit festem Owner, Verlauf, Beteiligten, Verknüpfungen und Metadaten nach ADR 0066 und 0067.
- Lese- und Schreibwege für Menschen und Agenten mit Rechteprüfung und Wiederaufnahme.
- Ausschließlich Dokumentation und PR-Akte. Anwendung, Schnittstellen und Daten bleiben unverändert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- `npm run wertstrom:spur -- .scratch/remote-control/specs/projektstart.md` erfasst zehn Anforderungen. Zuordnung zu Umsetzungstickets und Freigaben bleiben offen.
- Markdown-Verweise, Diagramme und die Zuordnung der 16 Fälle zu den Anforderungen werden am Entwurf geprüft.
- Der [Prüfstand des Drafts](https://github.com/Luis85/Minimap-Fork/pull/28/checks) betrifft die Dokumentation. Ein Test der App auf dem iPhone steht außerhalb dieses PRs.

</details>

<!-- minimap-pr: pr-feature-mobiler-projektstart-d3745e5 -->

## Kommentare
