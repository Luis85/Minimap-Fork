---
schema_version: 3
id: "pr-feature-entwicklungsmetriken-3c0aff0"
title: "Entwicklungsmetriken aus GitHub und Git erfassen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-22T16:11:26.693Z"
blocked_by: []
arbeitsstand: null
branch: "feature/entwicklungsmetriken"
base: "main"
worktree: ".claude/worktrees/feature-entwicklungsmetriken"
created_at: "2026-12-22T16:11:26.693Z"
updated_at: "2026-12-22T16:11:26.693Z"
github: null
---

# Entwicklungsmetriken aus GitHub und Git erfassen

`pr-feature-entwicklungsmetriken-3c0aff0` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

`npm run metriken` erfasst, wie Minimap entwickelt wird: Durchsatz, Cycle Time, PR Cycle Time, CI Build Time, Change Failure Rate, Wiederherstellung von `main`, Releases, neue Defekte und Coverage, je Woche. Quellen sind GitHub und der Git-Verlauf, der Befehl liest nur. Ein Workflow erstellt den Bericht jeden Montag.

## Tickets

- `.scratch/infrastructure/issues/28-entwicklungsmetriken-erfassen.md`: gebaut, wartet auf CI
- `.scratch/infrastructure/issues/29-entwicklungsmetriken-im-produkt.md`: offen (Ansicht im Produkt)

## Änderungen

- `scripts/lib/metriken.mjs`: Berechnung und Markdown-Tabelle, ohne Zugriff auf `gh` oder Dateien
- `scripts/measure/metriken.mjs`: liest die Quellen, schreibt `dist/metriken/`
- `.github/workflows/metriken.yml`: montags und von Hand, nur Leserechte
- `.github/workflows/checks.yml`: Läufe auf `main` legen die Coverage als kleines Artefakt ab (90 Tage)
- `docs/metriken.md`: Definition und Grenze jeder Metrik

## Prüfung

- [x] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, keine Änderung an der App
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Nach dem Merge den Workflow „Entwicklungsmetriken“ einmal von Hand starten und die Zusammenfassung ansehen.
- Nach dem ersten Lauf auf `main` prüfen, ob das Artefakt `metriken-coverage` da ist und im Bericht erscheint.

## Offen

- Uptime und Fehlerrate im Betrieb sind nicht messbar (Desktop-App ohne Telemetrie); der Bericht nennt den Grund.
- Der Arbeitszeit-Anteil ist eine Obergrenze, die Stufen-Labels gibt es erst seit dem 21.12.2026.
- Auf GitHub gelöschte Releases fehlen in der Deployment Frequency.
