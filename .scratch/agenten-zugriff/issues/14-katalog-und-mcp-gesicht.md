# 14: Agenten-API: Katalog der Operationen und MCP-Gesicht

**What to build:** Der Katalog `src/shared/agent-api/` (`defineOperation`, `AGENT_API_VERSION`, Gründe, Stufen, Wirkung, `needsApp`) und der daraus abgeleitete MCP-Server `minimap` am Endpunkt (`/mcp/minimap`) und über stdio, zunächst ohne Operationen des Fachs ([Entwurf](../specs/agenten-api.md)).

**Type:** task

**Blocked by:** 01, 02, 06, 07

**Status:** needs-triage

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
