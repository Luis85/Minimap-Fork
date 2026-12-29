# 118: Öffnen eines Ordners meldet manchmal „delivery-waiting“ als Fehler

**What to build:** Eine kurze Sperre von Git beim Öffnen einer Umgebung steht nicht als Fehler im Protokoll und macht keinen App-Test rot. Eine Sperre, die bleibt, wird weiter gemeldet.

**Type:** bug

**Status:** needs-triage

## Befund

CI-Lauf 52516990989 im Fork, Commit `3ce98a1cb2`, „Windows / Electron (3/3)“: `jobs/12-nichts-verlieren/ungespeichertes-beim-schliessen.e2e.mjs:82`. Alle Schritte liefen durch; der Fall fiel am Protokoll, `agents.halted: delivery-waiting`. Einzeln wiederholt war er grün.

Die Meldung schreibt `src/main/agents/runtime.ts` (`createAgentRuntime`, `changed(locked)`), wenn beim Öffnen `.git/index.lock` liegt (AGENT-35). Minimap versucht es danach selbst wieder. Vermutlich hielt ein Git-Aufruf den Index kurz, auf dem langsamen Windows-Läufer länger als die Versuche; belegt ist das nicht.

## Abnahmekriterien

- [ ] Geklärt ist, welcher Aufruf die Sperre hielt und wie lange Minimap vor der Meldung wartet.
- [ ] Löst sich die Sperre kurz danach, bleibt das Protokoll ohne Fehler; bleibt sie, steht er einmal da.
- [ ] Kein App-Test erlaubt die Meldung pauschal.
