# 11: Einrichtung in `.gemini/settings.json`

**What to build:** Die Einrichtung aus 08 auch für Gemini CLI: eigene Einträge `minimap-extensions` und `minimap-inbox` unter `mcpServers` in `.gemini/settings.json` mit `httpUrl` und `headers`, nach Diff und Bestätigung, mit denselben drei Zuständen.

**Type:** task

**Blocked by:** 08

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q11, Q13, Q17. [ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Abnahmekriterien

- [ ] Der Eintrag nutzt `url` mit `"type": "http"` (Streamable HTTP) und `headers` mit `Authorization: Bearer …` und `X-Minimap-Folder`, über Variablen mit Vorgabe für den Port (Triage unter `## Comments`). Kein Token, kein Pfad.
  - Prüfung: critical · Unit-Test des erzeugten Eintrags; Review gegen die Doku von Gemini CLI · manual
- [ ] Zustände *nicht eingerichtet*, *eingerichtet*, *abweichend*; Diff vor dem Schreiben; nie still überschreiben (`entry-modified`); geänderte Datei nach dem Diff (`file-changed`); ungültiges JSON (`file-invalid`).
  - Prüfung: critical · Unit-Tests wie in 08 · manual
- [ ] Der Rest der Datei bleibt Byte für Byte, auch andere Einstellungen von Gemini CLI.
  - Prüfung: critical · Unit-Test mit fremden Schlüsseln und Servern · manual

## Comments

- 2026-12-18, Grilling: Welche Schreibweise von Variablen Gemini CLI in `httpUrl` und `headers` erweitert und ob eine Vorgabe (`:-47615`) geht, ist nicht belegt. Vor dem Bau klären; deshalb `needs-triage`.
- 2026-12-18, Triage (Belege aus google-gemini/gemini-cli @d2cc59adf): Workspace-Einstellungen gelten nur in vertrauten Ordnern (`packages/cli/src/config/settings.ts:286-288`). Beim Laden erweitert Gemini CLI jeden Text mit `$VAR`, `${VAR}` und `${VAR:-default}` (`packages/cli/src/utils/envVarResolver.ts:29`, Aufruf `settings.ts:1042`), also auch `url` und `headers`. `httpUrl` ist veraltet; `url` mit `"type": "http"` ist Streamable HTTP (`packages/core/src/tools/mcp-client.ts:2597-2635`). Entschieden: Eintrag je Server `{"type":"http","url":"http://127.0.0.1:${MINIMAP_MCP_PORT:-47615}/mcp/<server>","headers":{"Authorization":"Bearer ${MINIMAP_MCP_TOKEN}","X-Minimap-Folder":"${PWD}"}}`, gleich wie in `.mcp.json` (08). Der Abschnitt *Im Projekt* nennt, dass Gemini CLI die Datei nur in vertrauten Ordnern liest.
