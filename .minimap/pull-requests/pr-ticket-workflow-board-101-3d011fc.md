---
schema_version: 3
id: "pr-ticket-workflow-board-101-3d011fc"
title: "Einzelne Tickets haben eine feste Folge"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T23:26:30.214Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "ticket/workflow-board-101"
base: "main"
worktree: ".claude/worktrees/ticket-workflow-board-101"
created_at: "2027-01-01T23:26:30.214Z"
updated_at: "2027-01-02T00:41:27.772Z"
github:
  number: 56
  url: "https://github.com/Luis85/Minimap-Fork/pull/56"
  node_id: "PR_kwDOWhOD9c8AAAABcNLhbA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "7904251941aefda1bf3ea6a3c8a751141647d2f9"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "conflicting"
  merge_state: "dirty"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 1330
  deletions: 65
  changed_files: 53
  commits: 0
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T00:39:39Z"
  updated_at: "2027-01-02T00:39:42Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T00:41:27.772Z"
---

# Einzelne Tickets haben eine feste Folge

`pr-ticket-workflow-board-101-3d011fc` · [#56](https://github.com/Luis85/Minimap-Fork/pull/56) · Stufe: in-development

## Worum es geht

**Was:** Einzelne Tickets bekommen eine feste Reihenfolge, über alle Features hinweg. Der Autopilot nimmt immer das oberste, das sich bauen lässt.

**Nutzen:** Bisher musste man ein ganzes Feature vorziehen, damit ein einzelnes Ticket früher drankam. Jetzt reicht es, dieses eine Ticket nach vorn zu stellen. Ordnen zwei zugleich, geht nichts still verloren: Wer zu spät kommt, erfährt es.

**Outcome:** Annahme: Der Autopilot arbeitet an dem, was als Nächstes zählt, ohne dass jemand Tickets von Hand startet. Erkennbar daran, dass das nächste gestartete Ticket das oberste baubare der Folge ist.

```mermaid
flowchart LR
  F[Geordnete Tickets] --> A[Autopilot]
  R[Übrige nach Epic, Feature, Nummer] --> A
  A --> B{Oberstes baubar?}
  B -->|ja| S[starten]
  B -->|nein| N[nächstes ansehen]
  N --> B
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/workflow-board/issues/101-folge-einzelner-tickets.md` · gebaut, Kriterien offen bis zum grünen Lauf

## Von Hand prüfen

- In einem Testprojekt `.minimap/ticket-order.json` mit zwei Tickets anlegen, den Autopiloten mit einem Platz einschalten: Er startet das erste der Datei.
- Die Datei kaputt speichern und das Feature Backlog öffnen: Ein Hinweis nennt Datei und Grund, die Datei bleibt, wie sie ist.

## Offen

- Noch ohne Bedienung in der App: Ansicht und Ziehen am Handy baut remote-control/314, das Teilen auf Klick workflow-board/102. Bis dahin geht Ordnen über die CLI oder die Datei.
- Die neue Datei bleibt uncommittet. Ein anderer Rechner sieht die Folge erst nach Commit und Push.
- Konflikt mit `main` in zwei Dateien (Liste der Operationen im Test, Liste der Vertragsänderungen), seit das Hauptprojekt #472 dort liegt; bis dahin läuft keine CI.
- Der Solution Architekt liest ADR 0074 noch gegen.
- Nur unter Linux geprüft; macOS und Windows laufen nachts.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Format und Regeln rein in `src/shared/workflow/ticket-order.ts`, Lesen und Schreiben in `src/main/workflow/ticket-order.ts` über den Dienst `board` ([ADR 0074](https://github.com/Luis85/Minimap-Fork/blob/ticket/workflow-board-101/docs/adr/0074-folge-einzelner-tickets-als-eigene-datei.md)).
- Neu im Katalog: `board.ticket-order` („Sehen“) und `board.order-tickets` („Steuern“, wie die Rangfolge der Features); `AGENT_API_VERSION` 1.26.
- Gründe: `revision-changed`, `order-unreadable`, `write-failed`, dazu `outside-scope` vom Tor.
- Der Stand des Boards trägt die Folge (`ticketOrder`), nur aus dem Hauptordner; für ein einzelnes Feature fehlt sie, damit niemand einen Teil zurückschreibt.
- Der Autopilot bekommt sie aus diesem Stand: `autopilotQueue` und `rankQueue` ordnen danach, auch vor freigegebenen Pull Requests. Fastlane und Grenzen bleiben.
- `readIfThere` in `entries.ts` ist aus `readRepoConfig` herausgelöst, unverändert im Verhalten.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`: 82 rot, 81 davon ebenso auf dem Ausgangspunkt (root, altes Git), einer nur unter Last
- [ ] `node tests/e2e/run.mjs --affected`: 6 von 284 rot, dieselben auf dem Ausgangspunkt
- [x] `npm run quality:change`
- [x] `npm run check:push`
- [ ] `CI grün` auf dem letzten Commit: erst, wenn der Pull Request bereit ist
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z
<!-- minimap-pr: pr-ticket-workflow-board-101-3d011fc -->

---
_Generated by [Claude Code](https://claude.ai/code)_

## Kommentare
