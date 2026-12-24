---
stage: build
---

# 08: Alle laufenden Sessions auf dem Handy

**What to build:** Die Liste auf dem Handy zeigt jede laufende Session dieses Rechners, nach Projekt gruppiert, auch aus Projekten ohne offenes Fenster.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 1

**Anforderungen:** A1

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/SessionListe.vue`.
- `cli.listAgents()` kennt alle Claude-Sessions des Rechners, `src/main/sessions/activity.ts` gibt sie aber nicht heraus. `overviewsOf` läuft schon über die zuletzt geöffneten Umgebungen. Codex-Sessions außerhalb von Minimap sind nicht erkennbar.

## Abnahmekriterien

- [ ] Laufende Sessions aus Projekten ohne offenes Fenster stehen in der Liste und sind nur lesbar.
  - Prüfung: critical · Test: Schreiben, Freigeben und Tasten werden dort abgelehnt · manual
- [ ] Worktree-Sessions stehen bei ihrem Projekt.
  - Prüfung: standard · Test mit geschlossenem Projekt · manual
- [ ] Ausgeblendete Sessions von Erweiterungen erscheinen nicht, keine Session doppelt.
  - Prüfung: standard · Test · manual
- [ ] Sessions, die auf dich warten, stehen oben.
  - Prüfung: standard · Komponententest · studio

## Comments

- Gebaut in Welle 2 (774db7d2b, 726978f24, 2499e4f1a, 9df6089fb), Prüfung am Ende. Grenze: Eine Claude-Session im Terminal vor ihrer ersten Nachricht fehlt weiter, wie in der App.
