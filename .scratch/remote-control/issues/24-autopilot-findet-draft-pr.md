# 24: Der Autopilot arbeitet übergebene Draft-PRs ab

**What to build:** Ein Autopilot auf einem anderen Rechner findet Pull Requests mit dem Label, beansprucht einen, holt den Branch in einen eigenen Worktree und arbeitet dessen Tickets ab.

**Type:** task

**Blocked by:** 23

**Status:** needs-info

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 1

**Anforderungen:** A3

## Abnahmekriterien

- [ ] Zwei Rechner beanspruchen denselben Pull Request gleichzeitig: Genau einer arbeitet.
  - Prüfung: critical · Test mit zwei Autopiloten gegen ein falsches GitHub · manual
- [ ] Ein Label von jemandem ohne Schreibrecht und ein Pull Request aus einem Fork werden nie gestartet.
  - Prüfung: critical · Unit-Test je Fall · manual
- [ ] Die Arbeit läuft in einem eigenen Worktree und landet als Commits im selben Pull Request.
  - Prüfung: critical · Test mit echtem Git-Repository · manual
- [ ] Der Stand wartet, arbeitet oder braucht dich ist auf GitHub lesbar und erscheint im Backlog des Handys.
  - Prüfung: standard · Unit-Test · studio
- [ ] Ohne eingeschalteten Autopiloten fragt der Rechner GitHub dafür nicht ab.
  - Prüfung: standard · Unit-Test · studio

## Comments

- Vor dem Bau klären: wie der Anspruch unteilbar wird (Plan, „Beim Bau zu klären“). Kein Start, bevor das beantwortet ist.
- Ändert Q88 in [Autopilot über Rechner hinweg](../../always-on-agents/specs/rechneruebergreifend.md); beim Bau dort nachziehen.
- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
