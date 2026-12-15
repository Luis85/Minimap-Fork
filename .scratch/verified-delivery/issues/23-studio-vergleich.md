---
stage: build
---

# 23: Entwurf und Umsetzung im Studio vergleichen

**What to build:** Freigegebene Entwurfsfassung und Umsetzung bei identischem Ansichtsstand vergleichen und Abweichungen annotieren.

Plan: [Prüfen und Abnehmen](../spec.md), Q37, Q41, Q50, Q57. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 10, 15, aenderungen-pruefen/07, 17

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Für UI-Tickets lassen sich freigegebener Entwurf und Umsetzung im gleichen Zustand und bei gleicher Fenstergröße vergleichen. Der Studio-Prüftab bleibt für die interaktive Prüfung erreichbar (Q37).
- [ ] Der Vergleich bietet die drei Ansichten nebeneinander, mit verschiebbarem Regler und mit markierten Unterschieden. Die Umsetzung kann im Prüftab interaktiv überprüft werden (Q50).
- [ ] Ein Vergleich ist nur für eindeutig auflösbare Entwurfs- und Ergebnisfassungen aussagekräftig. Fehlende Freigabe oder abweichende Größe zeigen und keinen positiven Nachweis erzeugen.
- [ ] Eine Prüfnotiz zu Element oder markierter Region referenziert Entwurf, Fassung, Ansicht und Koordinaten. Tastaturweg und Rücksprung mit Testdaten für beide Fassungen prüfen.
- [ ] Tests mit fixen Bildern für identischen und abweichenden Stand sowie abgelaufene Freigabe. Ein E2E-Fall nutzt den vorhandenen Prüftab mit lokaler Testseite.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 2016ae09b · gebaut in Welle 10, Prüfung am Ende.
