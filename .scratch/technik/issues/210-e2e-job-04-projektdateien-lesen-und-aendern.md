# 210: E2E Job 04 „Projektdateien lesen und ändern“ als Journeys

**What to build:** Die Fälle aus 03-explorer-loeschen, 08-vorschau-und-canvas, 10-vorschau-code, 11-datei-bearbeiten, 13-links-absichern, 23-html-vorschau unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/04-projektdateien-lesen-und-aendern/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 206

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 04. Eigene Dateien: 03-explorer-loeschen, 08-vorschau-und-canvas, 10-vorschau-code, 11-datei-bearbeiten, 13-links-absichern, 23-html-vorschau.

## Abnahmekriterien

- [ ] `tests/e2e/jobs/04-projektdateien-lesen-und-aendern/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] Die README-Bilder dieser Dateien entstehen in den Journeys mit `readmeShot`, und `npm run screenshots` liefert weiter alle sechs Bilder.
- [ ] `MINIMAP_E2E_GREP='Projektdateien lesen und ändern' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

### Übergabe von technik/208 (14. Dezember 2026)

Ein Fall aus `tests/e2e/fake/02-umgebung-und-sessions.e2e.mjs` gehört zu Job 04 (Explorer als Schublade im schmalen Fenster, Fokus im Baum und in der Vorschau), übergeben von technik/208:

- „hält den Tastaturfokus im schmalen Explorer und führt ihn beim Zurückgehen ins Raster“, `02-umgebung-und-sessions.e2e.mjs:21`

Die Datei enthält daneben nur noch einen Fall für technik/217; sind beide eingeordnet, fällt sie weg.
