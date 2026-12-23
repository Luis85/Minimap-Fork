# 76: Ansicht „Autopiloten“

**What to build:** Eine Liste zeigt jeden Autopiloten mit Auslöser, Zustand als Wort, laufendem Pull Request und Schalter.

**Type:** task

**Blocked by:** 71, 75

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Vom leeren Zustand ist eine Vorlage mit zwei Klicks eingeschaltet; der Dialog zeigt vorher Bedingungen und Rechte.
  - Prüfung: standard · E2E-Journey · manual
- [ ] Zwei Autopiloten laufen unabhängig nebeneinander; ein Schalter ändert nur den eigenen.
  - Prüfung: standard · Komponententest · manual
- [ ] Geänderte Fassung oder mehr Rechte schalten aus, bis ein Mensch zustimmt.
  - Prüfung: review · Unit-Test · manual
- [ ] Die Ansicht entspricht dem abgenommenen Entwurf.
  - Prüfung: review · Bildvergleich · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.
