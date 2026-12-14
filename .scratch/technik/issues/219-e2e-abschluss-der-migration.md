# 219: Abschluss der Migration der E2E-Suite

**What to build:** `tests/e2e/fake/` entfällt, Strategie, Rezepte und `electron-testing.md` beschreiben den Ist-Zustand, Mindestzahl und Budget stehen fest.

**Type:** task

**Blocked by:** 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Abschnitt „Fertig, wenn“ der Strategie.

## Abnahmekriterien

- [ ] `tests/e2e/fake/` existiert nicht mehr. `tests/e2e/playwright.config.mjs` kennt nur noch `jobs/` und `eigenschaften/` für die Stufe `fake`.
- [ ] `minimumPassed.fake` ist die Zahl der Journeys und Eigenschaften, abgerundet auf 90 % als Puffer für plattformabhängig übersprungene Fälle.
- [ ] Die Stufe `fake` liegt in CI unter Windows und macOS je Shard höchstens 10 % über dem Grundwert aus technik/205; die Messwerte stehen unter `## Comments`.
- [ ] `docs/howto/e2e-fall.md` ist gelöscht und aus `docs/howto/README.md` und `AGENTS.md` entfernt; `AGENTS.md` verweist nur noch auf die Strategie.
- [ ] `docs/e2e-teststrategie.md` beschreibt den Ist-Zustand (kein „Zielbild“ mehr, keine Spalte „heute“).
- [ ] Der Abschnitt „Was die Suite prüft“ in `docs/electron-testing.md` ist durch einen Verweis auf die `job.md` der Jobs ersetzt.
- [ ] Der Skill `.claude/skills/testing/` nennt keine Übergangsregel mehr.
- [ ] `npm run check` und `npm run test:e2e` laufen grün.

## Comments

