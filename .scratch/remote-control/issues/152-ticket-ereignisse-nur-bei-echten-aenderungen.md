# 152: Ereignisse zu Tickets nur bei echten Änderungen

**What to build:** `ticket.created` und `ticket.review-changed` entstehen nur, wenn ein Ticket wirklich neu ist oder sich seine Prüfung wirklich geändert hat.

**Type:** bug

**Status:** wontfix

Verwandt: 239 (Ereignisse der Verknüpfungen), 272 (Eventlog in der Inbox), FB-081

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Gezählt im Journal dieses Rechners am 27.12.2026, alle im Projekt Minimap, nur Namen, Zeiten und Kennungen gelesen:

- **`ticket.created`:** 12.270 Ereignisse für nur 1.083 verschiedene Tickets, im Mittel also elfmal je Ticket. Sie kommen in Schüben mit bis zu 762 in einer Minute, zum Beispiel am 26.12.2026 um 16:16, 17:58 und 18:17 Uhr.
- **`ticket.review-changed`:** 20.139 Ereignisse, verteilt auf 2.831 Minuten, also fast ununterbrochen, höchstens 19 je Minute.

## Was passieren sollte

Ein Ereignis steht für eine Änderung. Wer Ereignisse abonniert oder einen Autopiloten daran hängt, wird nicht durch Wiederholungen geweckt, und das Journal füllt sich nicht damit.

## Ursache

**Offen.** Zu prüfen, ohne Beleg: Werden Tickets nach einem Wechsel des Branches, nach `git fetch` oder beim Hinzukommen und Verschwinden von Worktrees als neu gemeldet? Wird bei `ticket.review-changed` der Stand mit dem vorigen verglichen, bevor gemeldet wird?

## Abnahmekriterien

- [ ] Die Ursache beider Mengen ist gefunden und steht in den Comments.
  - Prüfung: standard · Beleg mit Stelle im Code
- [ ] Ein Ticket, das es im Projekt schon gab, meldet kein `ticket.created`, auch nicht nach Wechsel des Branches, `git fetch`, neuem oder entferntem Worktree und Neustart der App.
  - Prüfung: critical · Test je Fall
- [ ] `ticket.review-changed` entsteht nur, wenn sich der gemeldete Stand gegenüber dem vorigen unterscheidet.
  - Prüfung: critical · Test mit wiederholtem Einlesen ohne Änderung
- [ ] Ein wirklich neues Ticket und eine wirklich geänderte Prüfung melden sich weiter, genau einmal.
  - Prüfung: critical · Test

## Comments

- 27.12.2026, Projektleitung: Angelegt nach dem Hinweis von Feedback zu 272. Vor 272 bauen. Liegt die Ursache in einem Teil, den #369 gerade umbaut, dort nichts doppelt lösen, sondern hier melden.
- 27.12.2026, Projektleitung: **Zurückgezogen, mein Fehler.** 130 hat beide Ursachen schon am 26.12.2026 behoben, meine Zahlen stammten fast ganz aus der Zeit davor. Seit 19 Uhr am 26.12. gab es höchstens 30-mal `ticket.created` je Stunde. `ticket.review-changed` kommt noch etwa einmal je Minute ohne Ticket; das fasst 272 zu einer Zeile zusammen.
