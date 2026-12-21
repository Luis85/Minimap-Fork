---
stage: build
---

# 17: Workflow-Varianten und Veröffentlichung

**What to build:** Eine ECS-Änderung erzeugt einen bearbeitbaren Workflow-Entwurf mit Vergleich, Validierung und expliziter Veröffentlichung.

**Type:** task

**Plan:** [Entscheidungen D4, D7, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 16

**Status:** ready-for-agent

## Umsetzungsschnitt

Die bestehende Veröffentlichung unter src/main/workflows nutzen. Ein Klick zum Öffnen ist rein lesend. Hinzufügen braucht eine eigene Aktion. Bei Freigabe den validierten Stand und die Teilprozessfassungen binden. Fehlgeschlagene Validierung lässt den Entwurf erhalten.

## Abnahmekriterien

- [ ] Ein ungültiger Entwurf darf gespeichert werden, aber kein regulärer Lauf startet daraus. Veröffentlichen bindet Teilprozesse und Eingabeschemata fest.
  - Prüfung: critical · Ein regulärer Start der ungültigen Variante wird abgewiesen · manual
- [ ] „Öffnen“ bewahrt das Modell. Hinzufügen und Übernehmen sind eigene rücknehmbare Aktionen mit Vorschau. Ein älterer Lauf behält seinen Stand.
  - Prüfung: critical · Die alte Ausführung behält ihre Bindung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Integration mit ungültiger Kante, alter Bindung, Variantenwechsel und veralteter Ausgangsfassung · manual

## Comments

21.12.2026 · c8a248b1c · Entwürfe, Vergleich und explizite Veröffentlichung verwenden die Workflow-Schnittstelle. Ein ungespeicherter Entwurf wird beim Verlassen des Produktmodells berücksichtigt.

21.12.2026 · Übergabe an den Autopilot. Fassungsvergleich und Validierung sind definiert.
