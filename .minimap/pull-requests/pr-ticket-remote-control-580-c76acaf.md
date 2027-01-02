---
schema_version: 3
id: "pr-ticket-remote-control-580-c76acaf"
title: "Eine wartende Handy-Nachricht startet nach einer Titeländerung nicht doppelt"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T15:15:21.783Z"
blocked_by: []
arbeitsstand: null
branch: "ticket/remote-control-580"
base: "main"
worktree: null
created_at: "2027-01-02T15:15:21.783Z"
updated_at: "2027-01-02T15:15:21.783Z"
github: null
---

# Eine wartende Handy-Nachricht startet nach einer Titeländerung nicht doppelt

`pr-ticket-remote-control-580-c76acaf` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ist offen, ob eine Nachricht vom Handy schon beim Agenten ankam, schickt Minimap sie nicht mehr von selbst ein zweites Mal ab, auch wenn das genannte Ticket inzwischen anders heißt.

**Nutzen:** Bisher genügte ein neuer Titel, damit derselbe Auftrag nach einem Neustart doppelt begann. Jetzt fragt das Handy nach, und der Nutzer entscheidet.

**Outcome:** Annahme: Kein Auftrag aus der Warteschlange beginnt doppelt. Erkennbar daran, dass dazu keine Meldungen kommen.

```mermaid
flowchart LR
  N[Nachricht kommt noch einmal] --> V{steht ihr Auftrag im Verlauf?}
  V -->|ja, und er begann| A[gilt als angekommen]
  V -->|ja, ohne Beginn| U[Handy fragt nach]
  V -->|nein| S[geht hinaus, nach einer Absage wie bisher später noch einmal]
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/580-wartende-nachricht-startet-nach-titelaenderung-doppelt.md` · Nachprüfen

## Von Hand prüfen

nichts

## Offen

- Baut auf dem Pull Request zu remote-control/568 auf und geht erst nach ihm nach `main`. Bis dahin steht dessen Inhalt mit im Vergleich.
- Ein zweiter Weg bleibt: Riss die Verbindung ab und startete der Rechner neu, schickt das Handy dieselbe Nachricht von selbst noch einmal. Steht sie am Rechner als nicht zugestellt, hält er das für „Erneut senden“ und beginnt einen neuen Auftrag. Beides sieht für ihn gleich aus; Vorschlag: eigenes Ticket.
- Beim direkten Senden ohne Warteschlange heißt ein geänderter Titel weiter „Stand geändert“. Von selbst beginnt dort nichts neu.
- Nur unter Linux geprüft; E2E lokal nicht gelaufen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `waiting-start.ts`: `knownOutcome` sieht vor jedem Versuch im Verlauf nach. Steht die Kennung dort, gilt `sent` nach einem belegten Beginn, sonst `unclear`.
- Das gilt vor allen anderen Absagen, nicht nur bei `wrong-request`: Auch wenn der Autopilot den Chat hält, ein Eintrag fehlt oder dem Gerät das Recht fehlt, bekäme der Auftrag sonst eine neue Kennung. Nur ein entzogener Zugang geht vor.
- Nach einem eigenen Versuch zählt es ebenso: Bleibt der Auftrag ohne Beginn im Verlauf stehen, ist er unklar.
- Außerhalb der Warteschlange ändert sich nichts.
- Ein Test aus 568 in `waiting-start.test.ts` unterscheidet jetzt begonnen (`sent`) und offen (`unclear`). Die Hilfen des Ablauftests stehen in `waiting-restart.testutil.ts`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run typecheck`, `npm run quality:change`, `npm run quality:static`
- [x] Alle Regeltests: 1879 grün
- [x] Unit-Tests der berührten Ordner und ihrer Aufrufer (Chats, Handy, Agenten, Fenster-Routen): 7976 grün, 11 rot, alle 11 in Dateien, die auch auf `main` rot sind (Git dieser Maschine)
- [x] `npm run check:push`
- [ ] `node tests/e2e/run.mjs --affected`: nicht lokal, läuft in der CI
- [ ] `Entwurf grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z

<!-- minimap-pr: pr-ticket-remote-control-580-c76acaf -->
