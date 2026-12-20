# 12: Einrichtung von `minimap-app` in Projektdateien

**What to build:** „Einrichten …“ und „Entfernen …“ der Gruppe „MCP-Server“ kennen `minimap-app` für `.mcp.json`, `.codex/config.toml` und `.gemini/settings.json`, nach ADR 0028.

**Type:** task

**Blocked by:** 02, 08

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Eintrag ist nur HTTP, ohne Pfad und ohne Token: `http://127.0.0.1:${MINIMAP_MCP_PORT:-47615}/mcp/app`, `Authorization: Bearer ${MINIMAP_MCP_TOKEN}`, `X-Minimap-Folder: ${PWD}`; Codex mit `bearer_token_env_var`.
  - Prüfung: standard · Format-Tests für alle drei Dateien · manual
- [ ] Zustände *nicht eingerichtet*, *eingerichtet*, *abweichend* und die Gründe `entry-modified`, `file-changed`, `file-invalid` wie bei den anderen Servern.
  - Prüfung: standard · Bestehende Fälle um `minimap-app` erweitert · manual

## Comments
