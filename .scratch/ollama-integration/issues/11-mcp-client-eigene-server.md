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
