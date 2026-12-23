---
stage: ready
---

# 58: Bug: Leerer Codex-Chat lässt sich nach dem Wiederöffnen vermutlich nicht fortsetzen

**What to build:** Ein Codex-Chat ohne Turn, der neu geöffnet oder nach einem Verbindungsverlust wieder verbunden wird, nimmt seine erste Nachricht an.

**Type:** bug

**Status:** ready-for-agent

Aus der Messung zu Q43 (`research/codex-thread-profil.md`, „Offen“): `thread/resume` auf einen Thread ohne Turn scheitert bei codex-cli 0.175.0 mit „no rollout found“. Für das Wiederöffnen ist das nicht gemessen; zuerst nachstellen.

## Einstiegspunkte (Stand 8937986f4)

- `src/main/adapters/codex/provider.ts`: `connect`, `follow`, `history`
- `local-runtime.test.ts`, Test `Q43: …`, nur mit `MINIMAP_LOCAL_CODEX=1`

## Abnahmekriterien

- [ ] Das Wiederöffnen eines leeren Threads ist am echten App Server gemessen; das Ergebnis steht in `research/codex-thread-profil.md`.
  - Prüfung: standard · Test mit `MINIMAP_LOCAL_CODEX=1` · manual
- [ ] Trifft der Fehler zu: Der leere Thread wird durch einen neuen mit denselben Werten ersetzt, und die erste Nachricht kommt an; ein Thread mit Verlauf wird nie ersetzt.
  - Prüfung: standard · Unit-Test, dazu der Test am echten Server · manual

## Comments

- 2026-12-23 (Nutzerentscheidung): wird in PR #348 gebaut.
