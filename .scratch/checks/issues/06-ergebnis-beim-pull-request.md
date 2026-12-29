# 06: Ergebnis und Pflicht beim Pull Request

**What to build:** Der Pull Request zeigt die lokalen Checks des Projekts neben denen der Plattform, und Pflicht-Checks sperren den Merge in Minimap.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 03, 04

**Status:** needs-triage

## Hinweise

- `src/main/pull-requests/checks.ts` kennt bisher nur Prüfungen aus Tickets. Ergebnis und Regel (`PrCheck`, `passed`) mitnutzen. Wartet auf V4.
- Ergebnisse kommen über `checks.results`, nicht durch einen Griff ins Journal.

## Abnahmekriterien

- [ ] Jeder Check steht mit Zustand, Dauer und geprüftem Commit beim Pull Request, auch am Handy. Ein Klick öffnet den Lauf mit Ausgabe.
  - Prüfung: standard · Komponententest · manual
- [ ] Ein Ergebnis zu einem älteren Commit heißt „veraltet“ und erfüllt keine Pflicht.
  - Prüfung: critical · Unit-Test · manual
- [ ] Pflicht und Definition gelten aus dem Zielbranch. Ein Pull Request kann seine eigene Pflicht nicht abschalten.
  - Prüfung: critical · Unit-Test · manual
- [ ] Checks erscheinen auch bei Pull Requests ohne Ticket.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
