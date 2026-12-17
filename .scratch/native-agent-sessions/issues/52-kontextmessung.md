---
stage: build
---

# 52: M15 · Kontextmessung und Schwellen im Chat anzeigen

**What to build:** Das Kontext-Popover auch ohne angelegten Arbeitsstand nutzbar machen.

**Type:** task

**Blocked by:** 46

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Gemeldet, geschätzt, zuletzt bekannt und unbekannt mit Herkunft zeigen. Verbrauch, freie Kapazität und Prozent nur bei passenden Daten desselben Modells berechnen.
- [ ] Bei Modellwechsel alte Anzeige entwerten, nach Wiederanbindung letzten Wert kennzeichnen. Fehlende Messung bleibt unbekannt.
- [ ] Anweisungen, Skills, Dateien und Gespräch unterscheiden. Entfernen ändert nur den ungesendeten Entwurf. Keine Aussage über Abrechnung aus der Belegung ableiten.
- [ ] Hinweise bei 70, 85 und 95 Prozent sowie geänderte Grenzen testen. Kein automatischer Auftrag, keine Sperre anhand einer Schätzung. Tastatur und schmales Feld bei beiden Kernanbietern prüfen.

## Comments

Welle 1 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D40, D41](../specs/m15-entscheidungen.md) · Dachkriterien 37.02, 37.03, 37.04

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

Welle 0 · Die [Messwege](../research/m15/46-anbieter.md) liefern bei Claude direkte und abgeleitete Werte. Die Herkunft bis zur Anzeige erhalten. Nach Verdichtung ist eine leere Messung unbekannt.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 1 (ca24a69b8, 451e2186b), Prüfung am Ende. Kein Anbieter liefert heute eine Aufteilung nach Anweisungen, Skills, Dateien und Gespräch; sie steht als „Unbekannt“. Schmales Eingabefeld und echter Anbieterbetrieb nur per Live-Prüfung oder E2E belegbar. Ein älterer Build liest die neue Messform als beschädigt.
