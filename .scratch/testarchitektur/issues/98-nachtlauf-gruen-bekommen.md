# 98: Nachtlauf grün bekommen

**What to build:** Jeder heute rote Fall des Nachtlaufs ist behoben, in Quarantäne mit Ticket oder als erledigt geschlossen; danach bedeutet Rot wieder etwas.

**Type:** task

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md)

**Anforderungen:** A9

Am 23.12.2026 sind 17 Issues mit dem Label `nachtlauf` offen: Rauchtest im Browser, E2E unter Windows, Probe „Entfernen“ für fünf Erweiterungen, „Plattform-Tests (windows)“ und Einzelfälle. macOS-Jobs brachen zuletzt nach 15 Minuten ab. `npm run nachtlauf:tickets` übernimmt die Issues als Tickets.

## Abnahmekriterien

- [ ] Zu jedem offenen Issue `nachtlauf` gibt es ein Ticket oder einen Grund zum Schließen
  - Prüfung: review · Liste unter Comments · manual
- [ ] Warum macOS-Jobs nach 15 Minuten abbrachen, steht im Ticket
  - Prüfung: standard · Lauf-ID und Ursache · manual
- [ ] Drei Nachtläufe hintereinander sind grün oder rot nur wegen Fällen in Quarantäne
  - Prüfung: standard · drei Lauf-IDs · manual

## Comments
