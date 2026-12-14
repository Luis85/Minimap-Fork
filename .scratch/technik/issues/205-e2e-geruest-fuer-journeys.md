---
stage: build
---

# 205: Gerüst der E2E-Suite für Journeys nach Jobs

**What to build:** Ordner, Muster, Hilfen, Lint-Regeln, Glossar und ADR, damit Journeys nach dem Rezept E2E-Journey geschrieben werden können, während die alten Fälle weiter laufen.

**Type:** task

**Status:** ready-for-agent

Strategie: `docs/e2e-teststrategie.md`. Rezept: `docs/howto/e2e-journey.md`. Plan: `.scratch/technik/specs/e2e-journeys.md`. Entscheidungen 3, 5, 7, 9, 14, 15 des Plans.

## Abnahmekriterien

- [ ] Die Hilfen aus `tests/e2e/fake/support/` liegen unter `tests/e2e/support/`, die alten Specs importieren von dort, und die Stufe `fake` läuft grün mit unveränderter Zahl bestandener Fälle.
- [ ] `tests/e2e/playwright.config.mjs` findet in der Stufe `fake` zusätzlich `tests/e2e/jobs/**/*.e2e.mjs` und `tests/e2e/eigenschaften/*.e2e.mjs`. Ein leerer Ordner ändert nichts.
- [ ] Journeys unter `tests/e2e/jobs/` haben 120 s Zeit, alte Fälle weiter 45 s.
- [ ] `byRole(rolle, name)` in `tests/e2e/support/harness.mjs` (auf `getByRole` aufgesetzt, im aktuellen Fenster oder in `within`) gibt es; `capture` aus `shared.mjs` heißt `readmeShot(name)` (wirkt nur mit `MINIMAP_E2E_SCREENSHOTS`). Beide haben einen Typ.
- [ ] Eine ESLint-Regel für `tests/e2e/jobs/**` meldet CSS- oder XPath-Selektoren ohne den Kommentar `// ohne Namen: …` in der Zeile darüber. Ein Regeltest unter `tests/lint/` prüft einen Treffer und einen erlaubten Fall.
- [ ] Eine ESLint-Regel für `tests/e2e/**` meldet `test.fixme` ohne Ticketnummer (`<bereich>/<NN>`) im Kommentar darüber, mit Regeltest unter `tests/lint/`.
- [ ] Die Fälle in `tests/e2e/real/start.e2e.mjs` heißen `<Job> › <Use Case>` und gliedern sich in `test.step` nach der Strategie. Die Stufe `real` bleibt grün.
- [ ] `GLOSSARY.md` hat unter „Für Entwickler“ die Einträge **Job**, **Use Case** und **Journey**.
- [ ] `docs/adr/0022-e2e-prueft-journeys-nach-jobs.md` hält fest: E2E prüft Journeys nach Jobs; ausgeschlossen sind E2E als Ersatz für Coverage und Fälle ohne Grenze.
- [ ] Der Grundwert der Laufzeit der Stufe `fake` je System und Shard, gemessen aus den letzten fünf grünen CI-Läufen von `electron-e2e.yml` auf `main`, steht im Abschnitt „Laufzeit und Stabilität“ der Strategie.
- [ ] `docs/howto/e2e-fall.md` und `docs/electron-testing.md` nennen die neuen Pfade unter `tests/e2e/support/`.
- [ ] `npm run check` und `npm run test:e2e` laufen grün.

## Comments

- 2026-12-14, Writer: Grundwert der Laufzeit nicht aus `main` gemessen. `gh run list --workflow electron-e2e.yml --branch main --status success` liefert keinen Lauf; auf `main` gibt es nur zwei Läufe von Hand, beide seit Tagen `queued`. Gemessen sind darum die fünf letzten grünen Läufe aus Pull Requests gegen `main` (49238666390, 49241850013, 49248967691, 49255943532, 49274939481), Schritt „Prüfe Electron und erzeuge README-Screenshots“ je System und Teil. Werte und Verfahren in `docs/e2e-teststrategie.md`, „Laufzeit und Stabilität“.
- 2026-12-14, Writer: Für technik/218 offen: Playwright sortiert die Dateien nach Pfad, `eigenschaften/` läuft darum vor `fake/01-erster-start` (der zuerst laufen muss). Ebenso kennt `run.mjs --affected` (`scripts/lib/e2e-affected.mjs`) `jobs/` und `eigenschaften/` nicht: Eine Änderung dort fährt die ganze Stufe.

- 2026-12-14, Orchestrator: gebaut in Welle 1, Prüfung am Ende. Commits 3bef83370 bis 1422a43b5 auf feature/e2e-journeys. Stufe fake 218 bestanden, 1 übersprungen (vorher 219 Fälle); Stufe real 4/4; check:fast grün, Lint-Regeltests 31/31. `npm run check` folgt in der Gesamtprüfung.
