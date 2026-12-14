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
