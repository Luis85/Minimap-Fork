# 54: Produktdefinitionen als typisierte Revisionen lesen

**What to build:** Erweitere den Leser in shared/studio/product-model.ts um einzeln adressierbare, typisierte Definitionen. Migriere bisherige Textfelder beim expliziten Speichern mit Versionsvergleich.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 04, 52

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Für eine bestehende Fassung liefern alter und neuer Leser identische Objekte, Verweise und Reihenfolge. Öffnen ändert keine Datei.
  - Prüfung: critical · Altbestand laden und vor und nach dem Lesen bytegleich vergleichen · manual
- [ ] Unbekannte Definitionen bleiben unverändert erhalten und nicht ausführbar. Fehler einer Definition sperren nur deren abhängige Schritte.
  - Prüfung: critical · Eine unbekannte Komponente übersteht den Speichervorgang einer anderen · manual
- [ ] Eine konkurrierende Speicherung erzeugt einen Konflikt. Die bisherige Revision bleibt wiederherstellbar.
  - Prüfung: review · Zwei Änderungen derselben Basis ergeben einen Erfolg und einen Konflikt · manual

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
