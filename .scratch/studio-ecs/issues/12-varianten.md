# 12: Kopien vergleichen und lokal aktivieren

**What to build:** Eine eigene Variante behält die Herkunft des Originals. Ein Vergleich zeigt beide Ergebnisse je Testfall und die veränderten Knoten. Aktivierung gilt je Umgebung.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 11

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine Kopie mit Mindestabstand 32 ergibt bei 95 und 64 Mehrdeutigkeit. Das Original und eine zweite Umgebung bleiben unverändert.
  - Prüfung: critical · Der Vergleich zeigt genau den geänderten Ergebnisweg · studio
- [ ] Nach Neustart wirkt genau eine Fassung. Rückkehr zum Standard bewahrt die Kopie und frühere Entscheidungen. Inkompatible Updates zeigen einen Dreiervergleich.
  - Prüfung: critical · Der Standard kehrt zurück und die Kopie bleibt separat abrufbar · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Vier Aufrufe vor Änderung, nach Aktivierung, nach Neustart und nach Rückkehr zum Standard · studio

## Comments
