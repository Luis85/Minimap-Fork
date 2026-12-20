---
stage: build
---

# 31: Skill-Ordner schreiben, Zustände und Entfernen

**What to build:** Der Hauptprozess liest den Zustand jedes Ziels (`.claude/skills/<name>/`, `.agents/skills/<name>/`), schreibt nach bestätigtem Diff und entfernt nur Ordner mit Marker, nach ADR 0035.

**Type:** task

**Blocked by:** 29, 30

**Status:** ready-for-agent

Plan: [workflows-als-skills](../specs/workflows-als-skills.md) · S1, S4, S5, S12, S16 · ADR 0035 · Einstieg `src/main/workflows/skills/`, Dateizugriff über `src/main/ports/environment-files.ts`, Vertrag in `src/shared/contract/workflows.ts`

## Abnahmekriterien

- [ ] Der Zustand je Ziel ist einer von *nicht eingerichtet*, *aktuell*, *veraltet*, *abweichend*, abgeleitet aus Marker, veröffentlichter Fassung und Fingerabdruck; ein Ordner ohne Marker gilt als fremd und wird nie geschrieben.
  - Prüfung: review · jeder Zustand mit Fake-Dateien; fremder Ordner gleichen Namens ergibt einen eigenen Grund · manual
- [ ] Schreiben geht nur mit dem gezeigten Diff: Hat sich eine Datei seitdem geändert, kommt `file-changed` und nichts wird geschrieben; *abweichend* wird nur nach ausdrücklicher Bestätigung ersetzt.
  - Prüfung: review · Datei zwischen Diff und Bestätigung ändern, nichts wird geschrieben · manual
- [ ] Beide Ziele sind echte Kopien ohne Symlink und werden einzeln geschrieben; ein Fehler in einem Ziel lässt das andere unverändert oder vollständig, nie halb.
  - Prüfung: review · Fehler beim zweiten Ziel simulieren · manual
- [ ] Außerhalb der eigenen Ordner bleibt jede Datei Byte für Byte gleich; Minimap schreibt nie beim Öffnen, beim Start oder bei einer Veröffentlichung.
  - Prüfung: review · Prüfsummen aller übrigen Dateien unter `.claude/` und `.agents/` vor und nach dem Schreiben gleich · manual
- [ ] Entfernen löscht nur Ordner mit Marker, in jedem gewählten Ziel; leere Elternordner bleiben.
  - Prüfung: standard · Ordner mit und ohne Marker nebeneinander · manual
- [ ] Ist der Workflow umbenannt, bleibt der Name des Skills; der Zustand ist *abweichend* mit Grund `renamed`, und Umbenennen des Ordners geschieht nur auf Bestätigung.
  - Prüfung: standard · Umbenennung, dann Zustand und Umbenennen nach Klick · manual

## Comments

20.12.2026 · Gebaut in Welle 3 (`4dced1be5` … `4d523abb8`), Prüfung am Ende. `outdated` heißt: Markerfassung weicht von der angefragten Fassung ab; der Dialog (32) übergibt die neueste veröffentlichte Fassung und immer die Sprache. Ein Ordner mit Binärdatei oder Link gilt als fremd. Ohne gültige Fassung liefert der Zustand `not-published` mit `removable`.

20.12.2026 · Manuelle Prüfung (Person, Prüftiefe critical): in der App eine Skill-Datei zwischen Diff und Bestätigung ändern und sehen, dass nichts geschrieben wird; danach prüfen, dass unter `.claude/` und `.agents/` nur die eigenen Ordner neu sind.

20.12.2026 · Übergabe an den Autopilot.
