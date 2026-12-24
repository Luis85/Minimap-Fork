---
stage: build
description: "An eine laufende Session eines ausgeschalteten Kontos anhängen, eine ohne Prozess nie wecken."
---
# 22: Laufende Sessions eines ausgeschalteten Kontos

**What to build:** Anhängen geht nur an laufende Sessions eines ausgeschalteten Kontos; eine ohne Prozess bleibt aus, und Minimap nennt den Grund.

**Type:** task

**Blocked by:** 19

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) D25 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Eine laufende Session lässt sich anhängen; daneben steht „Konto in diesem Projekt aus“.
  - Prüfung: standard · Test der Route, Komponententest · studio
- [ ] Eine Session ohne Prozess wird nicht geweckt, auch wenn `claude` sie noch führt. Minimap nennt den Grund.
  - Prüfung: critical · Test der Route · manual

## Comments

2026-12-24: Angelegt nach dem Grilling zu den Restpunkten (D23 bis D30).

2026-12-24: Gebaut in `src/main/ipc/routes/terminal.ts` (`wakesOff`). Ob ein Prozess läuft, sagt die `pid` aus `claude agents --json`.

- Belege: `terminal-account-off`, `SessionFooter`.
