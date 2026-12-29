# 432: Eine Antwort lässt den Agenten weiterarbeiten, auch wenn er nicht mehr wartet

**What to build:** Beantwortet der Nutzer eine Interaktion, nachdem der Agent seinen Zug beendet hat, bekommt der Agent die Antwort und arbeitet weiter. Das gilt am Rechner und am Handy.

**Type:** bug

**Status:** ready-for-agent

Gehört zu 430, vor dem Merge von #372.

**Befund** (im Code gelesen): `session-delivery.ts` kann den Hinweis senden, bekommt beim Zusammenbau aber keine Erlaubnis (`deliveryGrant`). Die Erlaubnis gab der Nutzer am 29.12.2026.

## Abnahmekriterien

- [ ] Wartet der Agent nicht mehr, geht seine Session mit der Antwort weiter, ohne dass der Nutzer noch etwas tut.
  - Prüfung: critical · Test über alle Anbieter mit nativen Chats, E2E mit Fake-Agent
- [ ] Wartet er noch, kommt die Antwort genau einmal an. Es entsteht kein zweiter Lauf.
  - Prüfung: critical · Test mit beiden Reihenfolgen
- [ ] Arbeitet der Agent gerade an etwas anderem, reiht sich die Antwort ein wie eine Nachricht.
  - Prüfung: standard · Test
- [ ] Lässt sich die Session nicht fortsetzen, bleibt die Antwort gesichert, und der Nutzer sieht den Grund.
  - Prüfung: critical · Test
- [ ] Endet Minimap zwischen Sichern und Zustellen, geht die Antwort nach dem Start weder verloren noch doppelt hinaus.
  - Prüfung: critical · Test mit Neustart

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben. Zusätzlich: Eine Antwort startet nichts in einem gelöschten Chat und nichts in einem Projekt, das geschlossen ist; sie bleibt dann gesichert, mit Grund. Die weitergehende Session hat dieselben Rechte wie vorher, nie mehr. Das gehört in die Prüfung der Cloud.
