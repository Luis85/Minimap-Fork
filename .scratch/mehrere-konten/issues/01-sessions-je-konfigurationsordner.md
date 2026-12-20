# 01: Sessions je Konfigurationsordner lesen

**What to build:** Klären, wie Minimap Sessions, Transkripte, Verbrauch und Jobs aus mehreren Claude-Konfigurationsordnern gleichzeitig liest, umbenennt und archiviert, ohne die Umgebung des Hauptprozesses zu ändern.

**Type:** research

**Status:** needs-triage

[Entwurf](../specs/konten.md) · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

Heute nehmen `listSessions`, `getSessionInfo`, `renameSession` und `archiveSession` aus dem Agent SDK nur einen Projektordner (`dir`) und lesen den Konfigurationsordner aus der Umgebung des Prozesses (`src/main/adapters/claude-data/index.ts`). Die eigenen Leser für Transkripte, Verbrauch und Jobs gehen von einem `claudeDir()` aus.

## Abnahmekriterien

- [ ] Belegt ist, ob das Agent SDK einen anderen Konfigurationsordner je Aufruf annimmt (Option, Umgebung je Aufruf oder gar nicht), mit Quelle und geprüfter Version.
  - Prüfung: review · Aussage mit Primärquelle oder Probe gegen Testdaten · manual
- [ ] Für Transkripte, Verbrauch (`usage-reader`), Jobs und Agentenansicht (`claude agents --json`) steht je Weg fest, wie er einen Ordner je Konto bekommt.
  - Prüfung: standard · Tabelle Weg, Ordnerquelle, Beleg · manual
- [ ] Die Empfehlung für Ticket 03 nennt den gewählten Weg und was er ausschließt, etwa keine Änderung von `process.env` zur Laufzeit.
  - Prüfung: review · Empfehlung im Ticket 03 verlinkt · manual
- [ ] Die Probe liest keine Anmeldedaten und arbeitet nur mit Testordnern.
  - Prüfung: critical · Keine Datei aus `.credentials.json` oder dem Schlüsselbund berührt · manual

## Comments
