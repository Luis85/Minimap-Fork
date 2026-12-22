# 60: Entscheidungen mit aufgezeichneten Eingaben wiederholen

**What to build:** Speichere eine datensparsame Prüfspur mit Definition, Fakten, Parameterstand und Ergebnis. Die Wiedergabe verwendet die gespeicherte Grundlage ohne neue Messung.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 08, 16, 53

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Wiederholung derselben Spur liefert dieselbe Trefferzeile und dasselbe Ergebnis in zwei frischen Prozessen.
  - Prüfung: critical · Ein identischer Eingabestand in zwei Prozessen trifft dieselbe Zeile · manual
- [ ] Fehlende Operatorversion oder unvollständige Eingabe wird als nicht wiederholbar angezeigt. Keine stillen Ersatzwerte.
  - Prüfung: critical · Eine fehlende Operatorversion bricht vor der Auswertung ab · manual
- [ ] Keine Dateipfade, Seitentexte oder Agentenantworten im Export. Die Wiedergabe ruft weder Agent noch Prozess noch Schreibadapter auf.
  - Prüfung: review · Zählende Agenten- und Dateiadapter melden null Aufrufe · manual

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
