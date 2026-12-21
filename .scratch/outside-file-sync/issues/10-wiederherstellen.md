---
stage: build
---

# 10: Import fortsetzen oder rückgängig machen

**What to build:** Unterbrochene Läufe erkennen und abgeschlossene Änderungen dateiweise zurücknehmen.

**Type:** task

**Blocked by:** 09

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Tests simulieren Abbruch und Neustart vor und nach dem Dateiersatz. Fortsetzen prüft die Quelle neu und kopiert fertige Dateien nicht doppelt.
- [ ] Rückgängig entfernt nur unveränderte Neuzugänge und stellt überschriebene Dateien aus der passenden Sicherung wieder her. Fremde Dateien und spätere Bearbeitungen bleiben erhalten.
- [ ] Abgelaufene Sicherungen, fehlende Quellen und teilweise Wiederherstellung sind im Bericht erkennbar. Wiederholtes Rückgängigmachen verursacht keinen weiteren Verlust.

## Comments

21.12.2026 · Welle 7. Gebaut in 6ed900a1a, dc7c541a1, 904d5a912. Gemeinsame Prüfung in [Ticket 12](12-importreise.md#comments).
