# 75: Ereignis mit Namen und Auswahllisten wählen

**What to build:** Autopilot-Dialog und Workflow-Editor nutzen dieselbe Ereigniswahl mit Gruppen, Suche und Auswahllisten für die Filter.

**Type:** task

**Blocked by:** 70

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Jedes auswählbare Ereignis hat einen Namen in de und en; ein Ereignis ohne Namen lässt einen Test scheitern.
  - Prüfung: standard · Unit-Test · manual
- [ ] Felder mit festen Werten sind Auswahllisten, Labels und Spalten kommen aus dem Projekt.
  - Prüfung: standard · Komponententest · manual
- [ ] Die Wahl geht vollständig mit der Tastatur.
  - Prüfung: standard · Komponententest · manual
- [ ] Vorhandene Auslöser und Warteknoten behalten ihre Werte.
  - Prüfung: standard · Komponententest · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.
