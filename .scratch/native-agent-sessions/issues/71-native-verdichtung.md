---
stage: build
---

# 71: M15 · Native Verdichtung steuern und protokollieren

**What to build:** Beobachtung, Auftrag und Abschluss getrennt behandeln und je Anbieter nachweisen.

**Type:** task

**Blocked by:** 70

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ohne gesicherte Auslösefähigkeit steht die bestätigte Fortsetzung bereit. Laufende Arbeit, offene Entscheidung und Beobachterrolle sperren den nativen Auftrag.
- [ ] Manuell gestartete und vom Anbieter gemeldete Verdichtungen eindeutig zuordnen. Doppelte Abschlussmeldung, Abbruch und Verbindungsabbruch lösen keinen zweiten Auftrag aus.
- [ ] Bisherigen Arbeitsstand nach seinen Rechten prüfen. Keine Zusammenfassung ersetzt ihn. Lokaler Verlauf, Zeitpunkt, Herkunft und verfügbare Vorher- und Nachherwerte überstehen Neustart.
- [ ] Fehlende Folgemessung ist unbekannt. Für jede zugesagte Kombination echte autorisierte Nachweise oder dokumentierte offene Lücke vorlegen.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D08, D09, D18, D40, D41](../specs/m15-entscheidungen.md) · Dachkriterien 38.01, 38.03, 38.04, 38.05

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 10 (a083aa173 bis 96c783b3b, Merge c74c227d0), Prüfung am Ende. Drei getrennte Fähigkeiten; kein echter Anbieter meldet Beauftragen oder Abschluss, Beobachten ist bei Claude und Codex unbestätigt – im echten Betrieb zeigt der Block „Native Verdichtung nicht verfügbar“, weiter über 70. Protokoll im nativen Sessionbestand. Belege je Anbieter in `research/m15/46-anbieter.md`. Offen: wann ein unklares Ergebnis nicht mehr sperrt; Doppelerkennung heuristisch.
