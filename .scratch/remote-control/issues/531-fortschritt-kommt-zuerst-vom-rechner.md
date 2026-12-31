# 531: Der Fortschritt eines Pull Requests kommt vom Rechner, GitHub ergänzt nur

**What to build:** Liegt der Branch auf dem Rechner, zählen die Tickets, wie sie dort gerade in den Dateien stehen, auch ohne Commit und ohne Push. Der Inhalt der Seite wartet nie auf GitHub.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: 373 (öffnet langsam), 469 (dieselbe Regel für alle Ansichten), 530, 532

## Befund

**Belegt** (`main` auf `c192afbe31`): Kennt Minimap einen Stand auf GitHub, nimmt es die Tickets von dort; die Dateien auf dem Rechner zählen nur ersatzweise (`ticketsOf`, `src/main/ipc/plugins/pull-requests/view.ts`). Der Fortschritt hinkt also hinterher, bis jemand pusht.

## Abnahmekriterien

- [ ] Reihenfolge für Titel, Beschreibung, Ticketliste und Stand der Tickets: Arbeitskopie des Branches, dann der örtliche Branch, dann der Stand auf GitHub. Liegt der Branch nicht auf dem Rechner, gilt wie bisher GitHub.
  - Prüfung: critical · Test je Fall mit echtem Git
- [ ] Ändert ein Agent ein Ticket in der Arbeitskopie, zeigen Liste und Seite den neuen Fortschritt ohne Commit, ohne Push und ohne Neuladen von Hand.
  - Prüfung: critical · Test · Nutzer
- [ ] Antwortet GitHub nie oder fällt es aus, stehen Details, Sessions, Fortschritt und Beschreibung trotzdem da. Prüfungen und Kommentare kommen nach und nennen ihr Alter.
  - Prüfung: critical · Test mit einem GitHub, das nie antwortet
- [ ] Kommt GitHub nach, springt nichts, und kein örtlicher Wert wird durch einen älteren ersetzt. Ist GitHub weiter als der Rechner, sagt die Seite das.
  - Prüfung: critical · Komponententest
- [ ] Zeile im Backlog und Seite nennen dieselbe Zahl.
  - Prüfung: standard · Unit-Test
- [ ] Die offene Seite lastet den Server nicht stärker aus als vor der Änderung (performance/18).
  - Prüfung: critical · Messung in eigener Instanz, vorher und nachher


## Comments

- 31.12.2026, Projektleitung: Angelegt auf Wunsch des Nutzers, ein eigener Pull Request gegen `main` zusammen mit 530 bis 532.
