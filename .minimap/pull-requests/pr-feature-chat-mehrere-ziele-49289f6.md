---
schema_version: 3
id: "pr-feature-chat-mehrere-ziele-49289f6"
title: "Ein Chat verknüpft sich mit vielen Tickets, Features, Epics und Pull Requests"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T19:50:22.356Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/chat-mehrere-ziele"
base: "main"
worktree: ".claude/worktrees/feature-chat-mehrere-ziele"
created_at: "2026-12-31T19:50:22.356Z"
updated_at: "2026-12-31T19:50:29.315Z"
github:
  number: 462
  url: "https://github.com/MichaelKayos/Minimap/pull/462"
  node_id: "PR_kwDOWAAyNc8AAAABb7Zqzw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "ac223db275a850e9a28a4357709ad77278e85688"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 2870
  deletions: 772
  changed_files: 120
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T19:50:26Z"
  updated_at: "2026-12-31T19:50:28Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T19:50:29.315Z"
---

# Ein Chat verknüpft sich mit vielen Tickets, Features, Epics und Pull Requests

`pr-feature-chat-mehrere-ziele-49289f6` · [#462](https://github.com/MichaelKayos/Minimap/pull/462) · Stufe: in-development

## Worum es geht

**Was:** Ein Agent verknüpft seinen Chat mit beliebig vielen Tickets, Features, Epics und Pull Requests, auch viele auf einmal, und löst sie wieder. Am Rechner und am Handy stehen alle Verknüpfungen, jede lässt sich einzeln lösen.

**Nutzen:** Wer einen Release oder ein Feature führt, hat selten nur ein Ticket. Bisher ersetzte jedes neue Ticket das vorige.

**Outcome:** Der Nutzer sieht an einer Stelle, woran ein Chat und ein Agent hängen, und der Autopilot bleibt nur bei Tickets weg, an denen wirklich gearbeitet wird.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/536-agent-verknuepft-sich-mit-mehreren-zielen.md` · Teil 1 von 2; die Art „Session“ folgt als eigener Pull Request

## Von Hand prüfen

- Am Rechner „Verknüpfung ändern“: ein zweites Ticket dazunehmen, eines einzeln lösen.
- Am Handy unter „Mehr zum Chat“ alle Verknüpfungen ansehen und eine lösen; auf der Seite des Agenten den Abschnitt „Verknüpft“ öffnen und zurück.
- Einen Agenten bitten, mehrere Verknüpfungen zu lösen, die der Nutzer gesetzt hat: eine Frage mit der ganzen Liste.

## Offen

- **Was den Autopiloten sperrt:** das Ticket, aus dem der Chat gestartet ist, eines, das der Agent als „arbeitet daran“ nennt, und alles, was vor dieser Fassung verknüpft war. Was der Nutzer selbst verknüpft, sperrt nicht. Verschweigt ein Agent, dass er an einem Ticket arbeitet, kann der Autopilot es nehmen.
- Ein anderer Rechner oder eine ältere Fassung liest nur die Ticketdatei und lässt das Ticket gesperrt.
- Wird ein nur verknüpfter Chat endgültig gelöscht, bleibt seine Kennung in der Ticketdatei und sperrt, bis jemand sie löst.
- Verknüpft ein Chat etwas, während die Seite des Agenten am Handy offen ist, erscheint es dort beim nächsten Öffnen.
- Die Messung mit 100 Verknüpfungen lief im Test (59 ms bei einer, 71 ms bei 100), noch nicht in einer eigenen Instanz.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- **`chat.links` (Agenten-API 1.25):** `link` und `unlink` nehmen ein Ziel oder eine Liste, die Antwort nennt je Ziel das Ergebnis. Neu ist `working` am Ticket. Höchstens 200 Ziele je Chat. Aufrufe mit einem Ziel und `replace` gehen weiter; `wouldChange` entfällt.
- **Zustimmung:** Was der Nutzer verknüpfte, löst oder ersetzt ein Agent erst nach einem Ja, mit einer Frage für alles.
- **Speicherort:** In `board-sessions.json` tragen bloße Verknüpfungen `linked: true`. Ohne das Feld gilt „arbeitet daran“, darum zählen bestehende Verknüpfungen wie bisher. Chat-Dateien ändern sich nicht.
- **Lösen** geht nach Kennung statt nach Titel; gleichnamige Tickets anderer Bereiche bleiben unberührt.
- **Kosten** bleiben: je Ticket voll mit „geteilt mit n Tickets“, Summen einmal.
- **Seite des Agenten:** ein Abruf zugleich, keiner bei bloßem Statuswechsel.
- In `src/main/app` ändern sich `autopilot-parts.ts` und `probe-chat.ts`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Betroffene Unit-Tests grün
- [x] `npm run quality:change`: kein neuer Befund
- [x] Unabhängig gegengelesen, Funde behoben
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-chat-mehrere-ziele-49289f6 -->

## Kommentare
