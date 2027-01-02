# 103: Nach „Rückgängig“ sieht ein Ticket aus, als arbeite eine Session daran

**What to build:** Nach „Rückgängig“ an einem schnell abgenommenen Ticket zeigt die Karte sofort die richtigen Sessions.

**Type:** bug

**Status:** ready-for-agent

## Befund

`src/main/workflow/quick-accept.ts:83` liefert das Ticket ohne die Verknüpfungen dieses Rechners. Bis zur nächsten Meldung des Boards stimmt die Anzeige nicht. Gefunden von zwei Prüfern am Hauptprojekt #472, Schwere P3. Vorschlag: `withTicketSessions` wie in `write-ticket.ts`.

## Abnahmekriterien

- [ ] Die Antwort auf „Rückgängig“ nennt dieselben Verknüpfungen wie danach das Board.
  - Prüfung: standard · Unit-Test, ohne die Änderung rot
- [ ] Über Fenster und Handy gleich.
  - Prüfung: standard · Vertragstest je Aufrufer

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
