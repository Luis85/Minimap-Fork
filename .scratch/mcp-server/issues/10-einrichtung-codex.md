# 10: Einrichtung in `.codex/config.toml`

**What to build:** Die Einrichtung aus 08 auch für Codex: eigene Einträge `[mcp_servers.minimap-extensions]` und `[mcp_servers.minimap-inbox]` in `.codex/config.toml`, nach Diff und Bestätigung, mit denselben drei Zuständen.

**Type:** task

**Blocked by:** 08

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q11, Q13, Q17. [ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Abnahmekriterien

- [ ] Der Eintrag nutzt `url` und `bearer_token_env_var = "MINIMAP_MCP_TOKEN"`; Port fest mit dem aktuellen Wert, Ordner über `env_http_headers = { "X-Minimap-Folder" = "PWD" }` (Triage unter `## Comments`). Kein Token, kein Pfad.
  - Prüfung: critical · Unit-Test des erzeugten Eintrags; Review gegen die Codex-Doku · manual
- [ ] Zustände *nicht eingerichtet*, *eingerichtet*, *abweichend*; Diff vor dem Schreiben; nie still überschreiben (`entry-modified`); geänderte Datei nach dem Diff (`file-changed`); ungültiges TOML (`file-invalid`).
  - Prüfung: critical · Unit-Tests wie in 08 · manual
- [ ] Der Rest der Datei bleibt Byte für Byte, auch Kommentare und fremde Tabellen.
  - Prüfung: critical · Unit-Test mit Kommentaren und fremden `[mcp_servers.*]` · manual
- [ ] Der Abschnitt *Im Projekt* nennt, dass Codex Projektdateien nur in vertrauten Projekten liest.
  - Prüfung: review · Text aus dem Katalog, de und en · manual

## Comments

- 2026-12-18, Grilling: Ob Codex Variablen in `url` erweitert und wie der Ordner-Header aus einer Variable kommt (etwa `env_http_headers`), ist nicht belegt. Vor dem Bau klären; deshalb `needs-triage`.
- 2026-12-18, Triage (Belege aus openai/codex @19a97c7e7 und developers.openai.com/codex/mcp): Codex liest `.codex/config.toml` nur in vertrauten Projekten (`codex-rs/config/src/loader/mod.rs:2027-2043`). Schlüssel für Streamable HTTP: `url`, `bearer_token_env_var`, `http_headers` (feste Werte), `env_http_headers` (Header → Name einer Variable; leer oder fehlend lässt den Header still weg, `codex-rs/rmcp-client/src/utils.rs:130-135`). Variablen in `url` und `http_headers` erweitert Codex nicht. Entschieden: Der Eintrag nennt den aktuellen Port fest (`url = "http://127.0.0.1:<port>/mcp/<server>"`, kein Geheimnis, kein Pfad); ändert sich der Port, zeigt die Einrichtung *abweichend* und bietet die Aktualisierung mit Diff an. Ordner über `env_http_headers = { "X-Minimap-Folder" = "PWD" }`; fehlt die Variable (etwa unter Windows ohne POSIX-Shell), antwortet der Endpunkt `folder-missing`, und der Abschnitt *Im Projekt* nennt das.
