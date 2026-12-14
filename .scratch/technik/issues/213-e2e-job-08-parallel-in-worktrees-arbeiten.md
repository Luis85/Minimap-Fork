# 213: E2E Job 08 „Parallel in Worktrees arbeiten“ als Journeys

**What to build:** Die Fälle aus 23-worktrees, 24-board-worktrees, 25-worktree-aufraeumen unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/08-parallel-in-worktrees-arbeiten/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 206

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 08. Eigene Dateien: 23-worktrees, 24-board-worktrees, 25-worktree-aufraeumen.

## Abnahmekriterien

- [ ] `tests/e2e/jobs/08-parallel-in-worktrees-arbeiten/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] `MINIMAP_E2E_GREP='Parallel in Worktrees arbeiten' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

### Übergabe von technik/209 (14. Dezember 2026)

Ein Fall aus `tests/e2e/fake/05-raster-und-terminal.e2e.mjs` gehört zu Job 08 (der Branch, auf dem die Umgebung steht, folgt einem Wechsel über den Dateiwächter), übergeben von technik/209. Die Datei enthält nur noch ihn:

- „zeigt den Git-Branch in der Statusleiste und folgt einem Wechsel“, `05-raster-und-terminal.e2e.mjs:10` (vorher `:34`)

Ist er eingeordnet, fällt die Datei weg.
