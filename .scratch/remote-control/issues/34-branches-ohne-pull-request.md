---
stage: build
---

# 34: Branches ohne Pull Request

**What to build:** Unter dem Backlog stehen eingeklappt die Branches, zu denen es keinen Pull Request gibt.

**Type:** task

**Blocked by:** 32

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 30

**Anforderungen:** A6

## Abnahmekriterien

- [ ] Die Gruppe nennt je Branch Namen, Alter des letzten Commits und Abstand zu main, die jüngsten zuerst, und beachtet die Projektauswahl.
  - Prüfung: standard · Komponententest · studio
- [ ] Branches mit Pull Request (Datensatz oder GitHub), gemergte und main selbst stehen dort nicht.
  - Prüfung: standard · Test mit echtem Git · studio
- [ ] Ohne solche Branches fehlt die Gruppe.
  - Prüfung: standard · Komponententest · studio

## Comments

- Wird in PR #372 gebaut.
