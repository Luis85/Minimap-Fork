# 82: extension-development: Werkzeuge als eigene Operationen, Entwicklungsordner als Einstellung

**What to build:** Die Werkzeuge „extensions“ werden Operationen, die die Erweiterung selbst zum Katalog beiträgt. Der Entwicklungsordner wird eine Einstellung, die Rechte trägt; den Wechsel beobachtet der Lader des Kerns selbst.

**Type:** task

**Blocked by:** agenten-zugriff/48, agenten-zugriff/41, 54, 55, app-rahmen/122, app-rahmen/140, 60, 61

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 88, 137, 161, 162, 165, 183, 193

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (5 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `extension-development`: `ports.extensionTools`, `extensionToolAnswers`, `userExtensions`, `extensionHost`, `extensionProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Der Titel nennt noch die Fähigkeit. Nach Befund 16 der ersten Prüfung hat `trust-exemption` nur zwei Abfragen (`src/shared/capabilities/trust-exemption.ts`); den Wechsel trägt deshalb die Einstellung (Frage 5 der Einordnung). Die Werkzeuge stehen unter `extensionDevelopment.*`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Die Fragen der Werkzeuge beantworten Handler von Operationen der Erweiterung; eine eigene Pipe und eigene Dateien für `--mcp-config` gibt es nicht mehr, die Werkzeuge erscheinen im Server `minimap`.
  - Prüfung: critical · Test: Aufruf über MCP gegen den Katalog; kein eigener Server im Zusammenbau · manual
- [ ] Der Entwicklungsordner ist eine Einstellung der Schicht, die Rechte trägt (E88, E165): Der Handler der Wahl setzt sie über `settings.set` mit dem Aufrufer `owner`, und der Lader des Kerns beobachtet sie und gleicht selbst ab. Die Erweiterung ruft weder `exemptionChanged` noch `refresh` und hält `extensionProfile` nicht; die Fähigkeit `trust-exemption` bekommt keinen Meldeweg. Die Einstellung gehört dem Lader des Kerns; die Fähigkeit `trust-exemption` entfällt (E193).
  - Prüfung: critical · Test: Ordner wählen, Ausnahme gilt ohne Neustart; Test: `settings.set` von einem `minimap-agent` wird abgewiesen · manual
- [ ] Die Grants der Werkzeuge (`grants()`, `grant(key, grant)`) fallen mit dem eigenen Server: Das Tor kennt den Aufrufer am Token.
  - Prüfung: standard · Suche nach `grant(` im Haupt-Teil ohne Treffer · manual
- [ ] Die 5 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `extension-development`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
