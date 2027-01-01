# 543: Der Autopilot beginnt ein Ticket nicht neu, solange ein Lauf dort auf eine Entscheidung wartet

**What to build:** Ein Ticket, dessen Lauf auf eine Entscheidung oder Antwort des Nutzers wartet, bleibt für jeden weiteren Start gesperrt, auch wenn die Session beendet ist und das Ticket in der Auslöserspalte steht.

**Type:** task

**Blocked by:** None - can start immediately

**Status:** ready-for-agent

Verwandt: 540 (Sperre am Handy), 536 (Verknüpfungen)

## Anlass

Fund der Umsetzung am 01.01.2027 beim Bau von 540.

**Nutzen:** An einem Ticket arbeiten nie zwei Läufe zugleich.

## Befund

**Am Code belegt** (`main`, `5f8ed821fb`), nicht nachgestellt:

- `ticketClaim` (`src/shared/workflow/ticket-claim.ts`) zählt eine beendete Session nicht als Halter.
- `ticketState` in `src/shared/autopilot/queue.ts` kennt die wartenden Sessions (`deciding`), nutzt sie aber nur für „hängengeblieben“. In der Auslöserspalte entscheidet `holdReason` ohne sie, das Ticket gilt als abholbar.
- `heldHere` in `src/main/autopilot/ticket-held.ts`, der Weg für andere Auslöser, fragt die wartenden Entscheidungen gar nicht ab.

**Vermutet:** So beginnt ein zweiter Lauf, bevor der erste nach der Antwort weitergeht. Ob eine spätere Prüfung das noch verhindert, ist offen. Ähnlich offen: ein beendeter Chat mit laufendem Abo.

## Abnahmekriterien

- [x] Der Fall ist mit einem Test nachgestellt: beendete Session, offene Entscheidung, Ticket in der Auslöserspalte, für den Autopiloten und für den Workflow-Auslöser. Das Ergebnis steht im Ticket, auch wenn er sich nicht bestätigt.
  - Prüfung: critical · Test am Hauptprozess bis zum Start
  - Beleg: `tests/unit/main/autopilot/second-run-while-deciding.test.ts`, **bestätigt auf beiden Wegen**, Ergebnis unter Comments
- [ ] Bestätigt er sich, hält die offene Entscheidung oder Rückfrage das Ticket auf beiden Wegen nach einer gemeinsamen Regel; ist sie erledigt, ist das Ticket wieder frei.
  - Prüfung: critical · derselbe Test, vorher rot
- [x] Für den beendeten Chat mit laufendem Abo ist belegt, ob derselbe Fehler besteht.
  - Prüfung: critical · Test oder Codebeleg im Ticket
  - Beleg: `tests/unit/main/remote-control/wakes-hold-no-ticket.test.ts`, **derselbe Fehler**

## Comments

- 01.01.2027, Projektleitung: Angelegt. Erst das erste und dritte Kriterium; die Behebung beginnt nach dem Ja des Nutzers.
- 01.01.2027, Umsetzung: Nachgestellt auf `main` (`5f8ed821fb`), ohne etwas zu beheben. Die Tests sind darum rot und nicht gepusht.
  - **Autopilot, bestätigt:** Session beendet, Entscheidung offen, Ticket wieder in der Auslöserspalte. Der Wächter ruft den Start ein zweites Mal auf, und auch die letzte Prüfung unmittelbar davor (`eligible`) erlaubt ihn. Der erste Lauf steht dabei weiter als „wartet auf Entscheidung“ da. Nachgestellt bis zum Aufruf des Starts, nicht bis zu einer echten zweiten Session.
  - **Andere Auslöser, bestätigt:** `ticketHeld` antwortet `free`.
  - **Beendeter Chat mit Weckzeit, bestätigt:** `ticketClaim` zählt ihn nicht als Halter, und zur Uhrzeit beginnt er von selbst wieder. Für Abos und Wiedervorlagen nicht eigens nachgestellt; **vermutet** gleich, weil sie denselben Weg nehmen.
  - **Wie es dazu kommt:** Das Ticket verlässt beim Start die Auslöserspalte. Den Autopiloten trifft es also nur, wenn es danach zurückkommt, etwa von Hand oder durch einen Agenten. Andere Auslöser fragen `ticketHeld` unabhängig davon.
- 01.01.2027, Projektleitung: Der Nutzer hat zugestimmt: Bestätigt sich der Fall, wird er vor 0.1.0 behoben.
