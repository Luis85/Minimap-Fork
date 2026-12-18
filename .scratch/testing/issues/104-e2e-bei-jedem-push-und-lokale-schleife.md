# 104: E2E bei jedem Push, lokale Schleife ohne schwere Läufe

**What to build:** Die CI fährt bei jedem Push, auch auf Entwürfe, die Linux-E2E mit `--affected`; lokal verlangt AGENTS.md vor der Prüfspalte nur noch die schnelle Schleife, die schweren Läufe zählen aus der CI.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 1. Heute läuft die E2E nur bei bereiten Pull Requests (`checks.yml`), Pull Requests bleiben bis zum vollen Inkrement Entwurf, und AGENTS.md verlangt lokal `npm run check` (bis 10 GB) und die volle oder parallele E2E.

## Abnahmekriterien

- [ ] Ein Push auf einen Entwurfs-Pull-Request startet die Linux-E2E mit `--affected` gegen die Basis; ohne Treffer läuft `--kern`.
  - Prüfung: standard · Lauf auf einem Entwurf zeigt den Job und die gewählten Dateien · manual
- [ ] Ein bereiter Pull Request fährt weiter die ganze Stufe `fake`, `real`, `sprache` und `englisch`.
  - Prüfung: standard · Lauf nach `ready_for_review` zeigt alle Stufen · manual
- [ ] AGENTS.md und der Skill `testing` nennen als lokale Schleife `check:fast` und `run.mjs --affected`; vor der Prüfspalte zählt der grüne CI-Lauf des Commits, `npm run check` lokal nur auf Verlangen oder ohne CI.
  - Prüfung: review · Text widerspricht nicht `docs/agents/issue-tracker.md` („Closing implementation tickets“) · manual
- [ ] ADR 0023 ist ergänzt oder durch eine neue ADR abgelöst, mit Kosten in Runner-Minuten je Push.
  - Prüfung: review · Kosten gemessen an drei Pull Requests · manual

## Comments

- 2026-12-18, Entscheidung des Nutzers: AGENTS.md stellt um: lokal check:fast und E2E --affected, vor der Prüfspalte zählt der grüne CI-Lauf des Commits; npm run check lokal nur auf Verlangen oder ohne CI.
