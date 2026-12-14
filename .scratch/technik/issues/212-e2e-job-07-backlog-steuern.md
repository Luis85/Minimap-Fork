# 212: E2E Job 07 „Backlog steuern“ als Journeys

**What to build:** Die Fälle aus 04-workflow-board, 04b-workflow-board-features, 04c-workflow-board-sessions unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/07-backlog-steuern/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 206

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 07. Eigene Dateien: 04-workflow-board, 04b-workflow-board-features, 04c-workflow-board-sessions.

## Abnahmekriterien

- [ ] `tests/e2e/jobs/07-backlog-steuern/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] Die README-Bilder dieser Dateien entstehen in den Journeys mit `readmeShot`, und `npm run screenshots` liefert weiter alle sechs Bilder.
- [ ] `MINIMAP_E2E_GREP='Backlog steuern' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

### Übergabe von technik/208 (14. Dezember 2026)

Ein Fall aus `tests/e2e/fake/22b-session-baum-menue.e2e.mjs` gehört zu Job 07 (Ticket aus dem Session-Baum im Board öffnen), übergeben von technik/208:

- „Tickets: Klick auf den Titel und „Ticket öffnen“ im Menü öffnen das Ticket im Board“, `22b-session-baum-menue.e2e.mjs:58`

Hilfen: `tests/e2e/support/session-tree.mjs`. Die Datei enthält daneben Fälle für technik/211 und technik/215.
