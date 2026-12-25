---
stage: build
---

# 33: Abgleichen: erst Git, dann GitHub

**What to build:** „Abgleichen“ holt zuerst vom Git-Server und dann von GitHub, falls es erreichbar ist; dasselbe geschieht von selbst, solange das Backlog offen ist.

**Type:** task

**Blocked by:** 32

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 25, 28, 29

**Anforderungen:** A6

## Abnahmekriterien

- [ ] Nach „Abgleichen“ steht ein Pull Request, den ein anderer Rechner gepusht hat, im Backlog, auch ohne GitHub.
  - Prüfung: standard · Test mit echtem Git · studio
- [ ] Scheitert Git oder GitHub, steht der Grund da, und der Stand des anderen gilt.
  - Prüfung: standard · Unit- und Komponententest · studio
- [ ] Der Knopf steht auch in Projekten ohne GitHub.
  - Prüfung: standard · Komponententest · studio
- [ ] Das Holen ändert nur `refs/remotes/origin`, fragt nie nach Zugangsdaten und läuft höchstens alle 25 Sekunden, auf Knopfdruck sofort und nie zweimal zugleich.
  - Prüfung: critical · Unit-Test und Test mit echtem Git · studio

## Comments

- Wird in PR #372 gebaut.
