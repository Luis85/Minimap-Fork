---
stage: build
---

# 22: Gemischte Sessions organisieren und beobachten

**What to build:** Anbieterhinweise, Filter, Gruppierung, Sitzungsdetails und Beobachtung in vorhandene Ansichten integrieren.

**Type:** task

**Blocked by:** 17, 20

**Status:** ready-for-agent

[Grundlage](../specs/bedienung.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Raster, Baum, Archiv, Auswahl und Work-Reiter zeigen dieselbe Identität und ein Statuswort. Alte Gruppierung bleibt Standard.
- [ ] Zweites Fenster fokussiert den Besitzer oder beobachtet lesend. Angeforderte und bestätigte Werte bleiben unterscheidbar.
- [ ] Terminal und Chat benutzen LayoutPane und SplitDivider. Die Felder schließen ohne Abstand aneinander an und haben keine abgerundeten Ecken. Die aktive Markierung ändert die Feldgröße nicht (Q135).

## Comments

12. Dezember 2026 · Welle 8, 3a8a41bcb, bfdf0d0c7 und 32494205f. 50 gezielte Tests im Nachlauf grün. Bestätigte Sessiondaten bleiben von direkten PTYs getrennt. Gemeinsame Prüfung folgt.
