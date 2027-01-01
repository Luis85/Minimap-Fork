---
schema_version: 3
id: "pr-ticket-workflow-board-101-3d011fc"
title: "Einzelne Tickets haben eine feste Folge"
stage: "in-development"
assignees:
  - "luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T23:26:30.214Z"
blocked_by: []
arbeitsstand: null
branch: "ticket/workflow-board-101"
base: "main"
worktree: ".claude/worktrees/ticket-workflow-board-101"
created_at: "2027-01-01T23:26:30.214Z"
updated_at: "2027-01-01T23:26:30.214Z"
github: null
---

# Einzelne Tickets haben eine feste Folge

`pr-ticket-workflow-board-101-3d011fc` · noch nicht auf GitHub · Stufe: in-development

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

- `.scratch/workflow-board/issues/101-folge-einzelner-tickets.md` · gebaut, Nachprüfen

## Von Hand prüfen

- In einem Testprojekt `.minimap/ticket-order.json` mit zwei Tickets anlegen, den Autopiloten mit einem Platz einschalten: Er startet das erste der Datei.
- Die Datei kaputt speichern und das Feature Backlog öffnen: Ein Hinweis nennt Datei und Grund, die Datei bleibt, wie sie ist.

## Offen

- Noch ohne Bedienung in der App: Ansicht und Ziehen am Handy baut remote-control/314, das Teilen auf Klick workflow-board/102. Bis dahin geht Ordnen über die CLI oder die Datei.
- Die neue Datei bleibt uncommittet. Ein anderer Rechner sieht die Folge erst nach Commit und Push.
- Der Solution Architekt liest ADR 0074 noch gegen.
- Nur unter Linux geprüft; macOS und Windows laufen nachts.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Format und Regeln rein in `src/shared/workflow/ticket-order.ts`, Lesen und Schreiben in `src/main/workflow/ticket-order.ts` über den Dienst `board` ([ADR 0074](docs/adr/0074-folge-einzelner-tickets-als-eigene-datei.md)).
- Neu im Katalog: `board.ticket-order` („Sehen“) und `board.order-tickets` („Steuern“, wie die Rangfolge der Features); `AGENT_API_VERSION` 1.26.
- Gründe: `revision-changed`, `order-unreadable`, `write-failed`, dazu `outside-scope` vom Tor.
- Der Stand des Boards trägt die Folge (`ticketOrder`), nur aus dem Hauptordner; für ein einzelnes Feature fehlt sie, damit niemand einen Teil zurückschreibt.
- Der Autopilot bekommt sie aus diesem Stand: `autopilotQueue` und `rankQueue` ordnen danach, auch vor freigegebenen Pull Requests. Fastlane und Grenzen bleiben.
- `readIfThere` in `entries.ts` ist aus `readRepoConfig` herausgelöst, unverändert im Verhalten.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit: erst, wenn der Pull Request bereit ist
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>
