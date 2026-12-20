# 11: Native Sessions: Blick anhängen und Werkzeuge der App

**What to build:** Im Composer hängt der Nutzer den Blick als Bildverweis an; eigene Sessions (Claude nativ, Codex, Terminal aus Minimap) bekommen die Agenten-API (MCP-Server `minimap` und CLI) mit dem Token je Session aus 15.

**Type:** task

**Blocked by:** 09, 15, 17

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Verweisart „Bild“ in `native-references.ts`; der Composer hat einen Knopf, der den Blick des eigenen Fensters anhängt, nur bei Anbietern mit bestätigter Bildfähigkeit, sonst steht der Grund als Wort da.
  - Prüfung: standard · Komponententest mit und ohne Fähigkeit · manual
- [ ] Nach E9: Claude nativ bekommt `minimap` über `--mcp-config` mit Token je Session (wie „studio“); `--strict-mcp-config` bleibt, sonst nichts in der Konfiguration.
  - Prüfung: review · Test der Argumente in `request.ts` · manual
- [ ] Codex nativ bekommt denselben Server über die Konfiguration seines App Servers; Antigravity bleibt aus, bis `agy acp` MCP live geprüft ist.
  - Prüfung: standard · Test der Startoptionen je Anbieter · manual
- [ ] Endet oder wechselt die Session, ist ihr Token ungültig (`access-revoked`).
  - Prüfung: standard · Test · manual

## Comments
