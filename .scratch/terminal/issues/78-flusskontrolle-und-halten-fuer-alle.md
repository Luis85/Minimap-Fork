# 78: Flusskontrolle für alle Terminals, direkte Terminals halten

**What to build:** Die Quittung (`ack`) und die Flusskontrolle aus `output-flow.ts` gelten für jede Art; direkte Terminals bekommen beim Neuladen denselben Rohpuffer wie Shells.

**Type:** task

**Blocked by:** 73, 77

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0025](../../../docs/adr/0025-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Ein langsames Fenster bremst nur sein eigenes Terminal (Test mit falscher Uhr).
- [ ] Ein direktes Terminal zeigt nach dem Neuladen den letzten Bildschirm (Puffer `shell-replay.ts`, umbenannt in einen Puffer für Terminals).
- [ ] `claude attach` und Start-Terminal ohne Puffer, wie in ADR 0025.
- [ ] Leistungsvertrag `terminal-output.performance.test.ts` angepasst und begründet.

## Comments
