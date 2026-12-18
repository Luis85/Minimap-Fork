---
stage: build
---

# 07: Designsystem als Tab: Musterseite, Leiste und Spalte

**What to build:** Das Designsystem öffnet als Tab mit Musterseite, Leiste (Standard, „n nicht übernommen“, Zustände, „DESIGN.md öffnen“) und den Reitern „Rückmeldungen (n)“ und „Prototypen (n)“ (D7, D9, D22, D25, D29).

**Type:** task

**Blocked by:** 04, 05

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Musterseite `preview.html` in der Browser-Ansicht; Rückmeldungen, Aufträge und Review wie bei jedem Prototyp (D7, D9).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Fehlt die Musterseite: „Musterseite fehlt“ mit „Session starten …“ (D29).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Leiste mit „Standard“, „n nicht übernommen“ (öffnet „Prototypen“), „Tokens ungültig · Grund“, „Im Worktree geändert · Name“, „DESIGN.md öffnen“, „Standard für neue Prototypen“ (D22, D33).
  - Prüfung: standard · Bilder bei 1280, 1030, 700 px · studio
- [ ] Reiter „Prototypen (n)“ sortiert nach Zustand mit Session und Statuswort; bei wenig Platz drei Reiter in der rechten Seitenleiste, Pfeiltasten wechseln (D25, N6).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 4 (515ec8434, 92feb33e5, 28bddc928), Prüfung am Ende. Bilder bei 1280/1030/700 px stehen noch aus.
