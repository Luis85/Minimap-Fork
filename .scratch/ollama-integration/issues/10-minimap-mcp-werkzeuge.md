---
stage: build
---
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

- 2026-12-19, Orchestrator: gebaut in Welle 6, Prüfung am Ende. Commits d7863c4d4, 8271c37fc, ff7c34091, 396ad36b9, 286456aff, 9a3b6036c. Quellen `extensions`, `studio`, `mail` im Register, neue Anfrageart `tool` ohne Diff. Zu prüfen: Studio ist verdrahtet, wird aber heute keiner Ollama-Session angeboten (nur Studio-Sessions haben eine Studio-Freigabe); Erweiterungswerkzeuge nur, wenn der Erweiterungsordner im Arbeitsordner liegt (strenger als der MCP-Endpunkt, G4/G28); `minimap_send` fragt je Aufruf zusätzlich zur Mail-Freigabe; noch keine Sitzungsfreigabe je Werkzeug (folgt mit 11).
