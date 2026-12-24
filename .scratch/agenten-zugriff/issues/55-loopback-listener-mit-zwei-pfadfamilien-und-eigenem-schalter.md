# 55: Loopback-Listener mit zwei Pfadfamilien und eigenem Schalter

**What to build:** Der bestehende Loopback-Endpunkt trägt neben `/mcp/*` die Familie `/api/v1/*`: Ein Skript ruft die Operationen des Katalogs mit einem Client-Token durch dasselbe Tor wie die CLI.

**Type:** task

**Blocked by:** 52, 43, app-rahmen/119

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 4, 71, 150, 170, 171

**Anforderungen:** A3, A11, A23, A26

Der Port `McpHttpHost` wird ein Host mit Familien; der MCP-Teil bleibt dahinter unverändert. Regeln, Zustände und Grenzwerte: ADR `0054`. Stand der Prüfungen heute: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 5.7; Fundstelle jeder Zahl: Teil 17. Ströme baut 56. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: der Exitcode in Kriterium 6, der Grund `connection-reset` und die Wörter des Zustands in Kriterium 7 (ADR `0054`, „Offen“). Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] `Authorization: Bearer` mit einem Client-Token ergibt `external`, mit einem Token je Session `minimap-agent`. Maschinen-Token und Gerätetoken ergeben für `/api/v1` keinen Aufrufer; `owner` und `device` kann dieser Listener nicht erzeugen. Tokenverwaltung, `stop` und die Rückfrage zur Stufe sind über HTTP nicht erreichbar. Kein Token steht in Protokoll oder Überwachung.
  - Prüfung: critical · Test je Token und je Operation; Test sucht den Wert des Tokens in Protokoll und Überwachung · manual
- [ ] Der Listener prüft in dieser Folge: `Host` (nur `127.0.0.1:<Port>` und `localhost:<Port>`), `Origin` (jeder fällt heraus), `Sec-Fetch-Site` (vorhanden heißt Browser, fällt für `/api/v1` heraus), Token, dann Schalter und Pfad. Wer kein gültiges Token hat, bekommt 401 und erfährt weder Pfade noch den Stand des Schalters.
  - Prüfung: critical · Test mit fremdem `Host`, mit `Origin`, mit `Sec-Fetch-Site` und ohne Token, je gegen einen gültigen und einen unbekannten Pfad · manual
- [ ] Keine Antwort trägt eine Kopfzeile `Access-Control-*`; `OPTIONS` wird abgewiesen wie jede andere fremde Methode. Jede Antwort von `/api/v1` trägt `Cache-Control: no-store` und `X-Content-Type-Options: nosniff`.
  - Prüfung: critical · Test je Fall; Test sucht `Access-Control` in allen Antworten, auch den abweisenden · manual
- [ ] Grenzen von `/api/v1`, als Startwerte vom Server von Remote Control übernommen: Rumpf höchstens 32 768 Bytes und nur mit `Content-Length`; höchstens 64 offene Aufrufe und Ströme zugleich; Kopfzeilen binnen 5 s, die ganze Anfrage binnen 10 s, Leerlauf einer Verbindung höchstens 15 s. Jede Überschreitung endet mit einem geschlossenen Grund oder dem Ende der Verbindung, nie mit einem halben Aufruf. Die zwei Fristen der Anfrage gelten am Listener, also auch für `/mcp/*`; Leerlauf und Zahl der Verbindungen ändern sich für `/mcp/*` nicht.
  - Prüfung: critical · Test je Grenze knapp darunter und darüber; bestehende Tests des MCP-Endpunkts laufen; ein MCP-Strom ohne Ereignis bleibt länger als 15 s offen · manual
- [ ] Die Familie `/api/v1` hat einen eigenen Schalter als Einstellung, die Rechte trägt, ab Werk aus; er wirkt nur, solange der Endpunkt läuft. Er hängt nicht an `mcpServerMinimap` (E171): Ist `mcpServerMinimap` aus, antwortet `/api/v1` weiter; ist der eigene Schalter aus, antwortet `/api/v1` einem Aufrufer mit gültigem Token `server-disabled`.
  - Prüfung: critical · Test: Schreiben nur als `owner`; Test je Stellung der zwei Schalter · manual
- [ ] `minimap serve --http` schaltet die Familie nur ein, wenn dieser Befehl den Kern startet, und nur für diesen Lauf, ohne die Einstellung zu schreiben. Es öffnet `/api/v1` und `/mcp/*` auf Loopback, nie einen Listener im LAN. Läuft schon ein Kern, ändert der Befehl dort nichts, sagt das als Wort und endet mit einem Exitcode ungleich 0 (E170).
  - Prüfung: critical · Test des Befehls gegen ein leeres Profil und gegen einen laufenden Kern; die Datei der Einstellungen ist danach unverändert · manual
- [ ] Stoppen des Endpunkts, Ausschalten des Schalters und „Token erneuern“ beenden jeden laufenden Aufruf von `/api/v1` mit einem geschlossenen Grund; hat der Aufruf das Tor schon erreicht, ist es `connection-reset` (neu), nie `server-disabled`. Ist der Port belegt, bleibt HTTP aus, ohne Ausweichport. `core.status` und die Einstellungen nennen den Zustand von `/api/v1` als eines der Wörter `off`, `stopped`, `starting`, `running`, `port-in-use`, `bind-failed` (E171).
  - Prüfung: critical · Test je Auslöser mit einem hängenden Aufruf; Test mit belegtem Port: kein zweiter Port wird gebunden; Test von `core.status` je Zustand · manual
- [ ] Unter Windows, macOS und Linux gilt gleich: Der Listener bindet nur `127.0.0.1` (nicht `::1`, nicht `0.0.0.0`), ein belegter Port ergibt `port-in-use`, und nach dem Stoppen ist der Port wieder frei (A26).
  - Prüfung: standard · Test je System (`*.platform.test.ts`), Lauf in der CI auf allen drei Systemen · manual

## Comments
