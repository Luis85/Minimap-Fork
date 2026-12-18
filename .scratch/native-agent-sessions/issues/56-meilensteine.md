---
stage: build
---

# 56: M15 · Versionen vergleichen und wiederherstellen

**What to build:** Historie, benannte Meilensteine und selektive Wiederherstellung bereitstellen.

**Type:** task

**Blocked by:** 55

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Zwei beliebige Fassungen samt Urheber und Zeitpunkt vergleichen. Einen Meilenstein nach weiteren Änderungen und Neustart wiederfinden.
- [ ] Nur Tests aus V3 über V4 wiederherstellen. V5 behält alle anderen Inhalte von V4. Gesamtwiederherstellung erzeugt ebenfalls eine neue Fassung.
- [ ] Aktuelle Freigaben gelten bei Vergleich und Wiederherstellung. Gleichzeitig geänderte Einträge durchlaufen die Konfliktprüfung.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D13, D25](../specs/m15-entscheidungen.md) · Dachkriterien 39.30, 39.31

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 6 (81acda016, 88ba69bc2, 0aae36246), Prüfung am Ende. Wiederherstellen läuft als normale Änderung mit Basis und Vorgangs-ID. In der Route ist es dem Nutzer vorbehalten. Klickweg und Neustart der App sind nur per E2E belegbar.
