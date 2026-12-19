# 82: Unter Windows blockiert der Neustart mit MCP-Endpunkt jeden weiteren Start der E2E

**What to build:** Unter Windows endet die App in `eigenschaften/mcp-endpunkt-endet-mit-der-app.e2e.mjs` beim Neustart nicht; der nächste Start beendet sich sofort mit Code 0, und jeder spätere Fall desselben Workers scheitert mit `electron.launch: Process failed to launch!`.

**Type:** bug

**Status:** needs-triage

## Was passiert

Unter Windows endet die App in `eigenschaften/mcp-endpunkt-endet-mit-der-app.e2e.mjs` beim Neustart nicht; der nächste Start beendet sich sofort mit Code 0, und jeder spätere Fall desselben Workers scheitert mit `electron.launch: Process failed to launch!`.

Nachtlauf vom 2026-12-19 (GitHub-Issue [#128](https://github.com/MichaelKayos/Minimap/issues/128)):

- [Lauf 50454544829](https://github.com/MichaelKayos/Minimap/actions/runs/50454544829), „Windows / Electron (1/3)“: `✓ 1 erstes-fenster`, dann `✘ 2 mcp-endpunkt-endet-mit-der-app` mit „Worker teardown timeout of 45000ms exceeded“, danach 30 Fälle mit `Process failed to launch!`; der Teil wurde abgebrochen. Teil 2/3 und 3/3 (ohne diesen Fall) laufen bis auf testarchitektur/85 grün.
- [Flake-Lauf 50462009922](https://github.com/MichaelKayos/Minimap/actions/runs/50462009922), „Flakes (windows)“, Gruppe fake: 117 gescheitert, 1 grün, in jedem der fünf Durchgänge.
- Linux und macOS sind nicht betroffen. Die Änderung `e34479121` (Start zuletzt mit gefundenem claude) war in beiden Läufen schon enthalten.

Das Call-Log jedes gescheiterten Starts: Debugger verbunden, WebSocket getrennt, `process did exit: exitCode=0`. Genau so endet ein zweiter Start in `src/main/app/compose.ts` (`requestSingleInstance()` scheitert → `shell.exit(0)`).

Verdacht: Mit „Mit der App starten“ hält etwas (der MCP-Endpunkt, ein Helferprozess) den Hauptprozess unter Windows beim Beenden am Leben. Die alte Instanz behält die Sperre auf das Profil, und jeder neue Start gibt auf. Mehr als 110 Folge-Issues (#129–#157, #166–#250) sind als Duplikat von #128 geschlossen.

## Was passieren sollte

Mit eingeschaltetem Endpunkt endet die App unter Windows wie ohne ihn: der Prozess ist weg, der Port frei, und der nächste Start bekommt die Sperre. Scheitert ein Fall trotzdem, reißt er die übrigen Fälle des Workers nicht mit.

## Schritte zum Nachstellen

1. Unter Windows `npm run build:e2e`.
2. `node tests/e2e/run.mjs --files=eigenschaften/erstes-fenster,eigenschaften/mcp-endpunkt-endet-mit-der-app,eigenschaften/mcp-extensions-ueber-http`.
3. Der zweite Fall scheitert beim zweiten `restartApp()`, der dritte mit `Process failed to launch!`.

## Abnahmekriterien

- [ ] Ein Test zeigt unter Windows: Mit `mcpEndpointAutoStart: true` endet der Hauptprozess beim Beenden, und der nächste Start bekommt die Sperre auf das Profil; er scheitert vor der Änderung.
  - Prüfung: critical · E2E-Eigenschaft unter Windows · manual
- [ ] Die Schritte zum Nachstellen zeigen den Fehler nicht mehr; der Windows-Teil der Gruppe fake läuft im Flake-Lauf in allen Durchgängen ohne `Process failed to launch!`.
  - Prüfung: critical · Link auf den grünen Lauf unter `## Comments` · manual
- [ ] Keine neue Quarantäne, keine gelockerte Wartezeit.
  - Prüfung: standard · Diff von `tests/e2e` · manual

## Comments

- 2026-12-19: Teil 1, die Folgefehler: `shutdown()` in `tests/e2e/support/harness.mjs` beendete die App nach 15 s nur mit `process.kill()` und startete sofort neu. Jetzt beendet `killHard` unter Windows den ganzen Prozessbaum (`taskkill /T /F`) und wartet bis zu 10 s auf das Ende des Hauptprozesses, bevor neu gestartet wird. Noch offen ist die eigentliche Ursache: warum die App unter Windows mit eingeschaltetem Endpunkt nicht binnen 15 s endet. Lokal nicht nachgestellt; der Rechner hatte nur 1,4 GB frei, ein E2E-Lauf braucht etwa 4 GB. Nächster Schritt: Schritte zum Nachstellen unter Windows, mit Protokoll des Beendens (`quit-flow.ts`, `mcp-endpoint.stop`).
