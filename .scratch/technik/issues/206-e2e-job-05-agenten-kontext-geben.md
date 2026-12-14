# 206: E2E Job 05 „Agenten Kontext geben“ als Journeys (Pilot)

**What to build:** Die Fälle aus 12-datei-aufs-terminal, 30-ziehen-in-shell unter `tests/e2e/fake/` werden zu Journeys in `tests/e2e/jobs/05-agenten-kontext-geben/`, nach unten verschoben oder gestrichen.

**Type:** task

**Blocked by:** 205

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Job-Story und Spalte „heute“: Job-Katalog der Strategie, Job 05. Eigene Dateien: 12-datei-aufs-terminal, 30-ziehen-in-shell.

Pilot: Nach Schritt 2 des Rezepts (`job.md` mit Use Cases) hält das Ticket an, setzt `**Status:** ready-for-human — job.md zur Freigabe` und baut erst nach der Zustimmung des Nutzers weiter. Die Journeys werden das Beispiel im Rezept.

## Abnahmekriterien

- [ ] Der Nutzer hat `job.md` mit den Use Cases freigegeben (Datum unter `## Comments`).
- [ ] `tests/e2e/jobs/05-agenten-kontext-geben/job.md` enthält die Job-Story, die Use Cases mit Auslöser und Ergebnis und je Use Case die Titel seiner Journeys.
- [ ] Unter `## Comments` steht die Bestandstabelle: jeder Fall der eigenen Dateien → 1 (Journey), 2 (nach unten) oder 3 (streichen) → Ziel. Fälle, die zu einem anderen Job gehören, liegen als Journey in dessen Ordner, wenn es ihn schon gibt; sonst bleiben sie unter `tests/e2e/fake/` stehen, und der Kommentar im Ticket dieses Jobs nennt sie als seine Fälle.
- [ ] Jeder Use Case hat eine Journey für den Hauptweg, höchstens drei Abzweige über eine andere Grenze, jede Journey höchstens zwölf Schritte mit je einem `expect`.
- [ ] Für jeden Fall der Kategorie 2 gibt es den Unit- oder Komponententest unter dem Pfad aus der Tabelle.
- [ ] Für jede Journey ist „Rot sehen“ (Schritt 7 des Rezepts) gemacht; der scheiternde Schritt steht in der Tabelle.
- [ ] Die eigenen Fälle unter `tests/e2e/fake/` sind gelöscht, auch solche, die andere Tickets unter `## Comments` an dieses übergeben haben. `minimumPassed.fake` in `tests/e2e/run.mjs` ist eine Untergrenze mit Puffer: die Zahl der im Lauf bestandenen Fälle und Journeys, abgerundet auf 90 %, damit plattformabhängig übersprungene Fälle und ungleiche Shards nicht scheitern.
- [ ] Ändert das Ticket `tests/e2e/support/shared.mjs`, `tests/e2e/support/driver.mjs`, `tests/e2e/fixtures/fixtures.mjs` oder `tests/e2e/run.mjs`, steht das unter `## Comments`; solche Tickets werden nacheinander gemergt.
- [ ] Das Rezept `docs/howto/e2e-journey.md` nennt eine Journey dieses Jobs als Beispiel.
- [ ] `MINIMAP_E2E_GREP='Agenten Kontext geben' npm run test:e2e -- --stage=fake` und `npm run check` laufen grün.

## Comments
