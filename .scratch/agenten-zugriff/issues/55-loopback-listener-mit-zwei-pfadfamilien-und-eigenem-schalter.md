# 55: Loopback-Listener mit zwei Pfadfamilien und eigenem Schalter

**What to build:** Der bestehende Loopback-Endpunkt trägt neben `/mcp/*` die Familie `/api/v1/*`: Ein Skript ruft die Operationen des Katalogs mit einem Client-Token durch dasselbe Tor wie die CLI.

**Type:** task

**Blocked by:** 52, 43, app-rahmen/119

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 4, 71, 150

**Anforderungen:** A3, A11

Der Port `McpHttpHost` wird ein Host mit Familien; der MCP-Teil bleibt dahinter unverändert. Stand der Prüfungen heute: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 5.7.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] `Authorization: Bearer` mit einem Client-Token ergibt `external`, mit einem Token je Session `minimap-agent`. Das Maschinen-Token ergibt für `/api/v1` keinen Aufrufer; für `/mcp/*` bleibt alles, wie es ist.
  - Prüfung: critical · Test je Token; bestehende Tests des MCP-Endpunkts laufen · manual
- [ ] Der Listener bindet nur an `127.0.0.1` und prüft in dieser Folge `Host`, `Origin`, `Sec-Fetch-Site`, Token, Pfad: Wer kein gültiges Token hat, erfährt nicht, welche Pfade es gibt.
  - Prüfung: critical · Test mit gefälschten Kopfzeilen und ohne Token · manual
- [ ] `POST` nur mit `Content-Type: application/json` und einem Rumpf bis zur festen Grenze; kein `OPTIONS`, keine CORS-Kopfzeile.
  - Prüfung: critical · Test je Fall · manual
- [ ] Die Familie `/api/v1` hat einen eigenen Schalter als Einstellung, die Rechte trägt, ab Werk aus. `minimap serve --http` schaltet sie für diesen Lauf ein, ohne die Einstellung zu schreiben.
  - Prüfung: critical · Test: Schreiben nur als `owner`; Test des Befehls · manual
- [ ] Tokenverwaltung, `stop` und die Rückfrage zur Stufe sind über HTTP nicht erreichbar; `owner` und `device` kann dieser Listener nicht erzeugen.
  - Prüfung: critical · Test je Operation · manual
- [ ] Kein Token steht in Protokoll oder Überwachung.
  - Prüfung: critical · Test sucht den Wert · manual

## Comments
