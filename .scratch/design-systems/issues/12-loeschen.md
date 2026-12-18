---
stage: build
---

# 12: Designsystem löschen mit Umhängen

**What to build:** Löschen hängt verknüpfte Prototypen im selben Dialog um, zeigt Ordner und Session und lässt die Session unberührt; der Standard ist gesperrt (D15, D34).

**Type:** task

**Blocked by:** 05, 09

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Dialog mit Ordner, Session mit Statuswort, „n Prototypen umhängen auf“ (Standard vorbelegt) und Liste der Prototypen (D15, D34).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Löschen entfernt den Ordner gegen den gelesenen Stand; eine verknüpfte Datei bleibt; umgehängte Prototypen stehen auf „geändert“ (D15, D28).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Der Standard ist nicht löschbar, Grund im Menü (D15).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Die Session bleibt, nur die Zuordnung fällt weg (D34).
  - Prüfung: review · keine Session wird beendet · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 6 (63dd45348, 944b12bf9), Prüfung am Ende. „Keins“ als Ziel beim Umhängen möglich; unbekannte Dateien im Ordner bleiben stehen.
