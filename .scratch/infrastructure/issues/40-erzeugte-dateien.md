---
stage: build
---

# 40: Feste Orte für erzeugte Dateien

**What to build:** Jede erzeugte Datei hat einen festen Ort, alte Ausgaben lassen sich gezielt löschen, und Git und die Prüfwerkzeuge lassen dieselben Ordner aus.

**Type:** task

**Status:** claimed

## Befund

- Für umgeleitete Protokolle gab es keinen Ort. Sie lagen in der Wurzel, neben den Worktrees und im Temp-Ordner des Systems; `*.log` in `.gitignore` verbarg sie.
- Jeder E2E-Lauf legte einen Ordner unter `artifacts/e2e/` an, keiner wurde gelöscht.
- `dist/` mischte Pakete mit Code-Dokumentation, Metriken und einmaligen Bauten.
- oxlint, oxfmt, ESLint und Stryker ließen verschiedene Ordner aus.

## Abnahmekriterien

- [ ] `ENVIRONMENT.md` nennt jeden Ort erzeugter Dateien, und `AGENTS.md` sagt Agenten, wohin Protokolle und Zwischenergebnisse gehören.
- [ ] Code-Dokumentation und Metriken entstehen unter `artifacts/`, auch in der CI; in `dist/` entstehen nur Pakete.
- [ ] Ein E2E-Lauf behält die letzten 10 Läufe. Ein Lauf unter einem Tag bleibt immer.
- [ ] `npm run clean` zeigt Größe und Alter und löscht erst mit `-- --apply`, und dann nur Altes unter `artifacts/`.
- [ ] Ein verirrtes Protokoll steht in `git status`, und ein Test verhindert, dass eines ins Repository kommt.
- [ ] Ein Test hält Git, oxlint, oxfmt, ESLint, Stryker und `ENVIRONMENT.md` gleich.

## Comments

- 2026-12-25: `out*`, `coverage/`, `reports/` und die Zwischenspeicher bleiben, wo sie sind: Sie stehen in CI, Paketbau und Tests fest, und ein Umzug träfe die großen Umbauten.
