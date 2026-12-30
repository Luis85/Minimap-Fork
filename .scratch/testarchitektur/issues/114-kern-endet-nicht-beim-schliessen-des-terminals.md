# 114: E2E „Schließt das Terminal bei offenem Fenster“ wackelt unter Windows

**What to build:** Geklärt ist, warum der gestartete Prozess unter Windows manchmal nicht innerhalb von 30 Sekunden endet, wenn sein Terminal schließt; der Fall ist danach verlässlich.

**Type:** bug

**Status:** needs-triage

## Befund

CI-Lauf 52312176986 im Fork, Commit `b74d841333`, „Windows / Electron (1/3)“: `eigenschaften/kern-ohne-fenster.e2e.mjs:422`, „Schließt das Terminal bei offenem Fenster, läuft der Kern weiter und endet mit dem Fenster“. Nach `terminal.close()` liefert `terminal.exitCode` 30 Sekunden lang nichts. Einzeln wiederholt war der Fall grün, ebenso im selben Zeitraum in Lauf 52312073470 (Commit `628e1aad0b`, enthält denselben Kern).

Ursache offen. Es kann an der Last auf dem Runner liegen oder daran, dass unter Windows ein Prozess nach dem Schließen des Terminals übrig bleibt.

## Abnahmekriterien

- [ ] Die Ursache ist nachgestellt oder aus dem Trace eines roten Laufs belegt.
- [ ] Bleibt ein Prozess übrig, wird das in der App behoben.
- [ ] Liegt es am Test, wartet er auf einen beobachtbaren Zustand; die Frist wird nicht verlängert.

## Comments

2026-12-29: Zum zweiten Mal rot, gleiche Stelle: Lauf 52633098176 im Fork, Commit `e4fecf1c9a`, „Windows / Electron (1/3)“. `terminal.exitCode` blieb nach `terminal.close()` 30 Sekunden leer; einzeln mit Trace wiederholt grün (6,7 s). Die Ursache ist weiter offen.

Verdacht nach dem Lesen von `node-pty` 1.x (`windowsTerminal.js`, `windowsPtyAgent.js`), nicht nachgestellt: Nach `kill()` hängt die Meldung `exit` unter Windows am Schließen der Leitung und nicht am Prozess. Der Test fragt jetzt nach dem Prozess der CLI selbst; die Frist bleibt 30 Sekunden. Bleibt er wieder rot, lief der Prozess wirklich weiter, und der Fehler liegt in der App.

2026-12-30: Mit der Frage nach dem Prozess ist der Fall im vollen Lauf 52659135036 im Fork grün (Commit `5a7ae6fe82`, alle drei Windows-Teile). Ein grüner Lauf beweist die Ursache noch nicht; das Ticket bleibt offen, bis weitere Läufe folgen.
