# 42: Vollständigkeit der vier Zugänge sichern

**What to build:** Studio, Erweiterungs-Host, CLI und MCP durchlaufen dieselben fachlichen Szenarien einschließlich Eintragsindex, Varianten, Registrierungen und Simulation.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 34, 35, 38, 39, 41

**Status:** needs-triage

## Abnahmekriterien

- [ ] Für dieselbe Identität und Ausgangslage sind Werte, Ereignisse und Fehlergründe gleich. Abweichende Freigaben werden getrennt geprüft.
  - Prüfung: critical · Identische Eingabe führt zu demselben Ergebnis oder Fehlergrund · manual
- [ ] Die CI erkennt neue Operationen ohne Adapter oder negative Vertragsprüfung. Wiederholung eines Auftrags nach Verbindungsverlust erzeugt keine Doppelwirkung.
  - Prüfung: critical · Nach Verbindungsabbruch entsteht keine zweite Wirkung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Matrix über alle Operationen mit fehlender Berechtigung, veralteter Revision und unbekannter Fassung · manual

## Comments
