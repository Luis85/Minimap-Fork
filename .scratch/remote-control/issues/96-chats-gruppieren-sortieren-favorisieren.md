---
stage: build
---

# 96: Chats gruppieren, sortieren und favorisieren

**What to build:** Über der Übersicht der Chats stehen Gruppierung, Sortierung und Projekt. Ein Stern an der Zeile macht das Gespräch zum Favoriten; Favoriten stehen oben.

**Type:** task

**Blocked by:** —

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 97, 98, 99


## Abnahmekriterien

- [ ] Gruppieren nach Status, Projekt, Pull Request oder gar nicht, sortieren nach letzter Aktivität oder Titel; die Wahl übersteht ein Neuladen.
  - Prüfung: standard · tests/unit/renderer/src/phone/ChatOverview.test.ts, sessions/session-groups.node.test.ts
- [ ] Ein Favorit steht mit seinem Gespräch nur oben und nennt dort seinen Status.
  - Prüfung: standard · tests/unit/renderer/src/phone/ChatOverview.test.ts
- [ ] Favoriten gelten auf jedem Gerät und überstehen einen Neustart der App.
  - Prüfung: standard · tests/unit/main/adapters/app-data/session-favorites.test.ts, tests/unit/main/remote-control/favorites.test.ts
- [ ] Ohne „Freigaben und Terminaleingaben erlauben“ nimmt der Rechner keinen Favoriten an, und der Stern fehlt.
  - Prüfung: critical · tests/unit/main/remote-control/favorites.test.ts, tests/unit/renderer/src/phone/ChatOverview.test.ts
- [ ] Bei 390 und 320 px ist nichts abgeschnitten, und jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite

## Comments
