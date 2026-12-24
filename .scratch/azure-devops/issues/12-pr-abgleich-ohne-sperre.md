# 12: PRs abgleichen, ohne zu sperren, und die Plattform nennen

**What to build:** Abgleich und Details lassen sich abbrechen und sperren nichts; jeder PR nennt seine Plattform. Gilt schon für GitHub.

**Type:** task

**Blocked by:** 09

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A8, A10, A12

## Abnahmekriterien

- [ ] Während eines Abgleichs oder Abrufs lässt sich jeder andere PR ändern, und während eines schreibenden Vorgangs bleibt die Liste lesbar.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Abgleich und Details lassen sich abbrechen; ein Wechsel des PRs bricht den Abruf ab, und `gh` endet.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Hat sich der Stand während eines Abgleichs geändert, überschreibt dessen Ergebnis ihn nicht.
  - Prüfung: critical · Test: Veröffentlichen während des Abgleichs · manual
- [ ] Jeder veröffentlichte oder gekoppelte PR nennt seine Plattform als Wort, auf Deutsch und Englisch.
  - Prüfung: review · Liste und Details bei 1280 und 1030 px · manual

## Comments

2026-12-24 · Aus Ticket 09 herausgelöst, nach dem dritten Review.

2026-12-24 · Vom Nutzer zum Bau freigegeben, in der Reihenfolge 09, 12, 06, 07.
