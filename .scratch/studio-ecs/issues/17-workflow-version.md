# 17: Workflow-Varianten und Veröffentlichung

**What to build:** Eine ECS-Änderung erzeugt einen bearbeitbaren Workflow-Entwurf mit Vergleich, Validierung und expliziter Veröffentlichung.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 16

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein ungültiger Entwurf darf gespeichert werden, aber kein regulärer Lauf startet daraus. Veröffentlichen bindet Teilprozesse und Eingabeschemata fest.
  - Prüfung: critical · Ein regulärer Start der ungültigen Variante wird abgewiesen · manual
- [ ] „Öffnen“ bewahrt das Modell. Hinzufügen und Übernehmen sind eigene rücknehmbare Aktionen mit Vorschau. Ein älterer Lauf behält seinen Stand.
  - Prüfung: critical · Die alte Ausführung behält ihre Bindung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Integration mit ungültiger Kante, alter Bindung, Variantenwechsel und veralteter Ausgangsfassung · manual

## Comments
