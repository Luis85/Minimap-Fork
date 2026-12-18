---
stage: build
---

# 04: Prototyp-Schema 2 und Verknüpfung

**What to build:** `pr-<id>.json` in Schema-Fassung 2 mit `kind` und `design_system: { id, guidance_hash }`; neue Prototypen bekommen den Standard, bestehende zeigen „Kein Designsystem“ (D9, D11, D17, D28).

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Schema 2 mit `kind` (`prototype` oder `design-system`) und `design_system`; Fassung 1 liest sich weiter, eine ältere App liest Fassung 2 nur (S7).
  - Prüfung: test · Fixtures beider Fassungen, ältere App lehnt Schreiben ab · manual
- [ ] Neue Prototypen (auch aus Ideation und Clickdummy-Erkennung) bekommen den Standard; bestehende und Dev-URLs bleiben ohne Verknüpfung, nie still der Standard (D11).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Ein Designsystem ist ein Prototyp der Art `design-system` mit `preview.html` als Quelle und genau einer lokal zugeordneten Session (D9, N14).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] `guidance_hash` deckt nur Leitlinien und Komponenten ab; Verknüpfen oder Wechseln setzt ihn nicht, nur Übernehmen mit Ergebnis und Ignorieren (D17, D28).
  - Prüfung: test · Verknüpfen ergibt „geändert“ · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 2 (85bf05d95, 9a0092f12, e58bb7640), Prüfung am Ende. Offen für 05: Ribbon-Zähler (`use-ribbon-counts.ts`) zählt Designsystem-Dateien noch als Prototypen.
