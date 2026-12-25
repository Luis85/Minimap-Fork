---
stage: build
---

# 23: An den Autopiloten geben und zurücknehmen

**What to build:** „An Autopilot geben“ setzt das Label `autopilot` am Draft-PR; solange kein Rechner angefangen hat, nimmt „Zurücknehmen“ es wieder weg.

**Type:** task

**Blocked by:** 19, 22

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 1

**Anforderungen:** A3

## Abnahmekriterien

- [ ] Die Übergabe ist nur mit Tickets und ohne offene Frage möglich, im Gespräch und am Pull Request nach derselben Regel.
  - Prüfung: standard · Unit-Test der Regel · studio
- [ ] Danach steht der Pull Request im Backlog unter „Wartet auf Autopilot“ und die Idee nicht mehr unter „Im Gespräch“.
  - Prüfung: standard · Komponententest · studio
- [ ] „Zurücknehmen“ entfernt das Label; hat inzwischen ein Rechner angefangen, ändert es nichts und sagt das.
  - Prüfung: critical · Test am Hauptprozess · manual

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
- Gebaut. Die Regel steht einmal in `src/shared/pull-request-handover.ts`. Der Rechner prüft sie vor dem Setzen am frischen Stand auf GitHub; Pull Requests aus einem Fork gehen nie.
- Ob ein Rechner angefangen hat, sagt neben den Labels sein Anspruch `refs/minimap/claims/<Nummer>` (Ticket 24). „Zurücknehmen“ entfernt erst das Label und sieht dann nach dem Anspruch. Kam der gerade dazu, setzt es das Label wieder und sagt es.
- Übergeben steht die Idee bei den Sessions statt unter „Im Gespräch“.
