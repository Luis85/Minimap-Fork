---
schema_version: 3
id: "pr-ticket-workflow-board-103-8d310a9"
title: "Nach „Rückgängig“ nennt ein Ticket sofort die richtigen Sessions"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T13:01:32.503Z"
blocked_by: []
arbeitsstand: null
branch: "ticket/workflow-board-103"
base: "main"
worktree: null
created_at: "2027-01-02T13:01:32.503Z"
updated_at: "2027-01-02T13:01:32.503Z"
github: null
---

# Nach „Rückgängig“ nennt ein Ticket sofort die richtigen Sessions

`pr-ticket-workflow-board-103-8d310a9` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Nimmt man eine schnelle Abnahme mit „Rückgängig“ zurück, nennt die Antwort am Ticket dieselben Sessions wie danach das Board.

**Nutzen:** Eine Session, die nur mit dem Ticket verknüpft ist, gilt nicht mehr als eine, die daran arbeitet, und keine verknüpfte Session fehlt. Am Fenster war der Fehler auf dem heutigen Stand schon verdeckt, weil es das Ticket danach noch einmal liest. Behoben ist er jetzt an der Quelle, für jeden, der die Antwort selbst nutzt.

**Outcome:** Annahme: Niemand hält ein Ticket nach „Rückgängig“ für belegt, obwohl keine Session daran arbeitet. Erkennbar daran, dass dazu keine Meldung mehr kommt.

**Vorhaben:** Minimap rund machen

## Tickets

- `.scratch/workflow-board/issues/103-rueckgaengig-zeigt-eine-session-die-es-nicht-gibt.md` · Nachprüfen

## Von Hand prüfen

- Ein Ticket in der Prüfspalte von Hand mit einer Session verknüpfen, schnell abnehmen und gleich „Rückgängig“ wählen: Die Karte zeigt dieselbe Session wie vorher, als verknüpft und nicht als arbeitend.

## Offen

- Das Handy hat kein „Rückgängig“. Geprüft ist die Antwort an ein Gerät, keine Ansicht.
- Hat ein Ticket seit dem Verknüpfen eine neue Nummer, nennen die Antworten aller Schreiber seine Session nicht, das Board schon. Das war vorher so und steht als Befund im Ticket.
- Nur unter Linux geprüft, ohne E2E und ohne CI-Lauf.
- Noch niemand, der nicht gebaut hat, hat die Änderung gelesen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `src/main/workflow/quick-accept.ts`: `undo` legt `withTicketSessions` über das gelesene Ticket, wie `write-ticket.ts`. Kein Vertrag ändert sich.
- Alle anderen Antworten mit einem Ticket gehen durch `writeTicket` und waren richtig; die Liste steht im Ticket.
- `tests/fakes/agent-board.ts`: Das Board der Tests kennt jetzt die Verknüpfungen des Rechners, wie in der App.
- Neue Tests: am Dienst für Hauptordner und Worktree, im Vertrag je Aufrufer und am Fenster, jeweils gegen das Board danach.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Gelaufen auf 62cc88ea42; danach kamen nur Ticket und diese Akte dazu.

- [x] `npm run typecheck`
- [ ] `npm run check:fast`: 3938 bestanden, 7 rot; dieselben 7 sind auf diesem Rechner auch mit dem Code von `main` rot
- [x] `npx vitest run --project lint`: 1879 bestanden
- [x] `npm run quality:change` und `npm run quality:static`
- [x] `npm run check:push`
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen
- [ ] `CI grün` auf dem letzten Commit: steht aus
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z
<!-- minimap-pr: pr-ticket-workflow-board-103-8d310a9 -->

## Kommentare
