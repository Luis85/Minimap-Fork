---
stage: build
---

# 49: Geordnete Entscheidungstabellen prüfen und ausführen

**What to build:** Eine kleine, geschlossene Regelsprache in src/shared/studio/decision-table.ts prüft Fremddaten und bindet Parameter einmal. Für ein Ergebnis und seine Erklärung gilt derselbe Durchlauf.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ungültige Fakten, Operatoren, Parameter, Ergebnisnamen, doppelte IDs und fehlender Rückfall ergeben invalid-definition.
  - Prüfung: critical · Eine zweite Zeile mit gleicher ID scheitert vor dem ersten Vergleich · manual
- [ ] Die erste passende Zeile gewinnt. Ein späterer Treffer ändert weder Ergebnis noch Spur. Ohne Treffer gilt der explizite Rückfall.
  - Prüfung: critical · Eine künstlich vorgezogene passende Zeile gewinnt und unterdrückt spätere Treffer · manual
- [ ] Nachträgliches Ändern der Eingabedaten ändert den kompilierten Plan nicht. Zwei Ausführungen liefern dieselbe Spur ohne Uhr, Zufall oder I/O.
  - Prüfung: review · Mutation der Quelltabelle ändert den bereits gebundenen Plan nicht · manual

## Comments

22.12.2026 · In #292 begonnen. Prüfung am gemeinsamen Stand.
