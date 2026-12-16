# 77: Ein Vertrag `terminal.*` mit `TerminalId` für alle Arten

**What to build:** Führt die Marke `TerminalId` und `kind` ein und legt `shell.*` in `terminal.*` zusammen: ein `write`, `resize`, `ack`, `data`, `exit`, `close`; Einträge nur für Sessions oder nur für Shells bleiben eigene Einträge über dieselbe Kennung.

**Type:** task

**Blocked by:** 76

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] `TerminalId` in `src/shared/brands.ts` mit Schema; vergeben nur vom Kern.
- [ ] Die alten Kanäle `shell.write`, `shell.resize`, `shell.ack`, `shell.data`, `shell.exit`, `shell.close` sind entfernt; die Oberfläche nutzt nur `terminal.*`.
- [ ] `checkOutgoing` und Fake-API decken die neuen Einträge; E2E-Kern grün.
- [ ] `docs/architecture.md` und Glossar (*Terminal-Kennung*) nachgeführt.

## Comments

Risiko: breiter Umbau in Oberfläche und Routen; in einem Zug je Seite (erst Hauptprozess mit beiden Kanälen, dann Oberfläche, dann alte Kanäle entfernen).
