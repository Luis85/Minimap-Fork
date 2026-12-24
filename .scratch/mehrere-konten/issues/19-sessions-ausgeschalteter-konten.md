---
stage: build
description: "Sessions eines ausgeschalteten Kontos bleiben sichtbar, lassen sich aber nicht fortsetzen."
---
# 19: Sessions ausgeschalteter Konten

**What to build:** Sessions eines im Projekt ausgeschalteten Kontos bleiben lesbar, nennen den Grund und lassen sich nicht fortsetzen.

**Type:** task

**Blocked by:** 18

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) D20 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Die Session steht im Raster und ist lesbar, mit „Konto in diesem Projekt aus“ als Wort.
  - Prüfung: standard · Komponententest · studio
- [ ] Fortsetzen, neue Nachrichten und Antworten im Hintergrund lehnt Minimap mit diesem Grund ab. Eine laufende Session endet normal.
  - Prüfung: critical · Test je Weg · manual
- [ ] Schaltet der Nutzer das Konto wieder ein, geht es ohne Neustart weiter.
  - Prüfung: standard · Test · studio

## Comments

2026-12-24: Angelegt nach den Entscheidungen D19 bis D22.
