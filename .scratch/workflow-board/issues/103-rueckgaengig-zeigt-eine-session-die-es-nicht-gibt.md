---
stage: verify
---

# 103: Nach „Rückgängig“ sieht ein Ticket aus, als arbeite eine Session daran

**What to build:** Nach „Rückgängig“ an einem schnell abgenommenen Ticket zeigt die Karte sofort die richtigen Sessions.

**Type:** bug

**Status:** ready-for-agent

## Befund

`src/main/workflow/quick-accept.ts:83` liefert das Ticket ohne die Verknüpfungen dieses Rechners. Bis zur nächsten Meldung des Boards stimmt die Anzeige nicht. Gefunden von zwei Prüfern am Hauptprojekt #472, Schwere P3. Vorschlag: `withTicketSessions` wie in `write-ticket.ts`.

## Abnahmekriterien

- [x] Die Antwort auf „Rückgängig“ nennt dieselben Verknüpfungen wie danach das Board.
  - Prüfung: standard · Unit-Test, ohne die Änderung rot
  - Beleg: test · tests/unit/main/workflow/quick-acceptance.test.ts, „Abnahme und Rücknahme nennen auch, was nur dieser Rechner verknüpft hat“, im Hauptordner und im Worktree; ohne die Änderung beide rot, weil `s2` und `onlyLinked` fehlen · 62cc88ea42
- [x] Über Fenster und Handy gleich.
  - Prüfung: standard · Vertragstest je Aufrufer
  - Beleg: test · tests/unit/main/app/board-review-files-parity.test.ts, „… die Antwort nennt dieselben Sessions wie danach das Board“ für `owner`, `device`, `external` und `minimap-agent` am Dienst (ohne die Änderung alle vier rot) und „am Fenster stehen dieselben Sessions …“ (schon vorher grün, siehe Comments) · 62cc88ea42

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02, Umsetzung: Gebaut in 62cc88ea42. Die Rücknahme legt jetzt `withTicketSessions` über das gelesene Ticket, wie `write-ticket.ts`. Vorher fehlten Sessions, die nur dieser Rechner kennt, und eine bloß von Hand verknüpfte Session galt als eine, die arbeitet (`onlyLinked` fehlte).
- 2027-01-02, Befund am Fenster: Dort war der Fehler auf diesem Stand nicht zu sehen. `undoQuick` in `src/main/ipc/routes/review-writes.ts` liest das Ticket nach der Rücknahme noch einmal aus dem Board, statt die Antwort des Dienstes zu zeigen; der Test am Fenster ist ohne die Änderung grün und hält das jetzt fest. Falsch war die Antwort des Dienstes `quickAcceptance`, auf die sich bisher nur niemand für die Sessions verlässt.
- 2027-01-02, Befund am Handy: Es hat keinen Knopf „Rückgängig“, und das Tor gibt Geräten `board.undo-quick-acceptance` nicht. Geprüft ist darum die Antwort des Dienstes an einen Aufrufer der Art `device`, nicht eine Ansicht am Handy.
- 2027-01-02, andere Antworten geprüft: Abnehmen, schnell Abnehmen, Zurückgeben, Urteil übernehmen, Verschieben, Status, Kriterien, Verknüpfen und Lösen gehen alle durch `writeTicket` und nennen die Verknüpfungen schon richtig. Die Marken an mehreren Features antworten ohne Tickets. Auch `assignment.ts` und der Start des Autopiloten nutzen `withTicketSessions`.
- 2027-01-02, offener Befund, nicht behoben: `withTicketSessions` findet Verknüpfungen nur über Bereich und Nummer. Das Board (`withBoardSessions`) folgt nach einem Umzug auch dem Titel. Hat ein Ticket seit dem Verknüpfen eine neue Nummer, nennen die Antworten aller Schreiber, auch diese, seine Session nicht, das Board schon. Das beträfe `write-ticket.ts`, `assignment.ts` und den Autopiloten mit und braucht das ganze Board; Empfehlung: eigenes Ticket, P3. Am Fenster ist es nicht zu sehen, weil es aus dem Board liest.
- 2027-01-02, Prüfung auf 62cc88ea42 (Linux, lokal): `npm run typecheck` bestanden; `npx vitest run --project lint` 1879 Tests bestanden; `npm run quality:change` ohne neuen Befund; `npm run quality:static` und `npm run check:push` bestanden. `npm run check:fast -- origin/main`: 3938 Unit-Tests bestanden, 7 rot in `serve-core.checks.test.ts`, `crash.test.ts` und `package-sources.test.ts`; dieselben 7 sind auf diesem Rechner mit dem Code von `origin/main` (7e70571403) auch rot. Oxlint brach darin einmal aus Speichermangel ab (SIGKILL) und bestand in `check:push`.
- 2027-01-02, nicht geprüft: kein CI-Lauf, weil es noch keinen Pull Request gibt; die Kriterien sind auf ausdrücklichen Auftrag schon nach den lokalen Läufen abgehakt. Keine E2E, kein Blick in die laufende App, nichts unter macOS und Windows, keine Durchsicht durch jemanden, der nicht gebaut hat.
