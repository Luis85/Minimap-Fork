---
stage: build
---

# 228: CI-Setup sparen und Shards nach Laufzeit teilen

**What to build:** Caches für den Windows-Addon (`native:job-object`, Schlüssel aus seinen Quellen und der Node-Version), Electron (Cache-Ordner von `@electron/get`) und die Playwright-Browser (Schlüssel aus der Playwright-Version). `build:e2e` läuft einmal je Plattform in einem Build-Job und geht als Artefakt an die Shards. `tests/e2e/run.mjs --shard=i/n` teilt die Spec-Dateien nach `tests/e2e/timings.json` (wie `parallel.mjs`) statt nach Fallzahl. Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidung 7).

**Type:** task

**Blocked by:** 226

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `native:job-object` wird bei einem Treffer im Cache nicht neu gebaut.
- [ ] Electron und die Playwright-Browser kommen bei einem Treffer aus dem Cache.
- [ ] Die Shards bauen nicht selbst, sondern laden das Artefakt.
- [ ] `--shard` teilt nach `timings.json`; die Aufteilung ist durch Unit-Tests unter `tests/unit/scripts/` gedeckt. Im PR liegen die Shards einer Plattform um höchstens etwa 20 % auseinander.

## Comments
