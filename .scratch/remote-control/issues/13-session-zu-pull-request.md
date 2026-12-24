---
stage: build
---

# 13: Session zu einem Pull Request

**What to build:** Ein Pull Request zeigt auf dem Handy seine laufenden Sessions, und von dort beginnt eine neue in seinem Worktree.

**Type:** task

**Blocked by:** 10, 12

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 4, 5

**Anforderungen:** A2, A3

## Hinweise zum Bau

- Zugehörigkeit: ID in `pr.sessions` (auch `replaces`) oder Arbeitsordner im Worktree des Pull Requests.

## Abnahmekriterien

- [ ] Laufende Sessions des Pull Requests stehen dort und öffnen sich mit einem Tipp.
  - Prüfung: standard · Test mit verknüpfter Session und Session im Worktree · studio
- [ ] Eine neue Session startet im Worktree des Pull Requests und ist mit ihm verknüpft.
  - Prüfung: standard · Test · manual
- [ ] Gibt es keinen Worktree, steht das da; das Handy legt für einen fremden Branch keinen an.
  - Prüfung: standard · Test · manual

## Comments

- Gebaut in Welle 6 (869a312e0, 1db72822b, 9ae9af78c, 5b7e92d42, 55c60f3a0), Prüfung am Ende. Von Hand offen: ein Start im Worktree eines Pull Requests in der echten App.
