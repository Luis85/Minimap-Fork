# 97: Ein Workflow-Schritt wartet nicht ohne Ende auf eine Frage, die der Speicher vergaß

**What to build:** Kennt der Speicher der Fragen eine Entscheidung nicht mehr, auf die ein Workflow-Schritt wartet, und kann niemand sie mehr beantworten, gilt der Schritt als abgelehnt und nennt den Grund.

**Type:** bug

**Blocked by:** keine

**Status:** needs-triage

Eine erledigte Frage, also beantwortet, abgelehnt, abgelaufen oder geschlossen, fällt 30 Tage nach ihrer letzten Änderung aus dem Speicher (`settledLongAgo` und `RETENTION_MS` in `src/main/ports/interaction-store.ts`). Wartet dann noch ein Workflow-Schritt auf sie, etwa weil ein anderer Lauf die Antwort nutzte (E322) oder weil sie nie beantwortet wurde und die Umgebung so lange zu war, bleibt er für immer `waiting`: Das Urteil heißt `gone`, und `src/main/workflows/triggers/decision-wait.ts` tut damit nichts. Für Ticketläufe des Autopiloten ist das seit 96 gelöst; sie merken sich beim Anmelden Frist und Beginn.

Beim Workflow steht die Frage als streng gelesener Text im Laufjournal (`src/shared/workflows/decision-question.ts`). Ein neues Feld dort könnte eine ältere App nicht mehr lesen. Bis dahin hilft nur, den Lauf zu stoppen.

## Abnahmekriterien

- [ ] Kennt der lesbare Speicher die Frage nicht mehr, gleich ob sie beantwortet, abgelehnt, abgelaufen oder geschlossen war, und ist sie sicher nicht mehr zu beantworten (Frist um, oder der Schritt wartet länger als `RETENTION_MS`), endet der Schritt als abgelehnt, mit dem Grund im Journal und als Wort im Laufmonitor.
  - Prüfung: review · Test mit vergessener Frage je Ausgang, mit und ohne Frist, auch nach einem Neustart · manual
- [ ] Ist der Speicher nur nicht zu lesen, wartet der Schritt weiter.
  - Prüfung: standard · Test · manual
- [ ] Eine ältere App liest das Laufjournal weiter.
  - Prüfung: standard · Test mit dem bisherigen Schema · manual

## Comments

27.12.2026 · Angelegt aus der Nacharbeit zu 96, mit der Leitung abgestimmt. Ansatz: Den Beginn des Wartens nennt schon der Prüfpunkt `ask` (`asks` in `decision-wait.ts`); die Frist bräuchte eine eigene, optionale Angabe am Prüfpunkt, dessen Schema nicht streng ist.
