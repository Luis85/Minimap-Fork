---
stage: verify
---

# 227: macOS entlasten, WebKit nur auf macOS

**What to build:** In `checks.yml` läuft macOS Node 26 nur Typprüfung und `npm test`. Lint, fallow, PTY und `test:web` laufen auf macOS nur unter Node 24. Unter Windows läuft `test:web` nur mit Chromium (Projekt `chromium` in `tests/web/playwright.config.mjs` auswählbar, z. B. `npm run test:web -- --project=chromium`). Die Typprüfung bekommt genug Heap, damit Node 24 auf macOS nicht überläuft. Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 4 und 5).

**Type:** task

**Blocked by:** 225

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Je Push laufen in `checks.yml` höchstens 2 volle macOS-Jobs; Node 26 prüft nur Typen und Unit-Tests.
- [x] `windows-web` startet kein WebKit.
- [x] Die Typprüfung setzt `NODE_OPTIONS=--max-old-space-size=…` (oder Gleichwertiges) auf allen Systemen.
- [x] `docs/electron-testing.md` nennt, wo WebKit geprüft wird.

## Comments

Geprüft am 15.12.2026 im Worktree `ci-tempo-1` (Branch `feature/ci-tempo-1`): `npm run format:check`, `npm run check:fast`, `npx vitest run tests/unit/scripts`, `npm run quality:change -- --base d9661abc2` grün; YAML mit `@action-validator/cli` geprüft. `npm run check` scheiterte nur an 5 Unit-Tests ohne Bezug zur Änderung (`setup.test.ts` Timeout, `App.test.ts` Tastenkürzel, `EndedList.test.ts`, `tests/lint/reichweite-der-shells.test.ts`), die einzeln grün liefen (Last durch andere Sessions); `build`, `budget` und `quality` danach grün, `fallow health` dabei ohne gemessene Coverage. Kein CI-Lauf: nichts gepusht.

- Unit-Tests in `tests/unit/scripts/ci-workflows.test.ts` prüfen Matrix, Bedingungen und Chromium-only.
- `windows-web` baut das Addon nicht mehr (`dev:web` braucht es nicht).
