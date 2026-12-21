# 11: Eingebaute Entscheidung über Markierungen ausführen

**What to build:** Die Entscheidung über Kandidaten aus src/shared/studio/reanchor.ts wird als erste eingebaute Definition über das Register ausgeführt. Diagramm und Lauf lesen dieselbe Regel.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 08, 10

**Status:** needs-triage

## Abnahmekriterien

- [ ] Alle bisherigen Fälle einschließlich fehlendem Schlüssel, Mehrdeutigkeit, Bestätigung und Gruppenkollision behalten ihr Ergebnis. Die Anzeige verborgener Ziele bleibt korrekt.
  - Prüfung: critical · Alt- und Neuregel liefern in allen Referenzfällen denselben Zustand · manual
- [ ] 95 und 65 mit Schlüssel ergibt Zuordnung, 95 und 66 ergibt Mehrdeutigkeit. Änderungen am aktiven Graphen erreichen die echte Studio-Ansicht.
  - Prüfung: critical · Der Grenzfall 65 gegenüber 66 wechselt sichtbar das Ergebnis · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Bestehende Tests reanchor.test.ts und anchoring.node.test.ts plus Integrationsfall mit geänderter Fassung · manual

## Comments
