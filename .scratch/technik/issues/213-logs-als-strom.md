---
stage: build
---
# 213: Logs als Strom: JSON-Zeilen auf stdout, Stufen, Kennung je Vorgang

**What to build:** Der Logger schreibt jede Zeile als JSON in die Datei und auf stdout, mit Stufen `error`, `warn`, `info`, `debug` (nur mit `MINIMAP_LOG_LEVEL=debug`) und einer Kennung je Vorgang, die der Router je Anfrage vergibt.

**Type:** task

**Blocked by:** 212

**Status:** ready-for-agent

Plan: [12-Factor](../specs/twelve-factor.md), [docs/twelve-factor.md](../../../docs/twelve-factor.md).

## Abnahmekriterien

- [ ] Port `Logger` um `warn` und `debug` ergänzt; Datei mit Rotation bleibt.
- [ ] `info`-Zeilen für Start, Beenden, Fenster auf und zu, Terminal-Start und -Ende, ohne Inhalte von Nutzern (Test gegen Inhalte aus Terminals und Transkripten).
- [ ] Kennung je Vorgang in jeder Zeile, die während einer Anfrage entsteht.
- [ ] Eine gepackte App unter Windows ohne Konsole läuft unverändert.

## Comments

2026-12-16: Gebaut in Welle 2, Prüfung am Ende (Commits 74cec28c0, 919037a93, 3c3aa3e1d). check:fast gegen origin/main: 12017 bestanden, 1 Fehler im unveränderten `EndedList.test.ts` (Reihenfolge über `Date.now()`, wackelte schon in Welle 2), in 13a2c952f mit fester Zeit behoben. Kriterium 4 (gepackte Windows-App ohne Konsole) von Hand: Start per Doppelklick, `main.log` mit JSON-Zeilen; `Minimap.exe | more` mit früh geschlossener Pipe stürzt nicht ab. Entscheidungen: `processLog` in `src/main/diagnostics/logger.ts` (compose an der Grenze); Kennung je Anfrage über `AsyncLocalStorage` in `request-context.ts`, Router mit optionalem `withRequest`; Fehlerzeilen als JSON auf stdout statt stderr, Stack auf der Konsole gekürzt; `env.invalid` bleibt `info`; mit `MINIMAP_LOG_LEVEL=warn` fällt auch `app.start` weg; `forwardLogs` im E2E-Harness liest `level` aus dem JSON. Offen: `src/main/page/publish.ts` und der Router schreiben Fehler von Nachrichten weiter direkt mit `console.error` (kein JSON, nicht in der Datei).
