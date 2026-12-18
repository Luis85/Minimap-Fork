# 108: Mindestzahl der E2E durch die Fallliste ersetzen

**What to build:** `run.mjs` prüft einen Lauf gegen die Liste der Fälle, die Playwright für dieselbe Auswahl meldet, statt gegen `minimumPassed`: Jeder gelistete Fall ist bestanden.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 3. `minimumPassed.fake = 131` stammt aus 146 Fällen; heute sind es 172. 41 Fälle könnten verschwinden, ohne dass ein Lauf rot wird.

## Abnahmekriterien

- [ ] Vor dem Lauf ermittelt `run.mjs` die Fälle der Auswahl (Stufe, Teil, `--files`, `--affected`, `MINIMAP_E2E_GREP`); danach scheitert der Lauf, wenn ein gelisteter Fall fehlt, übersprungen oder gescheitert ist.
  - Prüfung: standard · ein Fall mit `test.skip` lässt den Lauf scheitern · manual
- [ ] Ein Fall in `test.fixme` mit Ticket (Quarantäne) zählt nicht als fehlend.
  - Prüfung: standard · Lauf mit einem `fixme` bleibt grün · manual
- [ ] `minimumPassed` ist entfernt oder nur noch Untergrenze gegen eine leere Liste; `docs/e2e-teststrategie.md` („Mindestzahl“) beschreibt die neue Regel.
  - Prüfung: review · Doku und Code stimmen überein · manual
- [ ] Unit-Tests für die Prüfung unter `tests/unit/scripts/`.
  - Prüfung: standard · Tests decken fehlend, übersprungen, gescheitert · manual

## Comments
