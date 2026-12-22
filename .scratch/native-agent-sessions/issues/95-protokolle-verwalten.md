---
references: ["docs/harness-details.md","src/shared/harness/turns.ts"]
---

# 95: Speicherverbrauch und Aufbewahrung von Laufprotokollen steuern

**What to build:** Zeige die lokale Belegung je Projekt und Session. Erlaube zeitliche und größenbezogene Grenzen sowie das gezielte Löschen gespeicherter Diffs.

**Type:** task

**Status:** needs-triage

**Priorität:** P0

## Abnahmekriterien

- [ ] Vor der Bestätigung zeigt eine Vorschau betroffene Sessions, Zeiträume und freizugebenden Speicher. Abbrechen ändert nichts.
- [ ] Das Löschen einzelner Diffs erhält Chat, Kosten und übrige Züge. Eine spätere Sicherung oder ein Neustart holt die Diffs nicht zurück.
- [ ] Ein laufender Schreibvorgang, ein Fehler beim Speichern und eine inzwischen geänderte Auswahl sind durch Tests abgedeckt.

## Comments
