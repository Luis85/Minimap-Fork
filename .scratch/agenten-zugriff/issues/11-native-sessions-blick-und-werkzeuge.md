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

- 2026-12-20 (Umsetzung, Writer): Der Server `minimap` läuft für eigene Sessions über stdio als Programm der App (`--minimap-mcp-server=minimap`, `src/main/adapters/agent-api-stdio/serve.ts`) und fragt je Aufruf die lokale Tür mit `MINIMAP_AGENT_TOKEN` aus seiner Umgebung, wie die CLI; ohne App `app-not-running`. Claude nativ: nur `minimap` in `--mcp-config` neben `--strict-mcp-config`, Werte nur als `${MINIMAP_AGENT_TOKEN:-}` und `${MINIMAP_AGENT_DOOR:-}`, `permissions.allow` `mcp__minimap__*`, das init lässt genau diesen Server zu. Codex: Jedes Gespräch hat seinen eigenen App Server (`runtime` je Gespräch), darum gibt es ein Token je Session in der Umgebung des Prozesses, gebunden an Ordner und Session, das mit dem Prozess endet; die Konfiguration nennt nur Befehl, Argumente und `env_vars`. Beides nur mit Schalter `mcpServerMinimap` und in einer offenen Umgebung (`src/main/app/session-servers.ts`). Antigravity bleibt aus. Ein beendetes oder gewechseltes Token je Session antwortet `access-revoked`, ein unbekanntes weiter `no-caller`.
- 2026-12-20 (Umsetzung, Writer): Verweisart `glance` („Bild“): Der Knopf im Composer erscheint nur mit bestätigten Anhängen und einem Modell mit Bildern, sonst steht der Grund als Wort da (`Modell ohne Bilder`, `Anbieter ohne Bilder`). Aufgenommen wird erst beim Senden im Hauptprozess, mit derselben Aufnahme wie `view.capture` (`ownWindowGlance`), als PNG wie ein angehängtes Bild; ohne Tor, weil der Mensch den Blick selbst anhängt. Scheitert die Aufnahme (verborgen, kein Fenster), antwortet der Start `unavailable`.
- Offen (nicht in diesem Ticket): Die Zeitleiste zeigt Bilder aus Ergebnissen von MCP-Werkzeugen nicht (`messages.ts`, `activities.ts` kennen nur `isImage` der Shell); Codex-Einträge `mcpToolCall` übergeht `toolEvents` still. `claude --bg` (`runClaude`) bekommt weiter kein Token. Die Turns von Claude nativ bekommen ihr Token je Turn ohne `sessionId` (`withPrintSessionTokens`).
- Offen, live zu prüfen (manual): ob Claude Code `${VAR:-}` in `--mcp-config` erweitert und ob `--tools` die MCP-Werkzeuge stehen lässt; ob Codex 0.175 `env_vars` an stdio-Server weitergibt und MCP-Werkzeuge mit `approvalPolicy: never` ohne Rückfrage laufen; die Bildfähigkeit von Codex-Modellen im Composer.
- 2026-12-20 (Prüfung, Writer): `MINIMAP_TEST_WORKERS=3 npm run check:fast -- 4af065b58` auf 8ed612b0a, mit `quality:change` daneben: Typen und oxlint bestanden, Vitest Exit 1, `Tests 13 failed | 14186 passed | 67 skipped`, alle Fehler `TestTimeoutError` in EnvironmentView.drawer/keys/narrow, plugin-area, extension-trust, studio-design-systems(-delete), SettingsPage.index/links/test, claude-data/sdk-listing; die fünf nicht als Flake bekannten Dateien allein: `Tests 47 passed | 4 skipped`. Danach auf 630d37a8a: `npm run typecheck` bestanden, `npm run quality:change -- --base 7918934d2` Exit 0 („No introduced issues“).
- 2026-12-20 (Bezug #115, Orchestrator): agentenwerkzeuge/01 (Spike in #115) belegt, dass `--safe-mode` Server aus `--mcp-config` weglässt; `isolated` in `src/main/adapters/claude-native/access.ts:12` enthält es, also startet Claude nativ sehr wahrscheinlich still ohne `minimap` (`expectedServers` in `activities.ts` lässt die leere Liste durch). Kriterium 2 hängt an agentenwerkzeuge/04, das den Weg und die Sicherheitsprüfung für beide entscheidet. Codex ist davon nicht betroffen.
- 2026-12-20 (Prüfung: Messung Codex 0.175.0, Orchestrator): Für Codex gemessen (`.scratch/agenten-zugriff/research/codex-messung/ergebnis.md`): `env_vars` gibt `MINIMAP_AGENT_TOKEN` und `MINIMAP_AGENT_DOOR` an den stdio-Server weiter, die Werte stehen in keinem Argument; Werkzeuge mit `readOnlyHint: true` laufen unter `approvalPolicy: never` ohne Rückfrage. Offen bleibt der Teil für Claude Code (`${VAR:-}` in `--mcp-config`, `--tools`) und die Bildfähigkeit im Composer.
