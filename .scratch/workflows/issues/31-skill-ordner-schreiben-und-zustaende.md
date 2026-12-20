# 31: Skill-Ordner schreiben, Zustände und Entfernen

**What to build:** Der Hauptprozess liest den Zustand jedes Ziels (`.claude/skills/<name>/`, `.agents/skills/<name>/`), schreibt nach bestätigtem Diff und entfernt nur Ordner mit Marker, nach ADR 0035.

**Type:** task

**Blocked by:** 29, 30

**Status:** ready-for-agent

[Plan](../specs/workflows-als-skills.md) · S1, S4, S5, S12, S16 · ADR 0035 · Einstieg `src/main/workflows/skills/`, Dateizugriff über `src/main/ports/environment-files.ts`, Vertrag in `src/shared/contract/workflows.ts`

## Abnahmekriterien

- [ ] Der Zustand je Ziel ist einer von *nicht eingerichtet*, *aktuell*, *veraltet*, *abweichend*, abgeleitet aus Marker, veröffentlichter Fassung und Fingerabdruck; ein Ordner ohne Marker gilt als fremd und wird nie geschrieben.
  - Prüfung: review · jeder Zustand mit Fake-Dateien; fremder Ordner gleichen Namens ergibt einen eigenen Grund · manual
- [ ] Schreiben geht nur mit dem gezeigten Diff: Hat sich eine Datei seitdem geändert, kommt `file-changed` und nichts wird geschrieben; *abweichend* wird nur nach ausdrücklicher Bestätigung ersetzt.
  - Prüfung: critical · Datei zwischen Diff und Bestätigung ändern, nichts wird geschrieben; Mensch bestätigt den Ablauf in der App · manual
- [ ] Beide Ziele sind echte Kopien ohne Symlink und werden einzeln geschrieben; ein Fehler in einem Ziel lässt das andere unverändert oder vollständig, nie halb.
  - Prüfung: review · Fehler beim zweiten Ziel simulieren · manual
- [ ] Außerhalb der eigenen Ordner bleibt jede Datei Byte für Byte gleich; Minimap schreibt nie beim Öffnen, beim Start oder bei einer Veröffentlichung.
  - Prüfung: critical · Prüfsummen aller übrigen Dateien unter `.claude/` und `.agents/` vor und nach dem Schreiben gleich; Mensch prüft · manual
- [ ] Entfernen löscht nur Ordner mit Marker, in jedem gewählten Ziel; leere Elternordner bleiben.
  - Prüfung: standard · Ordner mit und ohne Marker nebeneinander · manual
- [ ] Ist der Workflow umbenannt, bleibt der Name des Skills; der Zustand ist *abweichend* mit Grund `renamed`, und Umbenennen des Ordners geschieht nur auf Bestätigung.
  - Prüfung: standard · Umbenennung, dann Zustand und Umbenennen nach Klick · manual

## Comments
