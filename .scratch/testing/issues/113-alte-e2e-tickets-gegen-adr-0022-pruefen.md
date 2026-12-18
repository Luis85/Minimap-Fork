# 113: Alte E2E-Tickets gegen ADR 0022 prüfen

**What to build:** testing/84 bis testing/99 sind gegen die Suite nach Jobs (ADR 0022) geprüft: Was erledigt ist, ist geschlossen, was bleibt, ist auf die heutigen Dateien unter `tests/e2e/jobs/` umgeschrieben.

**Type:** review

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 3. Die Tickets verweisen auf `tests/e2e/minimap.e2e.mjs` und Zeilennummern, die es seit testing/41 bis 55 nicht mehr gibt; testing/99 zielt auf etwa 46 Fälle, die Suite hat 172.

## Abnahmekriterien

- [ ] Für jedes Ticket von 84 bis 99 steht unter `## Comments`, was davon durch testing/41 bis 55 erledigt ist und was bleibt.
  - Prüfung: review · Stichprobe dreier Tickets gegen die Zuordnungstabellen der Job-Tickets · manual
- [ ] Erledigte Tickets sind dem Nutzer zum Schließen vorgelegt; offene nennen Dateien unter `tests/e2e/jobs/` statt alter Zeilen.
  - Prüfung: critical · Nutzer bestätigt · manual
- [ ] Ob testing/99 (Smoke-Satz von etwa 46 Fällen) noch gilt oder ADR 0022 widerspricht, entscheidet der Nutzer; die Entscheidung steht in testing/99.
  - Prüfung: critical · Nutzer bestätigt · manual

## Comments

- 2026-12-18, Entscheidung des Nutzers: Nur Analyse und Umschreiben; schließen und über testing/99 entscheiden tut der Nutzer.
