---
references: ["docs/harness-details.md","src/shared/harness/turns.ts"]
---

# 98: Vertrauliche Dateien von der Diff-Aufbewahrung ausnehmen

**What to build:** Ergänze die Maskierung bekannter Schlüsselformate um Ausschlüsse vor dem Schreiben lokaler Diffs.

**Type:** task

**Status:** needs-triage

**Priorität:** P0

## Abnahmekriterien

- [ ] Eine Vorschau zeigt, welche Regeln für Projekt und Pfad gelten. Globale Ausschlüsse greifen auch bei aktivierter Aufbewahrung.
- [ ] Bei ausgeschlossenen Dateien gelangen weder Inhalt noch sensible Pfade in das zusätzliche Diff-Protokoll. Die Ansicht erklärt die Lücke.
- [ ] Tests für Umbenennungen, Windows-Pfade und geänderte Regeln prüfen neue Aufzeichnungen sowie den Umgang mit vorhandenen Daten.

## Comments
