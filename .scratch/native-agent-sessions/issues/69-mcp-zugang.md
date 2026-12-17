# 69: M15 · Optionalen lokalen MCP-Zugang begrenzen

**What to build:** Terminal-Agenten mit überprüfbarer Identität ausdrücklich an den gemeinsamen Dienst anbinden.

**Type:** task

**Blocked by:** 66

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ohne Aktivierung kein Zugriff und keine Änderung externer Konfiguration. Unklare Identität führt zur kontrollierten Textübergabe.
- [ ] Zweites Terminal erbt keine Bindung. Nach Widerruf scheitert der nächste Zugriff auch auf feste und historische Fassungen.
- [ ] Native Werkzeuge und MCP liefern bei gleichen Rechten identische zulässige Ergebnisse für Listen, Lesen, Historie, Vorschläge und Konflikte. Kein direkter Speicherzugriff.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D18, D19, D25, D28, D29](../specs/m15-entscheidungen.md) · Dachkriterien 39.47, 39.48

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).
