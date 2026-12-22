# 64: Änderungskosten mit einer zweiten Entscheidung prüfen

**What to build:** Füge eine zweite reine Entscheidung als Testdefinition hinzu. Messe die Zahl der notwendigen Änderungen am Auswerter, an den fachfremden Modulen und an der Darstellung.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 51, 53, 55

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine neue Zeile eines vorhandenen Typs verlangt nur geänderte Definitionsdaten und einen Prüffall.
  - Prüfung: critical · Der Änderungsvergleich enthält keine Anpassung des Auswerters · manual
- [ ] Die zweite Testdefinition lässt sich ohne neue Verzweigung im Auswerter prüfen und wieder entfernen.
  - Prüfung: critical · Entfernen der zweiten Definition lässt die erste vollständig ausführbar · manual
- [ ] Ein Architekturtest meldet einen zweiten Entscheidungspfad oder direkte Zugriffe auf Uhr und Seiteneffekte im Auswerter.
  - Prüfung: review · Eine Testmutation mit direkter Uhrabfrage scheitert im Architekturtest · manual

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
