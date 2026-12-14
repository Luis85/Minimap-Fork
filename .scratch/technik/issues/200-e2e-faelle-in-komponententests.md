# 200: Reine Oberflächenfälle aus der E2E in Komponententests

**What to build:** Fälle der ersten E2E-Stufe, die nur Darstellung oder Zustände der Oberfläche prüfen, laufen als Komponenten- oder Store-Test unter `tests/unit/`. E2E behält je Weg einen Durchstich.

**Type:** task

**Status:** needs-triage

## Kontext

Messung und Kandidaten: [e2e-messung.md](../research/e2e-messung.md). Kandidaten nach Laufzeit: `14e-felder-per-tastatur` (10 Fälle, 13 s), `14b-felder-teilen-und-vergroessern` (9 Fälle, 15 s), der Menüteil von `22b-session-baum-menue`, der Zählerfilter von `05c-raster-zwanzig-kacheln`.

## Abnahmekriterien

- [ ] Je Kandidat entschieden: verschieben, kürzen oder bleiben, mit Grund.
- [ ] Verschobene Fälle prüfen dasselbe im Komponententest und sind in der E2E entfernt.
- [ ] Laufzeit der ersten Stufe vorher und nachher gemessen (`scripts/measure/e2e-timings.mjs`).

## Comments
