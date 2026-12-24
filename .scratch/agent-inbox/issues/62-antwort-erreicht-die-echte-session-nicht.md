---
stage: verify
---

# 62: Eine beantwortete Frage des Autopiloten erreicht die echte Session nicht

**What to build:** Der Koordinator erkennt am echten Claude, dass ein Zug mit einer Frage endete und dass ein Stopp gewirkt hat. Dann hält er die Session an und setzt sie mit der Antwort fort.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Gefunden mit Claude Code 2.1.355 ([13](13-orchestrator-fragen.md)):

1. Endet ein Zug mit einer Frage, listet Claude die Session oft als `idle` mit `blocked`. Minimap hielt das für Arbeit und wartete ohne Ende.
2. Eine fertige Session (`done`) bleibt nach `claude stop` bei `done`. Minimap verlangte `stopped` und bestätigte den Stopp nie.

Die Ersatz-CLI der Tests meldete immer `stopped`.

## Abnahmekriterien

- [x] Eine Session mit `idle` und `blocked` wird nach 5 Sekunden angehalten und mit der Antwort fortgesetzt; eine mit `waiting` oder `busy` nie.
  - Beleg: test · autopilot-attached.test.ts, listed-activity.test.ts · b5f421c41
- [x] Als gestoppt gilt `stopped`, und `done` nur ohne `pid` und `status`, in der Liste und im Datensatz des Jobs.
  - Beleg: test · autopilot-attached.test.ts, background-turns.platform.test.ts · b5f421c41
- [x] Beide Ersatz-CLIs halten so an wie das echte Claude, und die Tests des Koordinators laufen über beide Formen.
  - Beleg: test · stopped-shapes.platform.test.ts, autopilot-attached.test.ts · b5f421c41
- [x] Der Dialog des Autopiloten zeigt bei einer solchen Session weiter „wartet auf Entscheidung“.
  - Beleg: test · deciding.test.ts · b5f421c41
- [ ] Ein Lauf mit dem echten Claude setzt die Session mit der Antwort fort, je einmal nach `blocked` und nach `done`.
  - Prüfung: standard · Lauf von Hand · manual

## Comments

- 2026-12-25 · Umgesetzt. Alte Fassung: 11 der neuen und angepassten Tests rot.
- 2026-12-25 · Offen: Eine Session mit `blocked` ohne `pid` und `status` (der Prozess ist weg) hält Minimap nicht an, denn die Liste sagt nicht, ob sie auf eine Antwort oder eine Erlaubnis wartete. Eine beantwortete Rückfrage endet dann nach etwa einer Minute mit „braucht dich“ statt still zu warten. Ein Lauf mit Entscheidungsseite wartet weiter.
- 2026-12-25 · `src/main/sandbox/workers.ts` zählt `done` ohne Prozess weiter als belegt: Vor dem Löschen einer Sandbox ist das die vorsichtige Seite.
