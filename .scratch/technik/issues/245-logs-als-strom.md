# 245: Logs als Strom: JSON-Zeilen auf stdout, Stufen, Kennung je Vorgang

**What to build:** Der Logger schreibt jede Zeile als JSON in die Datei und auf stdout, mit Stufen `error`, `warn`, `info`, `debug` (nur mit `MINIMAP_LOG_LEVEL=debug`) und einer Kennung je Vorgang, die der Router je Anfrage vergibt.

**Type:** task

**Blocked by:** 244

**Status:** ready-for-agent

Plan: [12-Factor](../specs/twelve-factor.md), [docs/twelve-factor.md](../../../docs/twelve-factor.md).

## Abnahmekriterien

- [ ] Port `Logger` um `warn` und `debug` ergänzt; Datei mit Rotation bleibt.
- [ ] `info`-Zeilen für Start, Beenden, Fenster auf und zu, Terminal-Start und -Ende, ohne Inhalte von Nutzern (Test gegen Inhalte aus Terminals und Transkripten).
- [ ] Kennung je Vorgang in jeder Zeile, die während einer Anfrage entsteht.
- [ ] Eine gepackte App unter Windows ohne Konsole läuft unverändert.

## Comments
