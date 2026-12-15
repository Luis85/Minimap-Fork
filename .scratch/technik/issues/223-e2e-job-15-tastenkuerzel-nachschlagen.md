---
stage: build
---

# 223: E2E Job 15 „Tastenkürzel nachschlagen“ als Journeys

**What to build:** Die Fälle aus `tests/e2e/zu-migrieren/71-tastenkuerzel.e2e.mjs` (aus main, hotkeys-anzeigen/04) werden zu Journeys in `tests/e2e/jobs/15-tastenkuerzel-nachschlagen/`, nach unten verschoben oder gestrichen. Neuer Job im Katalog, entschieden am 15. Dezember 2026 beim zweiten Merge von main.

**Type:** task

**Blocked by:** 222

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Job-Story: „Wenn ich nicht weiß, wie ich etwas mit der Tastatur erreiche, will ich die Kürzel dort nachsehen, wo ich gerade bin.“

## Abnahmekriterien

- [ ] `tests/e2e/jobs/15-tastenkuerzel-nachschlagen/job.md` enthält Job-Story, Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys; der Job-Katalog in `docs/e2e-teststrategie.md` hat die Zeile 15.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall → 1, 2 oder 3 → Ziel, und der Schritt, an dem „Rot sehen“ scheiterte.
- [ ] Je Use Case ein Hauptweg, höchstens drei Abzweige über eine andere Grenze, höchstens zwölf Schritte mit je einem `expect`; Selektoren nach Namen.
- [ ] `tests/e2e/zu-migrieren/` ist gelöscht; `AREAS` führt die Übersicht der Tastenkürzel zu Job 15.
- [ ] `node tests/e2e/run.mjs --stage=fake --files=15` und `npm run check` laufen grün.

## Comments
