---
schema_version: 3
id: "pr-ticket-remote-control-568-62b94bd"
title: "Eine beschädigte Belegdatei hält Anhänge nicht mehr auf"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T12:14:50.520Z"
blocked_by: []
arbeitsstand: null
branch: "ticket/remote-control-568"
base: "main"
worktree: null
created_at: "2027-01-02T12:14:50.520Z"
updated_at: "2027-01-02T12:14:50.520Z"
github: null
---

# Eine beschädigte Belegdatei hält Anhänge nicht mehr auf

`pr-ticket-remote-control-568-62b94bd` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Nimmt die Datei Schaden, mit der sich Minimap die gesendeten Anhänge eines Chats merkt, hebt es sie unter anderem Namen auf und beginnt eine neue. Anhänge gehen danach wieder, und ein Hinweis sagt am Rechner und am Handy, was geschehen ist.

**Nutzen:** Bisher scheiterte in so einem Chat jede Nachricht mit Anhang, dauerhaft und ohne Erklärung. Jetzt geht es ohne Zutun weiter. Kommt eine ältere Nachricht noch einmal, schickt Minimap sie nicht von selbst ein zweites Mal ab, sondern nennt ihren Ausgang unklar.

**Outcome:** Annahme: Kein Chat bleibt mehr wegen einer beschädigten Merkdatei ohne Anhänge. Erkennbar daran, dass dazu keine Meldungen kommen.

```mermaid
flowchart LR
  D[Belegdatei] --> L{lesbar?}
  L -->|Inhalt beschädigt| A[unter anderem Namen aufheben, Hinweis]
  A --> N[neue Datei, Anhänge gehen wieder]
  A --> U[älterer Auftrag kommt noch einmal: unklar, kein neuer Start]
  L -->|gerade gesperrt| B[bleibt liegen]
  L -->|neuere Fassung| B
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/568-unlesbare-belegdatei-haelt-auftraege-auf.md` · Nachprüfen

## Von Hand prüfen

- Minimap beenden, im Ordner der Nutzerdaten unter `native-chats/` eine Datei `….receipts.json` mit `{` überschreiben, starten: Der Hinweis nennt den Chat, am Handy steht er unter „Einstellungen“, und eine Nachricht mit Anhang geht ab. Nach dem nächsten Start ist der Hinweis weg.

## Offen

- Ist die ältere gemeinsame Datei `native-command-receipts.json` beschädigt, scheitern Anhänge in Chats ohne eigene Belegdatei weiter. Ein bestehender Test hält das fest; Vorschlag: eigenes Ticket.
- Ist die Belegdatei beim Start nur gesperrt, gilt ein wiederholter älterer Auftrag wie bisher als anderer Auftrag, nicht als unklar.
- Der Hinweis gilt für den laufenden Start. Endet Minimap, bevor ihn jemand sieht, steht es nur noch im Ordner.
- Nur unter Linux geprüft; E2E lokal nicht gelaufen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `chat-command-receipts.ts` legt beim Laden und beim Sichern nur beschädigten Inhalt beiseite, als `<Chat>.receipts.<Prüfwert>.defekt` wie die übrigen Abschriften in `native-chats/`.
- Der Port `ChatFiles` bekommt `setAside`: ein Umbenennen in einem Zug, damit die Bytes erhalten bleiben. Abschreiben über Text verlöre ungültiges UTF-8.
- Die `.defekt`-Datei ist zugleich der Vermerk für spätere Starts. Es gibt kein neues Feld in den Formaten, ältere Fassungen lesen alles weiter.
- `matchCommand` (vorher `sameCommand`) kennt `unproven`; `checkCommand` antwortet dann `unclear` statt `wrong-request`. Das zählt am Handy: Eine wartende Nachricht galt mit `wrong-request` als abgelehnt und ging später unter neuer Kennung von selbst noch einmal los.
- Geht die Datei im laufenden Chat kaputt, schreibt Minimap die noch bekannten Belege neu; auch ältere Aufträge bleiben dann bestätigt.
- Neuer Hinweis `receipts-lost` auf dem vorhandenen Weg (`chatNoticeReasons`): im Fenster mit Name, am Handy nur als Zahl.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run typecheck`, `npm run quality:change`, `npm run quality:static`
- [x] Alle Regeltests: 1879 grün
- [x] Betroffene Unit-Tests: 40595 grün, 88 rot; die roten Dateien einzeln auf `main` mit denselben roten Fällen (Git und Rechte dieser Maschine)
- [ ] `npm run check:push`: alles grün bis auf oxlint über alle Dateien, das hier am Speicher abbricht; allein lief es vor dem letzten Merge von `main` grün, seitdem über die geänderten Dateien ohne Befund
- [ ] `node tests/e2e/run.mjs --affected`: nicht lokal, läuft in der CI
- [ ] `Entwurf grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z

<!-- minimap-pr: pr-ticket-remote-control-568-62b94bd -->
