---
stage: verify
---

# 65: Ein unbekanntes Flag der Antwort steht nicht am Lauf

**What to build:** Scheitert schon das Anhalten der Session am Aufruf, nennt der Lauf des Autopiloten den Grund neben „braucht dich“.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

`claude stop` läuft über denselben Aufrufweg wie das Fortsetzen (`claude.background-answer`). Ein unbekanntes Zusatzargument sperrt darum schon den Stopp. Der Grund ging verloren: Nach drei Versuchen stand der Lauf auf „braucht dich“, ohne „Flag unbekannt“ (gefunden in [64](64-echte-clis-und-macos-von-hand-pruefen.md)).

## Abnahmekriterien

- [x] Ein Grund des Startdiensts beim Anhalten steht am Lauf, bei Rückfragen und bei Entscheidungen, mit und ohne Terminal der App.
  - Beleg: test · autopilot-decisions.test.ts, autopilot-questions-lasting.test.ts · b5f421c41
- [x] Der beantwortete Lauf endet beim ersten solchen Grund statt nach drei Versuchen.
  - Beleg: test · dieselben Dateien · b5f421c41
- [x] Der Grund bleibt sichtbar, auch wenn Claude die Session als `blocked` listet.
  - Beleg: test · deciding.test.ts · b5f421c41
- [ ] Mit dem echten Claude nennt der Lauf „Flag unbekannt“.
  - Prüfung: standard · Lauf von Hand · manual

## Comments

- 2026-12-25 · Umgesetzt. `claude stop` bleibt auf `claude.background-answer`: Auf einem eigenen Weg ginge der Stopp durch, und Minimap hielte eine Session an, deren Antwort danach am Flag scheitert.
- 2026-12-25 · Folge davon: Ein Zusatzargument, das `claude --help` kennt, `claude stop` aber nicht, lässt den Stopp scheitern; dann steht nach drei Versuchen „braucht dich“ ohne Grund.
