---
stage: build
---

# 21: Freigaben pro PR, Paket und Ticket merken

**What to build:** Paket und PR teilen dieselbe Momentaufnahme. Einzelne Tickets lassen sich hinzufügen und abwählen.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Paket und PR teilen dieselbe Momentaufnahme. Einzelne Tickets lassen sich hinzufügen und abwählen.
- [ ] Markierungen überstehen Neustarts, verändern weder Ticketstatus noch GitHub und starten bei ausgeschaltetem Autopiloten nichts.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).

Der lokale Integrationslauf `npm run check` scheiterte in `pr-automation.test.ts` mit `TS2345: Type 'string' is not assignable to type 'EntryPath'`. Die Testdaten verwenden jetzt `entryPath`. Die Typprüfung in `npm run check:fast` bestand danach.

Electron hat die Einzelabwahl und die anschließende PR-Ansicht im Testprojekt geprüft.
