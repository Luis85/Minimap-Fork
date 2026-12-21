---
stage: build
---

# 08: Diskussion und Freigabe an den Prüfstand binden

**What to build:** Allgemeine und zeilenbezogene Diskussionen, Antworten und menschliche Entscheidungen speichern.

**Type:** task

**Blocked by:** 07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Q112 · Auf schmaler Fläche stehen Prüfschritt, Ergebnis und Aktion vor dem offenen Composer. Nach einer Korrektur erhält der neue Prüfstatus den Fokus. Tab erreicht die nächste Aktion.

- [ ] Produkt-, Design- und Codereview teilen einen Prüfstand. Übersprungene Schritte bleiben offen. Nachweise zeigen Commit und Herkunft.
- [ ] Geführt prüfen zeigt im PR-Detail Erwartung, Ergebnis, Nachweis und nach einer Korrektur die Änderung seit der letzten Prüfung.
- [ ] Eine Zeilennotiz bleibt nach einer Verschiebung am ursprünglichen Diff auffindbar. Blockierende Diskussionen können beantwortet und erledigt werden.
- [ ] Ein neuer Quellcommit entwertet die Freigabe. Eine geänderte Zielspitze verlangt eine erneute Integrationsprüfung.
- [ ] Ein Agent kann Befunde melden. Ein geändertes Statusfeld allein autorisiert keinen Merge.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 65–72.

2026-12-21 · Welle 2 · c376e7d0f · Geführte Prüfung, lokale Befunde, Diff-Ausschnitte und Antworten. Der Vergleich bleibt als ausgewählter Ausschnitt mit Commitbezug erhalten. Das Ergebnis nach einer Korrektur ist erneut zu prüfen. [Prüfstand von PR 112](../specs/pruefung.md).
