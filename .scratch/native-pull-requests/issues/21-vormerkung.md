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
