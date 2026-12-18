# 11: Einrichtung in `.gemini/settings.json`

**What to build:** Die Einrichtung aus 08 auch für Gemini CLI: eigene Einträge `minimap-extensions` und `minimap-inbox` unter `mcpServers` in `.gemini/settings.json` mit `httpUrl` und `headers`, nach Diff und Bestätigung, mit denselben drei Zuständen.

**Type:** task

**Blocked by:** 08

**Status:** needs-triage — Erweiterung von Variablen bei Gemini CLI vor dem Bau prüfen

Plan: [spec.md](../spec.md), Q11, Q13, Q17. [ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Abnahmekriterien

- [ ] Der Eintrag nutzt `httpUrl` (Streamable HTTP) und `headers` mit `Authorization: Bearer …` und `X-Minimap-Folder`, über Variablen so, wie Gemini CLI sie erweitert (Belege unter `## Comments`). Kein Token, kein Pfad.
  - Prüfung: critical · Unit-Test des erzeugten Eintrags; Review gegen die Doku von Gemini CLI · manual
- [ ] Zustände *nicht eingerichtet*, *eingerichtet*, *abweichend*; Diff vor dem Schreiben; nie still überschreiben (`entry-modified`); geänderte Datei nach dem Diff (`file-changed`); ungültiges JSON (`file-invalid`).
  - Prüfung: critical · Unit-Tests wie in 08 · manual
- [ ] Der Rest der Datei bleibt Byte für Byte, auch andere Einstellungen von Gemini CLI.
  - Prüfung: critical · Unit-Test mit fremden Schlüsseln und Servern · manual

## Comments

- 2026-12-18, Grilling: Welche Schreibweise von Variablen Gemini CLI in `httpUrl` und `headers` erweitert und ob eine Vorgabe (`:-47615`) geht, ist nicht belegt. Vor dem Bau klären; deshalb `needs-triage`.
