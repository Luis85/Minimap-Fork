---
stage: verify
---

# 531: Der Fortschritt eines Pull Requests kommt vom Rechner, GitHub ergänzt nur

**What to build:** Liegt der Branch auf dem Rechner, zählen die Tickets, wie sie dort gerade in den Dateien stehen, auch ohne Commit und ohne Push. Der Inhalt der Seite wartet nie auf GitHub.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: 373 (öffnet langsam), 469 (dieselbe Regel für alle Ansichten), 530, 532

## Befund

**Belegt** (`main` auf `c192afbe31`): Kennt Minimap einen Stand auf GitHub, nimmt es die Tickets von dort; die Dateien auf dem Rechner zählen nur ersatzweise (`ticketsOf`, `src/main/ipc/plugins/pull-requests/view.ts`). Der Fortschritt hinkt also hinterher, bis jemand pusht.

## Abnahmekriterien

- [x] Reihenfolge für Titel, Beschreibung, Ticketliste und Stand der Tickets: Arbeitskopie des Branches, dann der örtliche Branch, dann der Stand auf GitHub. Liegt der Branch nicht auf dem Rechner, gilt wie bisher GitHub.
  - Prüfung: critical · Test je Fall mit echtem Git
  - Beleg: `tests/unit/main/ipc/plugins/pull-requests/local-first.real-git.test.ts`
- [x] Ändert ein Agent ein Ticket in der Arbeitskopie, zeigen Liste und Seite den neuen Fortschritt ohne Commit, ohne Push und ohne Neuladen von Hand.
  - Prüfung: critical · Test · Nutzer
  - Beleg: ebenda, `tests/unit/renderer/src/phone/PullStages.test.ts`, E2E wie 530; die Probe des Nutzers steht aus
- [x] Antwortet GitHub nie oder fällt es aus, stehen Details, Sessions, Fortschritt und Beschreibung trotzdem da. Prüfungen und Kommentare kommen nach und nennen ihr Alter.
  - Prüfung: critical · Test mit einem GitHub, das nie antwortet
  - Beleg: ebenda, E2E mit 70 Tickets ohne GitHub
- [x] Kommt GitHub nach, springt nichts, und kein örtlicher Wert wird durch einen älteren ersetzt. Ist GitHub weiter als der Rechner, sagt die Seite das.
  - Prüfung: critical · Komponententest
  - Beleg: ebenda (langsames Git), `tests/unit/main/pull-requests/apart.real-git.test.ts`, `tests/unit/renderer/src/phone/PullStages.test.ts`
- [x] Zeile im Backlog und Seite nennen dieselbe Zahl.
  - Prüfung: standard · Unit-Test
  - Beleg: `tests/unit/main/ipc/plugins/pull-requests/local-first.real-git.test.ts` (`shown`)
- [ ] Die offene Seite lastet den Server nicht stärker aus als vor der Änderung (performance/18).
  - Prüfung: critical · Messung in eigener Instanz, vorher und nachher
  - Beleg: offen: gemessen nur im Prozess, nicht in eigener Instanz (siehe Kommentar)


## Comments

- 31.12.2026, Projektleitung: Angelegt auf Wunsch des Nutzers, ein eigener Pull Request gegen `main` zusammen mit 530 bis 532.
- 31.12.2026, Umsetzung: Gebaut in #456. Entscheidung: Eine offene Seite fragt alle 15 Sekunden still nach, was auf dem Rechner steht; die Plattform fragt sie dafür nicht. Antwortet Git nicht rechtzeitig, steht dort „Lädt …“, nie der ältere Stand von GitHub.
- 31.12.2026, Umsetzung, Messung: echtes Git, 40 Arbeitskopien mit je einem Pull Request, einer davon mit 70 Tickets, ohne Stand von GitHub, 20 Durchgänge im Prozess. Rechenzeit je Durchgang: Liste vorher 41,8 ms, nachher 40,4 ms; Seite beim Öffnen vorher 83,9 ms, nachher 98,4 ms; der neue stille Abruf der offenen Seite 26,2 ms, also rund 0,2 % eines Kerns. Nicht gemessen ist der Fall, in dem der Stand vorher aus dem Speicher von GitHub kam, und die ganze App: Neben dem laufenden Server gibt es keine Lastprobe.
- 31.12.2026, Umsetzung, bekannte Grenze: Liegt vom Branch nur der geholte Stand (`origin/…`) auf dem Rechner und scheitert das Holen, während GitHub antwortet, gilt der geholte Stand, ohne Hinweis.
