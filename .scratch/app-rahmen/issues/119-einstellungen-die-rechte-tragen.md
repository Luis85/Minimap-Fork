# 119: Einstellungen, die Rechte tragen

**What to build:** Die Einstellungen mit dem Merkmal „trägt Rechte“ liegen im Profil je Ordner, schreibt nur der Besitzer und gelten bei einem unlesbaren Wert mit ihrem strengsten Wert.

**Type:** task

**Blocked by:** 118, 116, agenten-zugriff/43

**Status:** needs-info — wartet auf die Einordnung der Profildateien (116)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 88, 106

**Anforderungen:** A14, A23, A28

## Abnahmekriterien

- [ ] Mindestens `agentApiAccess`, die Schalter der MCP-Server, `ollamaMcpServers`, `pluginSwitches`, der Entwicklungsmodus und der Fernzugriff tragen das Merkmal.
  - Prüfung: critical · Test zählt die Definitionen mit Merkmal gegen die Liste aus der Einordnung · manual
- [ ] Ein Wert aus dem Projektordner unter `.minimap/` wird für einen Schlüssel mit Merkmal nie gelesen.
  - Prüfung: critical · Test: Datei im Projekt mit einem solchen Schlüssel bleibt ohne Wirkung · manual
- [ ] Schreiben nimmt die Schicht nur von einem Aufrufer der Art `owner` an; jeder andere bekommt `not-allowed`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Ist der Wert unlesbar oder ungültig, gilt kein Zugriff beziehungsweise „Server aus“, und das Fenster zeigt das als Wort.
  - Prüfung: critical · Test je Schlüssel mit beschädigtem Wert · manual

## Comments
