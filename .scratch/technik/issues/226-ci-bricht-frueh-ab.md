---
stage: verify
---

# 226: Keine doppelten Unit-Jobs, CI bricht früh ab

**What to build:** Der Job `unit` in `electron-e2e.yml` entfällt (Unit-Tests nur in `checks.yml`). Die Electron-Shards laufen mit `fail-fast: true`. `electron-stages`, `screenshots` und die Pakete hängen nur an den Shards der eigenen Plattform und laufen nach einem roten Shard nicht weiter (`!cancelled()` entfällt). Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 2 und 3).

**Type:** task

**Blocked by:** 225

**Status:** ready-for-agent

## Abnahmekriterien

- [x] `electron-e2e.yml` hat keinen Job, der Typprüfung oder `npm test` wiederholt; der Kopfkommentar stimmt.
- [x] Die Shards stehen auf `fail-fast: true`; Windows-Folgejobs warten nicht auf macOS-Shards.
- [x] Kein Folgejob startet nach einem roten Shard seiner Plattform.
- [x] Die Pflicht-Checks (Branch-Schutz) sind geprüft: entfallene oder umbenannte Jobnamen sind dem Nutzer gemeldet.

## Comments

Geprüft am 15.12.2026 im Worktree `ci-tempo-1` (Branch `feature/ci-tempo-1`): `npm run format:check`, `npm run check:fast`, `npx vitest run tests/unit/scripts`, `npm run quality:change -- --base d9661abc2` grün; YAML mit `@action-validator/cli` geprüft. `npm run check` scheiterte nur an 5 Unit-Tests ohne Bezug zur Änderung (`setup.test.ts` Timeout, `App.test.ts` Tastenkürzel, `EndedList.test.ts`, `tests/lint/reichweite-der-shells.test.ts`), die einzeln grün liefen (Last durch andere Sessions); `build`, `budget` und `quality` danach grün, `fallow health` dabei ohne gemessene Coverage. Kein CI-Lauf: nichts gepusht.

- Branch-Schutz: `branches/main/protection` gibt 404; das Ruleset `main` (28787818) verlangt nur Pull Request, keine Löschung, kein Force-Push, **keine Status-Checks**. `gh pr checks 73 --required`: keine Pflicht-Checks. Umbenennungen brechen also nichts. Neue Namen: `Windows / …`, `macOS / …` (Strang aus `electron-e2e-plattform.yml`), `Schnellprüfung / …`; entfallen: `Typprüfung und Unit-Tests (macos|windows)`, `Paket für Windows x64`/`Paket für macOS arm64` heißen jetzt `<System> / Paket`.
- Das Windows-Paket wartet jetzt auf die Windows-Teile (früher lief es sofort).
