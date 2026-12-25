---
stage: build
---

# 36: Vom Stand eines Pull Requests zur Arbeit daran

**What to build:** Die Übersicht eines Pull Requests zeigt zuerst, was zu tun ist, und führt von dort in die Arbeit.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 34

**Anforderungen:** A4

## Abnahmekriterien

- [ ] Reihenfolge der Übersicht: Frage, fehlgeschlagene Prüfungen, Sessions, Tickets mit Fortschritt, gekürzte Beschreibung, Details.
  - Prüfung: standard · Komponententest · studio
- [ ] Fehlgeschlagene Prüfungen stehen mit Namen in der Übersicht und unter „Prüfungen“ zuerst. Eine von dort begonnene Session hat einen Vorschlag für die Nachricht, der Geschriebenes nie ersetzt.
  - Prüfung: standard · Komponententest · studio
- [ ] Solange eine Session die Antwort auf eine Frage des Autopiloten umsetzt, fragt die Ansicht nicht noch einmal.
  - Prüfung: standard · Komponententest · studio
- [ ] Ein Antwortfeld steht nie ohne seine Frage da, weder am Pull Request noch am Entwurf einer Idee.
  - Prüfung: standard · Komponententest · studio

## Comments

- Gebaut in PR #372.
