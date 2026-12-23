---
stage: build
---
# 78: Agent schlägt einen Autopiloten vor

**What to build:** Ein Agent liest den Ereigniskatalog und legt einen vollständigen Autopiloten als Vorschlag an.

**Type:** task

**Blocked by:** 76

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Der Agent kann Ereignisse, Vorlagen und Autopiloten lesen und einen Vorschlag anlegen, ändern und zurückziehen.
  - Prüfung: standard · Katalogtest · manual
- [ ] Es gibt keine Operation zum Einschalten oder zum Erweitern von Rechten.
  - Prüfung: review · Katalogtest · manual
- [ ] Der Vorschlag zeigt in der Ansicht den Namen des Agenten und wirkt erst nach „Einschalten“.
  - Prüfung: standard · Komponententest · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.

24.12.2026 · Gebaut: vier Operationen `autopilots.*`, Vorschlag in der Ansicht mit „Prüfen“ und „Verwerfen“, eingeschaltet wird nur im Dialog. Offen: CI, Blick in der echten App und mit einem echten Agenten, Review.
