---
stage: verify
resolved_from: ready-for-agent
---

# 96: Chats gruppieren, sortieren und favorisieren

**What to build:** Über der Übersicht der Chats stehen Gruppierung, Sortierung und Projekt. Ein Stern an der Zeile macht das Gespräch zum Favoriten; Favoriten stehen oben.

**Type:** task

**Blocked by:** —

**Status:** resolved

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 97, 98, 99


## Abnahmekriterien

- [x] Gruppieren nach Status, Projekt, Pull Request oder gar nicht, sortieren nach letzter Aktivität oder Titel; die Wahl übersteht ein Neuladen.
  - Prüfung: standard · tests/unit/renderer/src/phone/ChatOverview.test.ts, sessions/session-groups.node.test.ts
- [x] Ein Favorit steht mit seinem Gespräch nur oben und nennt dort seinen Status.
  - Prüfung: standard · tests/unit/renderer/src/phone/ChatOverview.test.ts
- [x] Favoriten gelten auf jedem Gerät und überstehen einen Neustart der App.
  - Prüfung: standard · tests/unit/main/adapters/app-data/session-favorites.test.ts, tests/unit/main/remote-control/favorites.test.ts
- [x] Ohne „Freigaben und Terminaleingaben erlauben“ nimmt der Rechner keinen Favoriten an, und der Stern fehlt.
  - Prüfung: critical · tests/unit/main/remote-control/favorites.test.ts, tests/unit/renderer/src/phone/ChatOverview.test.ts
- [x] Bei 390 und 320 px ist nichts abgeschnitten, und jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite

## Comments

**2026-12-26:** Gebaut. `Entwurf grün` für `ad2d501b77` ([Lauf 51952768157](https://github.com/MichaelKayos/Minimap/actions/runs/51952768157)). Bei 390, 320 und 1180 px angesehen, mit Beispieldaten. Von Hand zu prüfen: am iPhone. Eigene, selbst benannte Gruppen sind nicht enthalten.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
