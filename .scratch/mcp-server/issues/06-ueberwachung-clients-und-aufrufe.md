# 06: Überwachung: Clients und Protokoll der Aufrufe

**What to build:** Der Endpunkt führt im Speicher die verbundenen Clients und die letzten rund 200 Aufrufe je Server und liefert sie über den Vertrag an die Einstellungen; dazu „Verbindungen trennen“.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q4, Q5.

## Abnahmekriterien

- [x] Je verbundenem Client: Name und Version aus `clientInfo` der Initialisierung (ohne `clientInfo` *unbekannter Client*), Server, seit wann verbunden, Zahl der Aufrufe.
  - Prüfung: standard · Unit-Test mit zwei Fake-Clients, einer ohne `clientInfo` · manual
  - Beleg: test · tests/unit/main/mcp-endpoint/monitor.test.ts „Verbundene Clients“ grün; Version aus `getClientVersion()` in http-host.test.ts grün; *unbekannter Client* ist `name: null`, das Wort setzt 07 aus dem Katalog · 7cfd12d
- [x] Je Server ein Ringpuffer der letzten 200 Aufrufe: Werkzeug, Zeit, Dauer, *ok* oder Grund aus der geschlossenen Menge. Ältestes fällt zuerst weg.
  - Prüfung: standard · Unit-Test mit 201 Aufrufen · manual
  - Beleg: test · monitor.test.ts „hält je Server die letzten 200 Aufrufe …“ grün (201 Aufrufe, t0 fällt weg, `callCount` 201); fester Ringpuffer in src/main/mcp-endpoint/monitor.ts · 7cfd12d
- [x] Keine Argumente, keine Ergebnisse, keine Inhalte im Protokoll; nichts wird auf die Platte geschrieben.
  - Prüfung: critical · Test prüft die Form eines Eintrags; Review: kein Dateizugriff im Protokoll · manual
  - Beleg: test · monitor.test.ts „ein Eintrag hat nur Werkzeug, Zeit, Dauer und ok oder Grund …“ grün (Schlüssel genau at/durationMs/outcome/tool, kein Argument, Ergebnis oder Ordner im Bild); monitor.ts importiert weder fs noch Logger · 7cfd12d
- [x] Der Vertrag liefert Stand und Änderungen (Ereignis oder Abo), gebündelt, damit viele Aufrufe die Fenster nicht fluten.
  - Prüfung: standard · Unit-Test: 100 Aufrufe in kurzer Zeit ergeben gebündelte Meldungen · manual
  - Beleg: test · monitor.test.ts „100 Aufrufe in kurzer Zeit ergeben eine Meldung“ und mcp-endpoint-parts.test.ts (ein `mcp-endpoint.monitor-changed` mit dem Bild) grün; Bündel 250 ms · 7cfd12d
- [x] „Verbindungen trennen“ schließt alle Verbindungen eines Servers (oder alle); Clients dürfen sich danach mit gültigem Token neu verbinden.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · monitor.test.ts „Verbindungen trennen“ (je Server, alle, Endpunkt bleibt gebunden), routes/mcp-endpoint.test.ts und http-host.test.ts „nach dem Trennen verbindet sich ein Client neu“ grün · 7cfd12d
- [x] Gestoppter Endpunkt: Clients leer; das Protokoll bleibt bis zum Ende der App lesbar.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · monitor.test.ts „Gestoppter Endpunkt“ grün; routes/mcp-endpoint.test.ts liest das Bild auch ungebunden · 7cfd12d

## Comments
- 2026-12-18: Gebaut im Lauf mcp-server, Prüfung am Ende. Commits 7cfd12d9e, eb5ed5e91. Vertrag `mcp-endpoint`: neu `monitor` (Bild), `monitorChanged` (gebündelt, 250 ms), `disconnect` (`{ server? }`). Port: `McpClient.version`. Geprüft: Unit-Tests der Änderung (mcp-endpoint, mcp-http, Route, Zusammenbau, compose) und alle unter tests/unit/main/ipc und tests/unit/shared/contract (1756 grün), `tsc -p tsconfig.node.json`, oxlint, ESLint und oxfmt auf den berührten Dateien, Lint-Tests kein-zustand-auf-modulebene, ergebnisformen, grenzen, ereignisse-des-kerns, ordner-des-hauptprozesses, marken-an-raendern; `npm run quality:change` ohne Befund. `npm run check` und E2E nicht gelaufen (Speicher). Offen: Die stdio-Server (studio, extensions, Inbox ohne App) laufen in eigenen Prozessen und sind nicht überwacht; das Ticket verlangt es nicht. Ein Client, der ohne DELETE geht, bleibt in der Liste, bis getrennt oder gestoppt wird (das SDK meldet sonst kein Ende). Gründe der Server aus 04 und 05 ergänzen `MCP_CALL_REASONS`, bis dahin sind sie `tool-failed`.
