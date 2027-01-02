# 560: Tickets am Handy anlegen und bearbeiten

**What to build:** Am Handy legt der Nutzer im Backlog ein Ticket an, ändert Titel, Beschreibung, Kriterien und Blocker und schiebt es in eine andere Spalte.

**Type:** task

**Status:** needs-triage

Plan: [Factories in Remote Control](../specs/factory-am-handy.md) · Verwandt: 314 (Lieferstand), 325, [Backlog](../specs/backlog.md)

**Anforderungen:** A6

Wartet auf einen Entwurf von UX, am besten zusammen mit 314. Die Operationen gibt es schon (`board.create-ticket`, `board.move-ticket`, `board.add-criterion` und weitere unter `src/shared/agent-api/operations/`); am Handy fehlen Weg und Oberfläche.

## Abnahmekriterien

- [ ] Vor dem Bau probiert der Nutzer einen Clickdummy am iPhone.
  - Prüfung: critical · Clickdummy · Nutzer
- [ ] Ein am Handy angelegtes Ticket steht am Rechner im selben Feature, mit denselben Feldern wie ein dort angelegtes.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Bearbeiten ändert nur die geänderten Felder; alles andere in der Datei bleibt gleich.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Hat sich das Ticket inzwischen geändert, überschreibt das Handy nichts, sagt es und behält die Eingabe.
  - Prüfung: critical · Test am Hauptprozess und Komponententest
- [ ] Ohne das nötige Recht ist das Ticket nur zu lesen, und der Grund steht da.
  - Prüfung: critical · Test je Recht
- [ ] Bricht die Verbindung beim Speichern ab, entsteht beim erneuten Senden kein zweites Ticket.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Es geht in einem Ordner ohne Git-Repository.
  - Prüfung: standard · Test am Hauptprozess

## Comments
