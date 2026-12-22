---
schema_version: 3
id: "pr-feature-entwicklungsmetriken-3c0aff0"
title: "Entwicklungsmetriken aus GitHub und Git erfassen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T16:11:26.693Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/entwicklungsmetriken"
base: "main"
worktree: ".claude/worktrees/feature-entwicklungsmetriken"
created_at: "2026-12-22T16:11:26.693Z"
updated_at: "2026-12-22T16:51:27.838Z"
github:
  number: 326
  url: "https://github.com/MichaelKayos/Minimap/pull/326"
  node_id: "PR_kwDOWAAyNc8AAAABZIXjnw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "46a9f8996d346ed4fc8277a32abab787eaf842ea"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 2
    skipped: 11
    failing_names: []
  additions: 1015
  deletions: 1
  changed_files: 16
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T16:51:23Z"
  updated_at: "2026-12-22T16:51:26Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T16:51:27.838Z"
---

# Entwicklungsmetriken aus GitHub und Git erfassen

`pr-feature-entwicklungsmetriken-3c0aff0` · [#326](https://github.com/MichaelKayos/Minimap/pull/326) · Stufe: in-development

## Worum es geht

`npm run metriken` erfasst, wie Minimap entwickelt wird: Durchsatz, Cycle Time, PR Cycle Time, CI Build Time, Change Failure Rate, Wiederherstellung von `main`, Releases, neue Defekte und Coverage, je Woche. Quellen sind GitHub und der Git-Verlauf, der Befehl liest nur. Ein Workflow erstellt den Bericht jeden Montag.

## Tickets

- `.scratch/infrastructure/issues/28-entwicklungsmetriken-erfassen.md`: Nachprüfen
- `.scratch/infrastructure/issues/30-entwicklungsmetriken-nach-dem-merge-pruefen.md`: offen, nach dem Merge
- `.scratch/infrastructure/issues/29-entwicklungsmetriken-im-produkt.md`: offen (Ansicht im Produkt)

## Änderungen

- `scripts/lib/metriken.mjs`: Berechnung und Markdown-Tabelle, ohne Zugriff auf `gh` oder Dateien
- `scripts/measure/metriken.mjs`: liest die Quellen, schreibt `dist/metriken/`
- `.github/workflows/metriken.yml`: montags und von Hand, nur Leserechte
- `.github/workflows/checks.yml`: Läufe auf `main` legen die Coverage als kleines Artefakt ab (90 Tage)
- `docs/metriken.md`: Definition und Grenze jeder Metrik

## Prüfung

- [x] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`: lokal nicht gelaufen, keine Änderung an der App; die Linux-E2E der CI ist grün
- [x] `npm run quality:change`
- [x] `CI grün` auf 5298a54e8, danach nur Tickets und Datensatz geändert
- [x] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Nach dem Merge den Workflow „Entwicklungsmetriken“ einmal von Hand starten und die Zusammenfassung ansehen.
- Nach dem ersten Lauf auf `main` prüfen, ob das Artefakt `metriken-coverage` da ist und im Bericht erscheint.

## Offen

- Uptime und Fehlerrate im Betrieb sind nicht messbar (Desktop-App ohne Telemetrie); der Bericht nennt den Grund.
- Der Arbeitszeit-Anteil ist eine Obergrenze, die Stufen-Labels gibt es erst seit dem 21.12.2026.
- Auf GitHub gelöschte Releases fehlen in der Deployment Frequency.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-entwicklungsmetriken-3c0aff0 -->

## Kommentare
