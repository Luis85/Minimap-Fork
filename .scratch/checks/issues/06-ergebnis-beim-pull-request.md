---
stage: verify
---

# 06: Ergebnis und Pflicht beim Pull Request

**What to build:** Der Pull Request zeigt die lokalen Checks des Projekts neben denen der Plattform, und Pflicht-Checks sperren den Merge in Minimap.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 03, 04

**Status:** ready-for-agent

## Hinweise

- `src/main/pull-requests/checks.ts` kennt bisher nur Prüfungen aus Tickets. Ergebnis und Regel (`PrCheck`, `passed`) mitnutzen.
- Ergebnisse kommen über `checks.results`, nicht durch einen Griff ins Journal.

## Abnahmekriterien

- [x] Jeder Check steht mit Zustand, Dauer und geprüftem Commit beim Pull Request, auch am Handy. Ein Klick öffnet den Lauf mit Ausgabe.
  - Prüfung: standard · Komponententest · manual
  - Beleg: test · tests/unit/renderer/src/components/pull-requests/PrProjectChecks.test.ts, tests/unit/renderer/src/phone/Pulls.test.ts, tests/unit/main/ipc/plugins/checks/outcome.test.ts
- [x] Ein Ergebnis zu einem älteren Commit heißt „veraltet“ und erfüllt keine Pflicht.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/shared/checks/standing.test.ts, tests/unit/main/ipc/plugins/checks/standing.real-git.test.ts
- [x] Pflicht und Definition gelten aus dem Zielbranch. Ein Pull Request kann seine eigene Pflicht nicht abschalten.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/ipc/plugins/checks/standing.real-git.test.ts
- [x] Checks erscheinen auch bei Pull Requests ohne Ticket.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/pull-requests/actions.test.ts, tests/unit/main/app/serve-core.checks.test.ts

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Kern gebaut: Die Erweiterung `checks` liest Definition und Pflicht aus dem Ziel-Branch und nennt den Stand über die Fähigkeit `project-checks`; Freigabe und Merge in Minimap prüfen ihn, auch ohne Ticket. Ein Check, der im Pull Request selbst geändert ist, erfüllt die Pflicht nicht: Es gilt die Fassung des Ziel-Branches. Die Ansichten am Rechner und am Handy fehlen noch.
- 2026-12-29 · Anzeige gebaut, am Rechner und am Handy: Zustand, Commit, Dauer, aufgeklappt die Ausgabe jedes Skripts. Freigabe und Merge nennen, welche Pflicht-Checks fehlen. „Prüfen“ öffnet den Check bei den Workflows, wo man ihn freigibt und startet; die Änderungen seit der letzten Freigabe zeigt es noch nicht (11). Von Hand startet ein Check im offenen Ordner: Für einen Pull Request zählt das, wenn dort sein Branch ausgecheckt ist. Die Ausgabe eines Laufs aus einem anderen Ordner ist nur lesbar, solange der offen ist.
