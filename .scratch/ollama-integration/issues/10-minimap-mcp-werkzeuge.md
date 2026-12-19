# 10: Minimaps eigene MCP-Werkzeuge in der Schleife

**What to build:** Erweiterungswerkzeuge, Studio und Inbox-Mail als Quelle im Werkzeugregister, direkt im Prozess aufgerufen.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Die Werkzeuge erscheinen im Register mit ihrer Quelle und werden ohne MCP-Client im Prozess aufgerufen (G12).
- [ ] Mail-Werkzeuge laufen über `bindMail`; Freigaben folgen der Art des Werkzeugs.
- [ ] Tests gegen den Fake mit einem Werkzeugaufruf je Quelle.
- [ ] Ein Werkzeug gibt nie mehr Rechte, als die Session schon hat: wirksam ist die Schnittmenge (G28).

## Comments
