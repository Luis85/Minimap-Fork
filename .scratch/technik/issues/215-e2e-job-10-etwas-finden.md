# 215: E2E Job 10 „Etwas finden“ als Journeys

**What to build:** Die Fälle aus 18-datei-suchen, 32-suche, 32-suche-text, 32b-suche-quellen unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/10-etwas-finden/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 206

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 10. Eigene Dateien: 18-datei-suchen, 32-suche, 32-suche-text, 32b-suche-quellen.

## Abnahmekriterien

- [ ] `tests/e2e/jobs/10-etwas-finden/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] `MINIMAP_E2E_GREP='Etwas finden' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

### Übergabe von technik/208 (14. Dezember 2026)

Zwei Fälle zur Suche der App aus dem Session-Baum gehören zu Job 10, übergeben von technik/208:

- „/ im Baum öffnet die Suche mit „Sessions“: Esc schließt sie, Enter öffnet den Treffer (suche/07)“, `22-session-baum.e2e.mjs:45` (die Datei enthält nur noch ihn)
- „Strg+F öffnet die Suche mit „Sessions“; im Feature Backlog fokussiert es den Filter der Seite, aus der Seitenleiste die Suche (suche/07, Q13)“, `22b-session-baum-menue.e2e.mjs:94`

Hilfen: `tests/e2e/support/session-tree.mjs`. `22b-session-baum-menue.e2e.mjs` enthält daneben Fälle für technik/211 und technik/212.
