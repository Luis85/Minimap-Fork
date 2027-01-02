# 574: Die Zahl zweiter Entwürfe zählt nur Projekte, die das Gerät sehen darf

**What to build:** Ein Gerät erfährt auch über eine Zahl nichts aus Projekten, die ihm nicht freigegeben sind.

**Type:** bug

**Status:** ready-for-agent

## Befund

`src/main/device-sessions/directory.ts`, `update`: `chats` kommt aus `sessions.notices.count()` und zählt über alle Projekte. Es kommen keine Namen und keine Texte mit.

## Abnahmekriterien

- [ ] Die Zahl am Gerät enthält nur Hinweise aus Projekten, die dieses Gerät sehen darf.
  - Prüfung: critical · Unit-Test mit einem freigegebenen und einem anderen Projekt
- [ ] Am Rechner bleibt die Zahl, wie sie ist.
  - Prüfung: standard · vorhandene Tests

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus der Prüfung von Fork #30 auf 254c70ce22, Schwere P3. Stellen gelesen, den Ablauf nicht selbst nachgestellt. Bau erst nach dem Merge von Fork #30.
