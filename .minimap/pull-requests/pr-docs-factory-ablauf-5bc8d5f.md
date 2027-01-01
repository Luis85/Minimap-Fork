---
schema_version: 3
id: "pr-docs-factory-ablauf-5bc8d5f"
title: "Ablauf der Factories: Umsetzer nehmen immer das oberste Ticket"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T18:48:02.224Z"
blocked_by: []
arbeitsstand: null
branch: "docs/factory-ablauf"
base: "main"
worktree: ".claude/worktrees/docs-factory-ablauf"
created_at: "2027-01-01T18:48:02.224Z"
updated_at: "2027-01-01T18:48:02.224Z"
github: null
---

# Ablauf der Factories: Umsetzer nehmen immer das oberste Ticket

`pr-docs-factory-ablauf-5bc8d5f` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Beschreibt, wie alle Factories arbeiten: Jedes Anliegen wird ein priorisiertes, umsetzbares Ticket, und ein Umsetzer nimmt selbst immer das oberste. Dazu der Plan, diesen Ablauf in Remote Control bedienbar zu machen.

**Nutzen:** Niemand muss Arbeit einzeln zuteilen oder nach dem nächsten Auftrag fragen. Der Nutzer lenkt allein über die Reihenfolge.

**Outcome:** Ein Anliegen kommt ohne Rechner vom Handy bis zur Freigabe, einmal mit GitHub und einmal in einem Ordner ohne Git (Annahme, vom Nutzer zu bestätigen).

```mermaid
flowchart LR
  N[Nutzer] --> I[Inbox]
  I -->|umsetzbares Ticket| L[Auftragsliste]
  L -->|oberstes freies| U[Umsetzer]
  U --> P[Entwurf gegen main]
  P -->|geprüft und grün| M[Integration]
  M --> A[Abnahme]
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/560-tickets-am-handy-schreiben.md` · neu, in Triage
- `.scratch/workflow-board/issues/101-folge-einzelner-tickets.md` · neu, baubar
- `.scratch/workflow-board/issues/102-ticketfolge-auf-klick-teilen.md` · neu, in Triage

## Von Hand prüfen

- Passt der Ablauf in `docs/factory-ablauf.md` für Claude und Codex?
- Stimmt die Reihenfolge im Plan `factory-am-handy.md`?

## Offen

- Vier Entscheidungen des Nutzers, F1 bis F4 im Plan.
- Gegengelesen von Produkt, Delivery Manager und Delivery System, Punkte eingearbeitet. Die Ablage der Folge ist mit dem Architekten geklärt. Der Entwurf von UX zu 560 und 314 steht aus.
- Der Ablauf soll ins Delivery System übergehen, sobald dessen Version 1.4 in `main` ist.
- Was heute geht, ist im Code gelesen, nicht ausprobiert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur Doku, Plan und Tickets; kein Code.
- Der Befehl zum Nehmen eines Tickets ist in einem Wegwerf-Repository geprobt: Ein zweiter Push mit einem anderen Commit auf denselben Branch wird abgelehnt.
- `AGENTS.md` verweist mit einem Absatz auf den Ablauf.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
