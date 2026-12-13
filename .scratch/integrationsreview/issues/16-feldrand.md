# 16: Äußeres Ablageziel auf macOS zuverlässig prüfen

**What to build:** Koordinaten, Fokus, sichtbare Ziele und Layoutwechsel während der Geste aufzeichnen und den nachgewiesenen Auslöser korrigieren.

**Type:** research

**Status:** needs-triage

[IR-16](../specs/befunde.md) · P1 · Fenster und QA · Fehler im Prüflauf · 1–2 PT · Sicherheit hoch für Ausfall · Vor Merge ja

## Auswirkung

Die Abnahme für das Verschieben an den äußeren Feldrand scheitert unter macOS.

## Ziel

Koordinaten, Fokus, sichtbare Ziele und Layoutwechsel während der Geste aufzeichnen und den nachgewiesenen Auslöser korrigieren.

## Schritte zum Nachstellen

Job 151239593837 erreicht outer-right nicht. Den Drag im selben Fenstermaß mit und ohne vorherige Fälle wiederholen.

tests/e2e/fake/14b-felder-teilen-und-vergroessern.e2e.mjs:195 ff. Der lokale Windows-Fall 89 bestand. Ob Test oder App aussetzt, ist offen.

## Abnahmekriterien

- [ ] Rechts und unten sind Ziele vor dem Loslassen sichtbar. Die resultierende Teilung reicht über die gesamte Gegenachse.
- [ ] Zehn Wiederholungen unter macOS und der vollständige Abschnitt bestehen ohne aufgeweichte Erwartung. Windows bleibt grün.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
