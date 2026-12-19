---
stage: build
---
# 11: MCP-Client für selbst eingetragene Server

**What to build:** Einen MCP-Client für Server, die der Nutzer in den Einstellungen einträgt (je Ordner oder für alle, stdio und HTTP), als Quelle im Werkzeugregister.

**Type:** task

**Blocked by:** 09, 10

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Server werden nur aus Minimaps Einstellungen gelesen, nie aus `.mcp.json` (G12); Starten erst beim ersten Bedarf einer Ollama-Session.
- [ ] Jeder Aufruf fragt, „Für diese Session erlauben“ je Werkzeug; `readOnlyHint` zählt nicht (G13).
- [ ] Sitzungsfreigabe je Werkzeug: neue Variante `{ kind: 'tool', name }` in `src/shared/sessions/native-grants.ts` (`grantFor` aus `request.tool`, Vergleich über den Namen), nur im Speicher wie die Dateifreigabe (G15); `native-answers.follow` reicht den Namen weiter. Sie gilt für jede Anfrage der Art `tool`, also auch für Minimaps eigene Werkzeuge mit Freigabe aus Ticket 10 (Erweiterungen schreiben, `report_result`, `minimap_send`). Die Karte bietet „Für diese Session erlauben“ dann auch für Werkzeuge an.
- [ ] Erteilte Werkzeugfreigaben stehen als Wort mit dem Werkzeugnamen unter dem Eingabefeld (`NativeSessionWords.vue`, Texte de und en); Komponententests.
- [ ] Fehler, Abbruch und beendete Server liefern geschlossene Gründe; Tests mit einem Fake-MCP-Server.
- [ ] Ein Werkzeug gibt nie mehr Rechte, als die Session schon hat: wirksam ist die Schnittmenge (G28).

## Comments

- 2026-12-19, Orchestrator: auf Wunsch des Nutzers um die Sitzungsfreigabe je Werkzeug ergänzt, auch für die eigenen Werkzeuge aus 10.
- 2026-12-19, Orchestrator: gebaut in Welle 8, Prüfung am Ende. Commits 9e0523dc2, 5286c8a50, e9866ae3f, c5dd35ede, af820c092, 6f328fb63, Merge 39f437f93. Einstellungen `ollamaMcpServers` (alle Ordner) und `ollamaFolderMcpServers` (je Ordner), Client über `@modelcontextprotocol/sdk` (stdio ohne Shell, Streamable HTTP), Werkzeugnamen `<server>__<tool>`, Freigabe `{ kind: 'tool', name }`. Nebenbei behoben: `canGrant` in `native-recovery.ts` ließ Anfragen der Art `tool` (aus 10) nicht zu. Offen: stdio-Server bekommen nur die sichere Umgebung des SDK, unter macOS aus dem Finder fehlt dann womöglich `npx` im `PATH`; fremde Server sind nicht auf den Arbeitsordner begrenzt (G4), nur durch Pflichtfreigabe und Ausschluss im Nur-Lesen-Profil (G28); der volle Typcheck des Renderers lief lokal nicht (Speicher), CI prüft ihn.
- 2026-12-19, Fixer: offener Punkt PATH behoben (5717e4904): stdio-Server bekommen unter macOS und Linux je Start den PATH der Login-Shell (`HostPlatform.shellVariables`, verdrahtet als `mcpClientsOn` in `host-parts.ts`), darüber `env` des Eintrags; ein bloßer Befehl wie `npx` wird in diesem PATH gesucht. Ohne lesbaren PATH bleibt die Vorgabe des SDK, unter Windows ändert sich nichts. Dazu aus dem Standards-Review: `nextCursor` ohne Cast (d54d3f434), `src/main/local-agent` und die Adapter in `docs/architecture.md` (d943571d7).
