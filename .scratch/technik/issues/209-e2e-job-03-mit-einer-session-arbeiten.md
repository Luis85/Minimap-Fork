# 209: E2E Job 03 „Mit einer Session arbeiten“ als Journeys

**What to build:** Die Fälle aus 05-raster-und-terminal, 07-terminal-anhaengen, 15-tastatur, 19-umbenennen, 69-terminals-ausgabe-links unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/03-mit-einer-session-arbeiten/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 206

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 03. Eigene Dateien: 05-raster-und-terminal, 07-terminal-anhaengen, 15-tastatur, 19-umbenennen, 69-terminals-ausgabe-links.

## Abnahmekriterien

- [ ] `tests/e2e/jobs/03-mit-einer-session-arbeiten/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] `MINIMAP_E2E_GREP='Mit einer Session arbeiten' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments

### Übergabe von technik/206 (14. Dezember 2026)

Zwei Fälle aus `tests/e2e/fake/12-datei-aufs-terminal.e2e.mjs` gehören zu Job 03 (Tippen in die Session, kein Pfad), übergeben von technik/206. Die Datei enthält nur noch sie:

- „fügt mit Strg+V Text ein und macht mit Umschalt+Enter eine neue Zeile“ (nur Windows), `12-datei-aufs-terminal.e2e.mjs:63`
- „fügt mit Rechtsklick einmal ein und meldet die rechte Taste nicht im Mausmodus (T14)“ (nur Windows), `12-datei-aufs-terminal.e2e.mjs:91`

Ist beides eingeordnet, fällt die Datei weg.
