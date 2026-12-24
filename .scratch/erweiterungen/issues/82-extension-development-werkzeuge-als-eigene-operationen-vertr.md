# 82: extension-development: Werkzeuge als eigene Operationen, Vertrauensausnahme über die Fähigkeit

**What to build:** Die Werkzeuge „extensions“ werden Operationen, die die Erweiterung selbst zum Katalog beiträgt. Den Wechsel der Ausnahme von der Vertrauensfrage meldet sie über die bestehende Fähigkeit `trust-exemption`.

**Type:** task

**Blocked by:** agenten-zugriff/48, agenten-zugriff/41, 54, 55, 60, 61

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `extension-development`: `ports.extensionTools`, `extensionToolAnswers`, `userExtensions`, `extensionHost`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Die Fragen der Werkzeuge beantworten Handler von Operationen der Erweiterung; eine eigene Pipe und eigene Dateien für `--mcp-config` gibt es nicht mehr, die Werkzeuge erscheinen im Server `minimap`.
  - Prüfung: critical · Test: Aufruf über MCP gegen den Katalog; kein eigener Server im Zusammenbau · manual
- [ ] Nach der Wahl des Entwicklungsordners gleicht der Host selbst ab: Der Anbieter der Fähigkeit `trust-exemption` meldet den Wechsel, die Erweiterung ruft weder `exemptionChanged` noch `refresh`.
  - Prüfung: standard · Test: Ordner wählen, Ausnahme gilt ohne Neustart · manual
- [ ] Die 4 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `extension-development`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
