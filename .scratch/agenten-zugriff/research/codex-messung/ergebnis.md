# Messung Codex 0.175.0 mit dem Server `minimap` (2026-12-20, Windows 11)

Aufbau: `codex app-server --listen stdio://`, angesteuert wie in `src/main/adapters/codex/process.ts`. Gesetzt sind `-c mcp_servers.minimap.command|args|env_vars` (env_vars = `MINIMAP_AGENT_TOKEN`, `MINIMAP_AGENT_DOOR`), `thread/start` und `turn/start` mit `approvalPolicy`, sandbox read-only. An Stelle von `minimap` antwortet ein Probe-Server über stdio. Er hat zwei Werkzeuge:
- `probe_read`: `readOnlyHint: true`, gibt Text und PNG zurück;
- `probe_write`: `readOnlyHint: false`, `destructiveHint: true`.

Die Skripte `server.mjs` und `drive.mjs` liegen neben dieser Datei (`CODEX_JS` nennt `codex.js` des Pakets `@openai/codex`). Gemessen wurde mit dem eigenen Codex-Login (eigene `CODEX_HOME` wie in Minimap nicht nachgestellt).

| Frage | Ergebnis |
| --- | --- |
| **11.3** `env_vars` an den stdio-Server | Beide Variablen kommen an (`token=present(len 44) door=present`). Die Werte stehen in keinem Argument. |
| **11.3** MCP-Werkzeug unter `approvalPolicy: never` | `probe_read` (readOnly) läuft ohne Rückfrage. `probe_write` scheitert mit „MCP tool call requires approval, but approval policy is never“. |
| **08.4** Rückfrage für `readOnlyHint` | `never`: keine. `untrusted` (Minimaps Modus mit Freigaben): keine für `probe_read`. Für `probe_write` kommt die Server-Anfrage `mcpServer/elicitation/request` (`_meta.codex_approval_kind: mcp_tool_call`, `persist: [session, always]`). Ein zusätzliches `default_tools_approval_mode="writes"` am Server ändert nichts Messbares. |
| **09.7** Bild beim Modell | Kommt an, das Modell beschreibt Farben und Lage richtig (64×64 und 1568×980). Das Element `mcpToolCall` trägt `result.content` mit `text` und `image`. |
| **09.7** Kosten des Bildes | 64×64: etwa +225 Eingabe-Tokens. 1568×980 (Obergrenze): etwa +2100 Eingabe-Tokens (18304 → 20422). Nichts abgeschnitten. |

Folgen:
- Alle Operationen von Anwendungsfall 1 haben die Wirkung `read`, also `readOnlyHint: true` (`src/shared/agent-api/mcp-face.ts:37`). Sie laufen in beiden Modi von Minimap ohne Rückfrage.
- Für ticket 10 (Steuern, Wirkung `navigate`, `readOnlyHint: false`) gilt: Unter `never` scheitert jeder Aufruf. Unter `untrusted` fragt Codex mit `mcpServer/elicitation/request`, und der Codex-Adapter beantwortet diese Anfrage heute nicht (kein Treffer für „elicitation“ in `src/`). Ticket 10 braucht entweder eine Antwort auf diese Anfrage oder `default_tools_approval_mode`/`approval_mode` je Werkzeug in der Konfiguration (noch nicht gemessen).
