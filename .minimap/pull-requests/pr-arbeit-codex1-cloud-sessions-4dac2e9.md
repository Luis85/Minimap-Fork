---
schema_version: 3
id: "pr-arbeit-codex1-cloud-sessions-4dac2e9"
title: "Cloud-Aufträge über Codex und Claude Code im Desktop starten und prüfen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2027-01-01T13:18:17.669Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "arbeit/codex1-cloud-sessions"
base: "arbeit/codex1-release-gemeinsam"
worktree: "."
created_at: "2027-01-01T13:18:17.669Z"
updated_at: "2027-01-01T13:19:00.556Z"
github:
  number: 31
  url: "https://github.com/Luis85/Minimap-Fork/pull/31"
  node_id: "PR_kwDOWhOD9c8AAAABcFdv3Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-review"
    - "claimed"
  milestone: null
  head_sha: "3ebabb68e832e6910465f8ba7c6ae0b35360ced9"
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
    passing: 1
    failing: 0
    pending: 2
    skipped: 0
    failing_names: []
  additions: 1093
  deletions: 20
  changed_files: 25
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T13:18:33Z"
  updated_at: "2027-01-01T13:18:54Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T13:19:00.556Z"
---

# Cloud-Aufträge über Codex und Claude Code im Desktop starten und prüfen

`pr-arbeit-codex1-cloud-sessions-4dac2e9` · [#31](https://github.com/Luis85/Minimap-Fork/pull/31) · Stufe: in-review

## Worum es geht

**Was:** Im Dialog „Neue Session“ lassen sich über die installierten Herstellerprogramme Codex-Aufträge starten und prüfen sowie Claude-Websitzungen starten oder wieder öffnen.

**Nutzen:** Wer im Projekt arbeitet, kann direkt eine Aufgabe übergeben und das Ergebnis im Terminal lesen. Der lokale Entwurf bleibt getrennt.

**Outcome:** Wir erwarten, dass sich ein Auftrag im richtigen Webkonto wiederfinden lässt und ein Verbindungsabbruch keine zweite Übermittlung auslöst.

```mermaid
flowchart LR
  A["Neue Session"] --> B["Cloud-Session"]
  B --> C["Codex · Start, Status oder Diff"]
  B --> D["Claude · Start oder Verbinden"]
  C --> E["Ausgabe im Terminal"]
  D --> E
```

**Vorhaben:** neben der Roadmap

## Tickets

Eigenständiger Auftrag des Nutzers. Der passive Verweis aus sessions/114 bleibt getrennt.

## Von Hand prüfen

- Im freigegebenen Testprojekt die CLI-Anmeldung und den Tarif prüfen. Einen Codex-Auftrag im Web wiederfinden und Status sowie Diff abfragen.
- Eine Claude-Websitzung starten und die gleiche Sitzung erneut verbinden.
- Das Fenster nach schneller Antwort neu laden und die Ausgabe prüfen.

## Offen

Kein echter Abo-Auftrag in der automatisierten Prüfung. Kein dauerhafter Cloud-Katalog, keine mobilen Starts oder automatischen Worker in diesem PR.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- [Konzept und Schaubilder](https://github.com/Luis85/Minimap-Fork/blob/arbeit/codex1-cloud-sessions/docs/cloud-sessions.md) mit Abgrenzung zu ADR 0066.
- Feste CLI-Aufrufe, Prüfung von Anbieter, Konto, Ziel und Arbeitsordner. Die CLI nutzt ihre eigene Anmeldung.
- Direktstart nur auf Nutzeraktion. Keine automatische Übernahme von Änderungen.
- Ausgabe bleibt nach erfolgreichem Ende im Terminal lesbar.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Die Ergebnisse der automatisierten Tests stehen in den GitHub-Checks. Die Live-Abnahme am Abo steht noch aus.

</details>

<!-- minimap-pr: pr-arbeit-codex1-cloud-sessions-4dac2e9 -->

## Kommentare
