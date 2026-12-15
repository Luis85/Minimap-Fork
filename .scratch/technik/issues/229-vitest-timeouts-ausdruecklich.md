---
stage: build
---

# 229: Vitest-Timeouts ausdrücklich, IO-Timeouts unter Windows

**What to build:** `vitest.config.ts` setzt `testTimeout` und `hookTimeout` ausdrücklich. Wo IO-Suites unter Windows länger brauchen, gilt ein eigener Wert. Für die Unit-Tests, die unter Windows ablaufen (`claims`, `sqlite/conformance`, `delivery-crash`, `ipc/routes/studio`, `app/session-migration`, `setup/setup` „Startvorlagen“), ist die Ursache gesucht: Was dauert, und warum? Behoben wird die Ursache, nicht nur der Grenzwert. Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 6 und 8).

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `vitest.config.ts` nennt `testTimeout` und `hookTimeout` mit Begründung im Kommentar.
- [ ] Für jede der sechs Dateien steht unter `## Comments` die gefundene Ursache und die Änderung (oder warum der Grenzwert reicht).
- [ ] `npm run check` läuft grün.

## Comments
