# 10: Einrichtung in `.codex/config.toml`

**What to build:** Die Einrichtung aus 08 auch für Codex: eigene Einträge `[mcp_servers.minimap-extensions]` und `[mcp_servers.minimap-inbox]` in `.codex/config.toml`, nach Diff und Bestätigung, mit denselben drei Zuständen.

**Type:** task

**Blocked by:** 08

**Status:** needs-triage — Format für Port und Ordner bei Codex vor dem Bau prüfen

Plan: [spec.md](../spec.md), Q11, Q13, Q17. [ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Abnahmekriterien

- [ ] Der Eintrag nutzt `url` und `bearer_token_env_var = "MINIMAP_MCP_TOKEN"`; Port und Ordner werden so gesetzt, wie Codex Variablen erlaubt (Belege aus der Codex-Doku unter `## Comments`). Kein Token, kein Pfad.
  - Prüfung: critical · Unit-Test des erzeugten Eintrags; Review gegen die Codex-Doku · manual
- [ ] Zustände *nicht eingerichtet*, *eingerichtet*, *abweichend*; Diff vor dem Schreiben; nie still überschreiben (`entry-modified`); geänderte Datei nach dem Diff (`file-changed`); ungültiges TOML (`file-invalid`).
  - Prüfung: critical · Unit-Tests wie in 08 · manual
- [ ] Der Rest der Datei bleibt Byte für Byte, auch Kommentare und fremde Tabellen.
  - Prüfung: critical · Unit-Test mit Kommentaren und fremden `[mcp_servers.*]` · manual
- [ ] Der Abschnitt *Im Projekt* nennt, dass Codex Projektdateien nur in vertrauten Projekten liest.
  - Prüfung: review · Text aus dem Katalog, de und en · manual

## Comments

- 2026-12-18, Grilling: Ob Codex Variablen in `url` erweitert und wie der Ordner-Header aus einer Variable kommt (etwa `env_http_headers`), ist nicht belegt. Vor dem Bau klären; deshalb `needs-triage`.
