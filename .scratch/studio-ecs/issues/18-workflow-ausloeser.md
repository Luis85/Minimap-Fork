# 18: Workflow-Auslöser und Wartepunkte

**What to build:** Startbedingungen und wartende Aufgaben nutzen den Ereigniskatalog. Bedingungen werden auf einer freigegebenen Definition ausgewertet.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 05, 17

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ticket-, Datei-, Git-, Zeit- und Abschlussauslöser bleiben bis zur lokalen Freigabe aus. Ein Zyklus erzeugt keine Startkaskade.
  - Prüfung: critical · Öffnen und Wiedergabe erzeugen keinen Lauf · manual
- [ ] Eine passende Antwort führt einen wartenden Zweig genau einmal fort. Unabhängige Zweige bleiben ausführbar. Ein verpasster Zeitpunkt folgt der gewählten Nachholregel.
  - Prüfung: critical · Eine zweite Antwort bleibt ohne Wirkung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Test mit Ereignisduplikat, verpasstem Termin, Neustart und entzogenem Recht · manual

## Comments
