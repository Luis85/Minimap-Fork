# 11: Skill vom Workflow lösen

**What to build:** Ein aus einem Workflow erzeugter Skill lässt sich auf Klick in einen normalen Projekt-Skill verwandeln.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D10 · [ADR 0035](../../../docs/adr/0035-eigene-skill-ordner-fuer-workflows.md)

## Abnahmekriterien

- [ ] Der Editor bietet bei einem Workflow-Skill „Workflow öffnen“ und „Vom Workflow lösen …“.
  - Prüfung: standard · beide Wege · studio
- [ ] Lösen entfernt nach einer Bestätigung nur die Marker; der übrige Inhalt bleibt gleich.
  - Prüfung: critical · Vergleich vorher und nachher · manual
- [ ] Danach ändert eine neue Fassung des Workflows den Skill nicht mehr, und die Bibliothek der Workflows zeigt ihn nicht als „veraltet“.
  - Prüfung: critical · lösen, Workflow neu veröffentlichen · studio

## Comments
