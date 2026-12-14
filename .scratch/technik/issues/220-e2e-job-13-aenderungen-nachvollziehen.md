---
stage: build
---

# 220: E2E Job 13 „Änderungen nachvollziehen“ als Journeys

**What to build:** Der Fall aus `tests/e2e/zu-migrieren/47-git-leiste.e2e.mjs` (aus main, git/06) wird zu Journeys in `tests/e2e/jobs/13-aenderungen-nachvollziehen/`, nach unten verschoben oder gestrichen. Neuer Job im Katalog, entschieden am 14. Dezember 2026 beim Merge von main.

**Type:** task

**Blocked by:** 218

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story: „Wenn Agenten etwas geändert haben, will ich sehen, was sich geändert hat und von wem, damit ich es prüfen kann.“

## Abnahmekriterien

- [ ] `tests/e2e/jobs/13-aenderungen-nachvollziehen/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys; der Job-Katalog in `docs/e2e-teststrategie.md` hat die Zeile 13.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der Datei → 1, 2 oder 3 → Ziel.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`; Selektoren nach Namen.
- [ ] Für jede Journey ist „Rot sehen“ gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] `tests/e2e/zu-migrieren/47-git-leiste.e2e.mjs` ist gelöscht; `AREAS` in `scripts/lib/e2e-affected.mjs` führt die Git-Leiste zum Job 13.
- [ ] `MINIMAP_E2E_GREP='Änderungen nachvollziehen' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments
