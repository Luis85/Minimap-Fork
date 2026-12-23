---
stage: ready
---

# 62: Reste der Anbietertabelle: Modusnamen, Clickdummy, alte Namen

**What to build:** Keine Stelle erkennt einen Anbieter mehr am Anfang der Wegkennung oder an einer eigenen Liste.

**Type:** task

**Status:** ready-for-agent

Übrig aus 54.

## Einstiegspunkte (Stand 8937986f4)

- `src/renderer/src/settings/profile-view.ts`: `modeName` prüft `pathId.startsWith('antigravity.')`
- `.scratch/cli-aufrufe/prototype/aufruf/call-view.ts`: eigene `CALL_PROVIDERS`
- `.scratch/cli-aufrufe/spec.md` und die Tickets 14 und 17 nennen entfernte Exporte

## Abnahmekriterien

- [ ] `modeName` nimmt die Namen der Modi über den Anbieter des Wegs aus dem Katalog.
  - Prüfung: standard · Unit-Test je Anbieter · manual
- [ ] Der Clickdummy nimmt die Liste aus `src/shared/cli-calls/providers.ts`.
  - Prüfung: standard · `npm run typecheck` · manual
- [ ] Die Spec nennt nur Exporte, die es gibt.
  - Prüfung: review · Suche im Code · manual

## Comments

- 2026-12-23 (Nutzerentscheidung): wird in PR #348 gebaut.
