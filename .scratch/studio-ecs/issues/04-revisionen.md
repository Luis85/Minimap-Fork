# 04: Änderungen und Varianten speichern

**What to build:** Ein Bearbeitungsbefehl trägt die erwartete Revision. Zusammenhängende Änderungen ergeben eine neue Fassung mit Herkunft und nachvollziehbarem Unterschied.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Zwei parallele Änderungen auf derselben Basis liefern einmal Erfolg und einmal Konflikt mit Vergleich. Ein unvollständiger Schreibvorgang beschädigt die Ausgangsfassung nicht.
  - Prüfung: critical · Die zweite Änderung liefert den Konflikt mit beiden Ständen · manual
- [ ] Rückgängig und Wiederholen stellen Knoten, Verbindungen und Auswahl wieder her. Eine erneute Bearbeitung nach Rücknahme bildet einen eigenen Zweig.
  - Prüfung: critical · Rücknahme stellt die ursprünglichen IDs wieder her · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Speichertest mit zwei Schreibern, Fehler vor Abschluss und Neustart · manual

## Comments
