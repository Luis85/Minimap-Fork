---
schema_version: 3
id: "pr-docs-idee-lokale-checks-42e3448"
title: "Lokale Checks über die Workflow Runtime"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T11:58:52.888Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/idee-lokale-checks"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-29T11:58:52.888Z"
updated_at: "2026-12-29T13:32:57.871Z"
github:
  number: 414
  url: "https://github.com/MichaelKayos/Minimap/pull/414"
  node_id: "PR_kwDOWAAyNc8AAAABbL-TjA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "17828021f9a3043c42d45529ba630cea922a7720"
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
    skipped: 9
    failing_names: []
  additions: 3353
  deletions: 88
  changed_files: 107
  commits: 16
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-29T13:32:57Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T13:32:57.871Z"
---

# Lokale Checks über die Workflow Runtime

`pr-docs-idee-lokale-checks-42e3448` · [#414](https://github.com/MichaelKayos/Minimap/pull/414) · Stufe: in-review

## Worum es geht

**Was:** Lokale Checks: YAML-Dateien in `.minimap/checks/`, die auf ein Skript oder auf weitere Checks zeigen. Die Workflow Runtime führt sie aus, Nutzer und Agenten starten sie von Hand. Dieser PR trägt Plan und Umsetzung.

**Schon gebaut:**
- Checkdefinitionen lesen und prüfen (01).
- Befehle und Skripte können ihren Exit-Code als Ergebnis liefern, für alle Workflows (02).
- Checks und Gruppen, auch verschachtelt, laufen als gewöhnliche Workflows, auch ohne Fenster: `checks.list`, `checks.inspect`, `checks.run`, `checks.cancel`, `checks.results` (04). Eine Freigabe gilt für genau diesen Inhalt von YAML-Datei und Skript; nur ein Mensch erteilt sie.
- Agenten lesen Läufe und Auslöser mit einem Aufruf: `workflows.list-runs`, `workflows.show-run`, `workflows.list-triggers` (10).
- ADR 0067: Checks als Kern-Erweiterung, angenommen (12).

**Noch nicht:** automatischer Start am Pull Request, Metriken und eigene Oberfläche.

**Nutzen:** Ein Projekt kann seine Pull Requests prüfen, ohne auf eine CI zu warten oder eine zu haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/` 01, 02, 04, 10, 12 · gebaut, in Prüfung
- `.scratch/checks/issues/` 03, 05 bis 09 und 11 · offen

## Von Hand prüfen

- `.minimap/checks/lint.yaml` mit `run: <skript>.mjs` anlegen, unter **Workflows** den Check öffnen, freigeben und starten. Dieser Weg im Fenster ist noch nicht geprüft.
- Danach `minimap checks run --name=lint` und `minimap checks results --name=lint`.
- Im Editor eines Workflows an einem Skriptschritt „Exit-Code als Ergebnis“ einschalten.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-idee-lokale-checks-42e3448 -->

## Kommentare
