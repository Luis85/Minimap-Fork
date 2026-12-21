---
schema_version: 2
id: "pr-codex-native-pull-requests-281fec0"
title: "Native Pull Requests – Konzept, geführter Review und 18 Tickets"
stage: "in-development"
owner: null
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/native-pull-requests"
base: "main"
worktree: null
created_at: "2026-12-18T06:02:18Z"
updated_at: "2026-12-21T12:39:26.795Z"
github:
  number: 112
  url: "https://github.com/MichaelKayos/Minimap/pull/112"
  node_id: "PR_kwDOWAAyNc8AAAABX8UmCg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-development"
  milestone: null
  head_sha: "1e2f0099a106bbe8258104e6f26babc53f7fe9b4"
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
    passing: 2
    failing: 0
    pending: 6
    skipped: 13
    failing_names: []
  additions: 3482
  deletions: 21
  changed_files: 34
  commits: 11
  comments: 0
  closing_issues: []
  created_at: "2026-12-18T06:02:18Z"
  updated_at: "2026-12-21T12:39:23Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T12:39:26.795Z"
---

# Native Pull Requests – Konzept, geführter Review und 18 Tickets

`pr-codex-native-pull-requests-281fec0` · [#112](https://github.com/MichaelKayos/Minimap/pull/112) · Stufe: in-development

## Worum es geht

Ein Arbeitsstand bündelt Epics, Features und Tickets. Aus ihm lassen sich mehrere Pull Requests erstellen und bis zum Abschluss verfolgen. Der Haupt-Worktree bleibt erhalten. Parallele PRs bekommen zusätzliche Worktrees. Ein neuer Arbeitsstand startet mit einem eigenen Worktree und einem unveröffentlichten Draft. Die Übersicht vereint lokale und GitHub-PRs, persönliche Favoriten öffnen sich über das Sidepanel.

## Tickets

- `.scratch/native-pull-requests/issues/01-clickdummy.md` · offen
- `.scratch/native-pull-requests/issues/02-modell.md` · offen
- `.scratch/native-pull-requests/issues/03-ablage.md` · offen
- `.scratch/native-pull-requests/issues/04-worktree.md` · offen
- `.scratch/native-pull-requests/issues/05-anlage.md` · offen
- `.scratch/native-pull-requests/issues/06-liste.md` · offen
- `.scratch/native-pull-requests/issues/07-details.md` · offen
- `.scratch/native-pull-requests/issues/08-review.md` · offen
- `.scratch/native-pull-requests/issues/09-pruefliste.md` · offen
- `.scratch/native-pull-requests/issues/10-agent.md` · offen
- `.scratch/native-pull-requests/issues/11-checks.md` · offen
- `.scratch/native-pull-requests/issues/12-stapel.md` · offen
- `.scratch/native-pull-requests/issues/13-merge.md` · offen
- `.scratch/native-pull-requests/issues/14-abschluss.md` · offen
- `.scratch/native-pull-requests/issues/15-vorlagen.md` · offen
- `.scratch/native-pull-requests/issues/16-autopilot.md` · offen
- `.scratch/native-pull-requests/issues/17-github.md` · offen
- `.scratch/native-pull-requests/issues/18-sync.md` · offen

## Änderungen

- [Konzept](https://github.com/MichaelKayos/Minimap/blob/codex/native-pull-requests/.scratch/native-pull-requests/spec.md) mit PR-Anlage, Übersicht, Detailseite und geführter Prüfung.
- [Vertrag](https://github.com/MichaelKayos/Minimap/blob/codex/native-pull-requests/.scratch/native-pull-requests/specs/vertrag.md) für den vorhandenen PR-Record v2, das Feld `arbeitsstand` und die PR-Skills auf main.
- [Umsetzungsplan](https://github.com/MichaelKayos/Minimap/blob/codex/native-pull-requests/.scratch/native-pull-requests/specs/umsetzung.md) mit 18 Tickets. Die ersten sieben beschreiben den Weg vom Arbeitsstand zum lokalen PR.
- Bisheriger [Clickdummy](https://github.com/MichaelKayos/Minimap/blob/codex/native-pull-requests/.scratch/native-pull-requests/prototype/pr-fluss/clickdummy.html) und zwei Designreviews als Referenz für den geführten Review. Die App bleibt unverändert.

## Prüfung

- [x] `npm run format`, `git diff --cached --check`, 67 relative Markdown-Verweise und die Abhängigkeiten aller 18 Tickets geprüft.
- [ ] `npm run check:fast -- 3054bbca8` nach dem Merge von main. Nach Installation von fast-check bestand die Typprüfung für Hauptprozess und Testskripte. vue-tsc scheiterte auch beim zweiten Versuch mit `RangeError: Maximum call stack size exceeded`.
- [ ] `node tests/e2e/run.mjs --affected` und `npm run quality:change` für den Konzeptstand nicht ausgeführt.
- [ ] CI grün auf dem letzten Commit
- [ ] Definition of Done noch offen. Der PR ist ein Designentwurf.

Beim früheren Clickdummy wurden drei Varianten in Chromium bei sieben Fensterbreiten und der geführte Ablauf mit Agentenbefund, Korrektur, Freigabe und Merge geprüft.

## Von Hand prüfen

1. Die Startseite in der Reihenfolge Chat-Composer, Historie, zugehörige PRs und Änderungen prüfen. Im Konzept den Arbeitsstand „Rechnungen exportieren“ mit CSV-Format und paralleler Vorschau durchgehen. Welche Arbeitskopie bleibt nach dem Merge erhalten?
2. Einen lokalen Draft und einen reinen GitHub-PR favorisieren. Von der gefilterten zur projektweiten Übersicht wechseln und anhand der Beispieldaten die Rückkehr vom PR-Detail in den richtigen Arbeitsstand nachvollziehen.
3. Im bisherigen Clickdummy beim CSV-Export „Geführt prüfen“ wählen, den Fehler im Firmennamen prüfen, eine Korrektur anfordern, den neuen Stand vergleichen und lokale Checks starten. Nach der Freigabe bleibt der Merge eine eigene Entscheidung. Alle Aktionen sind simuliert.

## Offen

Der bisherige Clickdummy zeigt noch den Einstieg über ein Feature. Der neue Ablauf, seine visuelle Abnahme und die Produktumsetzung stehen aus.

## Übergaben

## Kommentare

- 2026-12-21 · Luis85 · Fortgesetzt: design, Arbeitsstand mit Haupt-Worktree und zusätzlichen Worktrees für parallele PRs, projektweite Übersicht und PR-Detailseite. Keine neuen Blocker oder Feedbackanfrage.
- 2026-12-21 · Schnellprüfung nach Merge von main (`npm run check:fast -- 3054bbca8`) fehlgeschlagen. Hauptprozess und Tests meldeten `TS2307: Cannot find module 'fast-check'`. Nach Installation der fehlenden Pakete bestand diese Typprüfung. Die Oberfläche meldete `RangeError: Maximum call stack size exceeded` in vue-tsc.