- 2026-12-14, Writer technik/219 (Branch `feature/e2e-journeys-219`, Commits 3edff1dbd bis zum Ticket-Commit):
  - **Specs:** `tests/e2e/fake/` gab es schon nicht mehr (technik/218), `playwright.config.mjs` fand für `fake` schon nur `jobs/` und `eigenschaften/`. Nachgezogen: die Lint-Proben in `tests/lint/e2e-selektoren.test.ts`, `e2e-fixme.test.ts` und `aliase-der-tests.test.ts` nehmen `tests/e2e/eigenschaften/probe.e2e.mjs` statt `fake/probe` (die Selektor-Regel prüft Eigenschaften nicht, wie vorher `fake/`); Herkunftskommentare in Specs, `job.md`, Unit-Tests, `tests/fakes/platform.ts` und `src/main/adapters/electron/diagnostics-prune.ts` (Kopie jetzt in `eigenschaften/nach-einem-absturz.e2e.mjs`) ohne Pfad unter `fake/`; Zeitgrenze „alter Fall“ heißt jetzt „Eigenschaft“ (45 s). `scripts/` und `scripts/lib/eslint-e2e.mjs` kannten `fake/` nicht mehr.
  - **Mindestzahl:** `npx playwright test --config tests/e2e/playwright.config.mjs --list` (mit `MINIMAP_E2E_ROOT`, `MINIMAP_E2E_STAGE=fake`): 131 Fälle in 79 Dateien. `minimumPassed.fake` = ⌊0,9 · 131⌋ = 117 (vorher 118), je CI-Teil ⌊117/3⌋ = 39. Plattformabhängig übersprungen: 4 nur unter Windows (Job 03: 3, Job 05: 1), 1 nur unter Linux. Teile nach `--shard=<i>/3 --list`: 46 / 42 / 43 Fälle, ohne die übersprungenen unter macOS 42 / 41 / 43, unter Windows 45 / 42 / 43; alle über 39. Achtung: `node tests/e2e/run.mjs --stage=fake --list` listet nicht, sondern fährt die Stufe (`--list` gilt nur mit `--affected`).
  - **Doku:** `docs/howto/e2e-fall.md` gelöscht, aus `docs/howto/README.md` und `AGENTS.md` entfernt; `AGENTS.md` verweist auf Strategie und Rezept, `--files=07,raster` mit der neuen Syntax. `docs/e2e-teststrategie.md` ohne „Zielbild“, Spalte „heute“, Migrationsregeln und „Fertig, wenn“; Katalog mit Use Cases und Link auf die `job.md`, „Mechanik“ als Ist-Zustand, kurze „Herkunft“ mit ADR 0022. `docs/electron-testing.md`: „Was die Suite prüft“ verweist auf die `job.md` und die Köpfe der Eigenschaften, Kopf und Stufentabelle ohne Zielbild. `docs/howto/e2e-journey.md` ohne Verweis auf E2E-Fall, mit `terminal-text.mjs` unter „Werkzeuge“; `docs/howto/dialog.md` nennt `jobs/03-…/session-umbenennen.e2e.mjs`; Skill `testing` ohne Übergangsregel; `GLOSSARY.md` („E2E-Fall“ als frühere Bezeichnung). ADR 0022 nennt `tests/e2e/fake/` als Geschichte und bleibt.
  - **Gemeinsame Hilfen:** neu `tests/e2e/support/terminal-text.mjs` (`writeTerminal`, `joinedBuffer`, `anchorState`, `selectWrappedLine`, `textCenter`, je mit Selektor). Ersetzt die gleichen Kopien von `writeOutput`, `scrollState`, `selectLongLine` (Job 03 `ausgabe-lesen-und-kopieren`, Job 11 `ausgabe-der-shell-nutzen`), `centerOf` (Job 03 `links-aus-der-ausgabe-oeffnen`, Job 11) und `bufferText` (Job 05 `pfad-an-eine-shell-geben`, Job 11 `ausgangslage.mjs`); die Specs behalten einzeilige Hüllen, Aufrufe und Schritte bleiben. `backgroundSessions(count, block, prefix)` in `support/shared.mjs` ersetzt die gleiche Hilfe beider `raster-*`-Eigenschaften. Nicht zusammengezogen: `seedTicket` gibt es nur einmal (Job 02); `background(id, attachId, status)` aus Job 02 und die übrigen Einträge in `agents.json` haben andere Formen. `quality:change` prüft Duplikate unter `tests/` nicht.
  - **Läufe** (Windows, Bildschirm gesperrt, über die Sperre): `--files=03,05,11,raster` vor dem Umzug der Hilfen 30 bestanden, 1 übersprungen (Linux), 5 gescheitert: 4 an der Zwischenablage (`ausgabe-lesen-und-kopieren`, `session-oeffnen-und-tippen:117`, `aus-der-zwischenablage-einfuegen`, `ausgabe-der-shell-nutzen`), 1 unter Last (`raster-zwanzig-kacheln:147`, `mainMaxDelayMs` < 500). Danach 30 / 1 / 5: dieselben vier an der Zwischenablage, an denselben Schritten, Raster grün, dazu `session-oeffnen-und-tippen:46` („weiter bitte“ ohne `\r`). `--files=03` danach dreimal: zweimal :46 rot, einmal grün; mit den alten Fassungen beider Specs einmal grün; :46 allein und nach `ausgabe…` oder `links…` allein grün. Ich halte :46 für wacklig unter gesperrtem Bildschirm (Enter geht verloren), nicht für eine Folge des Umzugs; ein Lauf mit offenem Bildschirm sollte das bestätigen.
  - **Checks:** `npm run format`, `npx eslint tests/e2e`, `npx vitest run --project lint` (334 grün), `npx vitest run tests/unit/scripts` (137 grün, 1 übersprungen), `npm run check:fast -- 8bbc82a23` grün. `npm run quality:change -- --base 5c84227d1`: 19 ungenutzte Exporte und 2 Befunde „Diff risk“, genau wie vor meinen Änderungen (aus technik/205–218), keiner neu.
  - **Offen:** Budget-Kriterium: die CI-Messung je Shard unter Windows und macOS kann erst nach einem Push laufen (Grundwert in `docs/e2e-teststrategie.md`). `npm run check` und `npm run test:e2e` voll nicht gelaufen (Orchestrator), `tests/e2e/timings.json` nicht angefasst (trägt noch alte Namen). Die 19 ungenutzten Exporte lassen `quality:change` scheitern. Status und Kriterien unverändert.
