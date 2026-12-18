# 03: HTTP-Endpunkt: Sicherheit, Port, Token, Lebensdauer

**What to build:** Ein lokaler MCP-Endpunkt im Hauptprozess (Streamable HTTP aus `@modelcontextprotocol/sdk`) auf `127.0.0.1` mit festem Port, Token je Rechner, Prüfung von `Host` und `Origin`, Start und Stopp und der Einstellung „Mit der App starten“; noch ohne Server dahinter.

**Type:** task

**Blocked by:** erweiterungen/17

**Status:** ready-for-agent — Bau erst nach dem Merge von PR #49 (Q8)

Plan: [spec.md](../spec.md), Q1, Q3, Q9, Q10, Q16, Q20. ADR 0024 (kein Dienst über das Beenden hinaus).

## Abnahmekriterien

- [ ] Ein Port im Hauptprozess (`src/main/ports/`) mit Adapter für den Endpunkt; Zustand als geschlossene Menge `off`, `starting`, `running` (mit Port), `port-in-use`, `stopped`, im Katalog als *aus*, *startet*, *läuft auf Port n*, *Port belegt*, *gestoppt* (de und en).
  - Prüfung: standard · Unit-Test je Übergang gegen einen Fake des Ports · manual
- [ ] Der Endpunkt bindet nur an `127.0.0.1`, nie an `0.0.0.0` oder `::`.
  - Prüfung: critical · Test liest die gebundene Adresse; Review der Bind-Stelle · manual
- [ ] Anfragen mit `Host` außer `127.0.0.1:<port>` oder `localhost:<port>` werden mit 403 abgewiesen (`forbidden-host`); Anfragen mit `Origin`-Header werden mit 403 abgewiesen (`forbidden-origin`). Keine CORS-Header, auch nicht auf `OPTIONS`.
  - Prüfung: critical · Unit-Tests für DNS-Rebinding (fremder Host), Browser-Origin und Preflight · manual
- [ ] Ohne oder mit falschem `Authorization: Bearer <token>` antwortet der Endpunkt 401 ohne Körper mit Einzelheiten (`unauthorized`). Der Vergleich läuft in konstanter Zeit (`crypto.timingSafeEqual` über gleich lange Hashes).
  - Prüfung: critical · Unit-Tests: fehlender, falscher, abgeschnittener Token; Review des Vergleichs · manual
- [ ] Token: 32 Zufallsbytes, beim ersten Start erzeugt, als Datei in den Nutzerdaten mit Rechten 0600 (macOS, Linux), nie unter dem Ordner einer Umgebung. „Token erneuern“ schreibt einen neuen und trennt alle offenen Verbindungen.
  - Prüfung: critical · Test prüft Dateirechte und dass nach dem Erneuern der alte Token 401 bekommt · manual
- [ ] Port: Vorgabe 47615, in den Einstellungen änderbar (1024–65535). Belegter Port ergibt *Port belegt* (`port-in-use`), kein Ausweichen auf einen anderen Port.
  - Prüfung: standard · Test belegt den Port vorher und erwartet `port-in-use` ohne zweiten Bind-Versuch · manual
- [ ] Ab Werk aus; Start und Stopp über den Vertrag; „Mit der App starten“ (Vorgabe aus) in den Einstellungen der App gespeichert. Mit der App endet der Endpunkt immer.
  - Prüfung: standard · Unit-Test für Vorgabe und Start beim App-Start; E2E-Eigenschaft: nach dem Beenden ist der Port frei · manual
- [ ] Ist „Mit der App starten“ an und der Port belegt, erscheint einmal beim Start ein ruhiger Hinweis in der App (keine Systemmeldung, kein Ton); sonst kein Zeichen außerhalb der Einstellungen (Q20).
  - Prüfung: review · Test: genau ein Hinweis je Start, keiner ohne die Einstellung · manual
- [ ] Minimap setzt `MINIMAP_MCP_TOKEN` und `MINIMAP_MCP_PORT` in der Umgebung der Terminals und Sessions, die es startet. Eigene Sessions behalten `--mcp-config` und `--strict-mcp-config` über stdio (Q6).
  - Prüfung: standard · Unit-Test der Umgebungsvariablen; bestehende Tests der Startargumente bleiben grün · manual
- [ ] Unbekannter Pfad: 404 (`unknown-server`); Pfade `/mcp/extensions` und `/mcp/inbox` sind reserviert und liefern 404 (`server-disabled`), solange kein Server dahinter hängt.
  - Prüfung: standard · Unit-Tests der Pfade · manual

## Comments
