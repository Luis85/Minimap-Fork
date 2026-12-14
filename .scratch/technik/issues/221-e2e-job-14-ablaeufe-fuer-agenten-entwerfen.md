---
stage: build
---

# 221: E2E Job 14 „Abläufe für Agenten entwerfen“ als Journeys

**What to build:** Die Fälle aus `tests/e2e/zu-migrieren/46-workflows-simulation.e2e.mjs` und `47-workflows-monitor.e2e.mjs` (aus main, Bereich workflows) werden zu Journeys in `tests/e2e/jobs/14-ablaeufe-fuer-agenten-entwerfen/`, nach unten verschoben oder gestrichen. Neuer Job im Katalog, entschieden am 14. Dezember 2026 beim Merge von main.

**Type:** task

**Blocked by:** 218

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story: „Wenn Agenten eine Arbeit immer gleich erledigen sollen, will ich den Ablauf einmal entwerfen, durchspielen und freigeben, damit jeder Lauf ihm folgt.“

## Abnahmekriterien

- [ ] `tests/e2e/jobs/14-ablaeufe-fuer-agenten-entwerfen/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys; der Job-Katalog in `docs/e2e-teststrategie.md` hat die Zeile 14.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der Dateien → 1, 2 oder 3 → Ziel.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`; Selektoren nach Namen.
- [ ] Für jede Journey ist „Rot sehen“ gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Beide Dateien unter `tests/e2e/zu-migrieren/` sind gelöscht; `AREAS` in `scripts/lib/e2e-affected.mjs` führt die Workflows zum Job 14.
- [ ] `MINIMAP_E2E_GREP='Abläufe für Agenten entwerfen' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments
