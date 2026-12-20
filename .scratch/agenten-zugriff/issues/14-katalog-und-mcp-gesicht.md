# 14: Agenten-API: Katalog der Operationen und MCP-Gesicht

**What to build:** Der Katalog `src/shared/agent-api/` (`defineOperation`, `AGENT_API_VERSION`, Gründe, Stufen, Wirkung, `needsApp`) und der daraus abgeleitete MCP-Server `minimap` am Endpunkt (`/mcp/minimap`) und über stdio, zunächst ohne Operationen des Fachs ([Entwurf](../specs/agenten-api.md)).

**Type:** task

**Blocked by:** 02, 06, 07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `defineOperation` mit Kennung `<bereich>.<verb>`, Anwendungsfall, Valibot-Ein- und -Ausgabe, geschlossenen Gründen, Stufe, Wirkung und `needsApp`; rein, ohne Node und Electron.
  - Prüfung: standard · Typtest und `*.node.test.ts` · manual
- [ ] Werkzeuge des Servers `minimap` werden aus dem Katalog abgeleitet: Name (`view_show`), `inputSchema`, `outputSchema`, Annotationen aus der Wirkung; Wert in `structuredContent`, Grund als `isError` mit `{ reason }`.
  - Prüfung: standard · Konformitätstest mit SDK-Client gegen eine Beispiel-Operation · manual
- [ ] Ein Register im Hauptprozess (`src/main/agent-api/`) verlangt einen Handler je Operation (Fehler beim Übersetzen) und ruft vor jedem Handler `accessFor` aus 07.
  - Prüfung: standard · Test: Handler läuft nie ohne Zugriff · manual
- [ ] `MCP_SERVER_NAMES` enthält `minimap`; der Server ist in der Gruppe „MCP-Server“ abschaltbar wie die anderen; jede Antwort nennt `apiVersion`.
  - Prüfung: standard · Test von `serverOfPath`, Schalter und Fassung · manual
- [ ] `docs/architecture.md` („Was wohin gehört“) nennt Katalog, Register und Gesichter; Rezept `docs/howto/` „Neue Operation der Agenten-API“.
  - Prüfung: review · Rezept führt von Katalog bis Test · manual

## Comments

- 2026-12-20 (Qualitätslauf): `serveAgentApiOverStdio` (stdin/stdout-Transport des Servers `minimap`) entfernt, weil kein Programm ihn startete (`fallow`: ungenutzter Export, Klon von `inbox-stdio/transport.ts`). Der SDK-Server `agentApiStdioServer` bleibt und ist im Konformitätstest geprüft. Offen ist, wer ihn über stdio startet: laut Entwurf der Schalter `--minimap-mcp-server=minimap` der App (über `serveMcpOnProcess` mit `processInput`, nicht über `StdioServerTransport` an `process.stdin`), oder `minimap mcp` im SEA-Programm, das workflows/54 verfolgt. Das gehört zu dem Ticket, das den Server startet (wohl 11 oder 12); der Transport kommt dann dort mit Test.
