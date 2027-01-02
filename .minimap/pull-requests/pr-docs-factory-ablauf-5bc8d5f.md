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
updated_at: "2027-01-02T11:30:00.000Z"
github: null
---

# Ablauf der Factories: Umsetzer nehmen immer das oberste Ticket

`pr-docs-factory-ablauf-5bc8d5f` · Fork #43 · Stufe: design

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

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

Neu angelegt, hier nicht gebaut:

- Baubar: testarchitektur/126 und 131, workflow-board/103 und 104
- In Triage: remote-control/560, 567 und 571, workflow-board/102, testarchitektur/128, 129 und 133, performance/19, agent-inbox/74, dateien/104
- Wartet auf eine Antwort: remote-control/569

Ergänzt: testarchitektur/115 (Beobachtung), testarchitektur/132 (Belege nach dem Merge).

Die Tickets workflow-board/101, testarchitektur/127, remote-control/568 und 570 kommen mit den Pull Requests, die sie bauen, damit niemand sie ein zweites Mal beginnt.

## Von Hand prüfen

- Passt der Ablauf in `docs/factory-ablauf.md` für Claude und Codex?
- Stimmt die Reihenfolge im Plan `.scratch/remote-control/specs/factory-am-handy.md`?

## Offen

- Zwei Entscheidungen des Nutzers, F1 und F2 im Plan. Für F3 und F4 gilt die Empfehlung, solange er nichts anderes sagt. Sie halten diesen Pull Request nicht auf.
- Gegengelesen von Produkt, Delivery Manager und Delivery System, Punkte eingearbeitet. Die Ablage der Folge ist mit dem Architekten geklärt. Der Entwurf von UX zu 560 und 314 steht aus.
- Der Ablauf soll später ins Delivery System übergehen.
- Was heute geht, ist im Code gelesen, nicht ausprobiert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur Doku, Plan und Tickets; kein Code.
- Der Befehl zum Nehmen eines Tickets ist in einem Wegwerf-Repository geprobt: Ein zweiter Push mit einem anderen Commit auf denselben Branch wird abgelehnt.
- `AGENTS.md` nennt den Ablauf mit einem Absatz für alle Factories verbindlich.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run check:push`
- [ ] Tests, die Doku, Tickets und Akten lesen (`scripts/quality/doku.mjs`): örtlich 2.949 grün, 5 rot, ohne Bezug zu dieser Änderung. Drei in `serve-core.checks.test.ts` sind auf diesem Rechner auch mit unverändertem `main` rot, zwei in `typecheck-vue.test.ts` rissen unter Last die Zeitgrenze. Maßgeblich ist die CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
