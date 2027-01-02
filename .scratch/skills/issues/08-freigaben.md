# 08: Freigaben im Bereich „Läuft ohne Rückfrage“

**What to build:** Der Editor zeigt alles, was ein Skill ohne Rückfrage ausführt, und setzt Freigaben für Claude Code als eigenen Schritt.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D4, D8, D9 · [ADR 0056](../../../docs/adr/0056-projekt-skills-bearbeiten.md)

## Abnahmekriterien

- [ ] Der Bereich zeigt Freigaben, Hooks und eingebettete Befehle; für die beiden letzten gibt es keine Hilfe zum Anlegen.
  - Prüfung: critical · Skill mit allen drei Arten · studio
- [ ] Minimap schlägt die engste Form vor; eine breite Freigabe verlangt eine zusätzliche Bestätigung.
  - Prüfung: critical · `Bash(npm test:*)`, `Bash`, `Bash(*)`, `Edit`, `Write` · studio
- [ ] Geänderte Freigaben speichert Minimap erst nach Vorschau und Bestätigung.
  - Prüfung: critical · hinzufügen, entfernen, abbrechen · studio
- [ ] Eine Freigabe steht nur in der Fassung des Agenten, für den sie gesetzt wurde.
  - Prüfung: review · Skill in beiden Ordnern · manual

## Comments
