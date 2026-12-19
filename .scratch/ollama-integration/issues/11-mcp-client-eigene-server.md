# 11: MCP-Client für selbst eingetragene Server

**What to build:** Einen MCP-Client für Server, die der Nutzer in den Einstellungen einträgt (je Ordner oder für alle, stdio und HTTP), als Quelle im Werkzeugregister.

**Type:** task

**Blocked by:** 09, 10

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Server werden nur aus Minimaps Einstellungen gelesen, nie aus `.mcp.json` (G12); Starten erst beim ersten Bedarf einer Ollama-Session.
- [ ] Jeder Aufruf fragt, „Für diese Session erlauben“ je Werkzeug; `readOnlyHint` zählt nicht (G13).
- [ ] Fehler, Abbruch und beendete Server liefern geschlossene Gründe; Tests mit einem Fake-MCP-Server.
- [ ] Ein Werkzeug gibt nie mehr Rechte, als die Session schon hat: wirksam ist die Schnittmenge (G28).

## Comments
