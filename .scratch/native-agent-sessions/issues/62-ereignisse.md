# 62: M15 · Technische Ereignisse eindeutig zuordnen

**What to build:** Verfügbare Ereignisse ohne Modellauftrag dem ursprünglichen Arbeitsstand zuordnen.

**Type:** task

**Blocked by:** 61

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Aufgabenabschluss, Tests beider Ausgänge, Dateien, Blocker, Commits, Merge, CI, Ticketstatus und Sessionbindungen mit Herkunft und Zeitpunkt prüfen. Unbekannte Ergebnisse nicht erfinden.
- [ ] Doppelte und verspätete Meldungen nach Wechsel von A nach B wirken höchstens einmal auf A. Bei Pause nur vormerken, bei Rückkehr Übernahme oder Verwerfen anbieten.
- [ ] Manuelle Prüfung, Sessionwechsel und Verdichtung verwenden dieselben Regeln. Gewöhnliche Antworten starten keinen weiteren Modellaufruf. Kein neuer CI-Abfragedienst.
- [ ] Merge und Featureabschluss nennen Anlass sowie offene Bezüge. Nur Abschließen ändert den Zustand. Weiterarbeiten oder Später stellt dieselbe Frage ohne neuen Anlass nicht erneut.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D08, D09, D11, D30, D32, D35](../specs/m15-entscheidungen.md) · Dachkriterien 39.16, 39.26, 39.27, 39.40

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).
