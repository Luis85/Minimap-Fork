---
stage: build
---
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

23.12.2026 · Gebaut (63d6123cf bis zu diesem Commit), Prüfung am Ende. Reiter, Dialog, Ereigniswahl mit Labels aus `.minimap/pr-labels.json`, Einschalten und Ausschalten in der laufenden App durchgespielt; E2E-Job 14 mit 5 von 5 Fällen grün. Ein erster Lauf scheiterte bei „Ablauf als Skill speichern“ am Start von Electron (30 s, unter Last), die Wiederholung ohne Last nicht. Offen: Vorlagen kommen mit 77, „Fertig, wenn“ mit 73, „Gleichzeitig“ mit 74; Vergleich mit dem Entwurf bei 1280 und 1030 px am Ende.
