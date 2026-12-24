# 116: Die Dateien des Profils einordnen: Einstellung, Zustand oder Bestand

**What to build:** Der Nutzer ordnet jede Datei und jeden Schlüssel des Profils ein: Einstellung (in die Schicht), Zustand der Oberfläche, Bestand, den der Nutzer schreibt, und was davon Rechte trägt.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 82, 88, 101

**Anforderungen:** A14

Ist-Stand: `settings.json` mit `CORE_SETTINGS`, dazu über 15 Dateien wie `interaction-settings.json`, `autopilot.json`, `provider-settings.json`. Überschneidung prüfen mit app-rahmen/50, 75 bis 90 und architecture/147.

## Abnahmekriterien

- [ ] Eine Tabelle im Plan nennt je Datei und Schlüssel die Einordnung, die Geltung (`app` oder `folder`) und ob er Rechte trägt.
  - Prüfung: review · Tabelle im Plan mit Entscheidungsnummer · manual
- [ ] Die Liste aus E88 (`agentApiAccess`, Schalter der MCP-Server, `ollamaMcpServers`, `pluginSwitches`, Entwicklungsmodus, Fernzugriff) ist bestätigt oder ergänzt.
  - Prüfung: review · Zeilen in der Tabelle · manual
- [ ] Für jeden Schlüssel, der in den Projektordner wandern würde (Geltung `folder`), ist entschieden, ob das Team ihn teilen soll.
  - Prüfung: review · Spalte in der Tabelle · manual

## Comments
