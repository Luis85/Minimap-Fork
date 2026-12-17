---
stage: build
---

# 51: M15 · Zugriffe und Widerruf zentral prüfen

**What to build:** Eine gemeinsame Prüfung für Abschnitt, Rolle, Empfänger, Zweck und Zeitpunkt bereitstellen.

**Type:** task

**Blocked by:** 46, 50

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Privat sperrt jede Weitergabe. Nur lesen sperrt Vorschläge. Vorschlagen ändert keinen Inhalt. Bearbeiten lässt eine bestehende Bestätigungspflicht intakt.
- [ ] Wiederöffnen nur bei gleicher Session, Instanz, Agent und Konto. Dauerrechte erlauben ausschließlich Lesen für den bestätigten Agenten und dasselbe Konto.
- [ ] Widerruf während einer offenen Vorschau wirkt vor der nächsten Aktion auch auf Meilensteine, Listen, Suche und Vergleiche. Eine alte Version stellt keine Rechte wieder her.
- [ ] Schreibziel und zusätzliche Quelle mit denselben Abschnittsrechten prüfen. Die Quelle bleibt schreibgeschützt. Einstellungen anderer Stände bleiben unverändert.

## Comments

Welle 1 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D03, D17, D19, D20, D21, D25, D28, D29](../specs/m15-entscheidungen.md) · Dachkriterien 39.22, 39.23, 39.24, 39.25, 39.50, 39.51, 39.52

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

Welle 0 · Die [Anbieterprüfung](../research/m15/46-anbieter.md) belegt keine Identität von Unteragenten oder externen Terminals allein über die native Kontobindung. Unklare Bindungen bleiben gesperrt. Wiederhergestellte Freigaben nicht ungeprüft aktivieren.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 3 (158151566 bis b46db9b0f), Prüfung am Ende. Die Route erteilt noch keine Dauerrechte, weil die Bindung keinen ausgewählten Agenten nachweist (Forschung 46). Suche, Vergleich, Meilensteine und Export sind nur über `check` belegt, ihre Tickets reichen `as` in die eigene Transaktion. `setSectionRight` ersetzt die ganze Zeile: 54 gibt `confirm` mit.
