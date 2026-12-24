---
schema_version: 3
id: "pr-claude-releases-22f8fff"
title: "Releases: Spec, ADR 0042 und Tickets"
stage: "design"
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/releases"
base: "main"
worktree: null
created_at: "2026-12-20T12:25:54Z"
updated_at: "2026-12-24T07:36:36.711Z"
github:
  number: 284
  url: "https://github.com/MichaelKayos/Minimap/pull/284"
  node_id: "PR_kwDOWAAyNc8AAAABYcuNmQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:design"
  milestone: null
  head_sha: "d18146085923bd911c73dc641e539811e5fca34c"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "conflicting"
  merge_state: "dirty"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 3
    failing: 0
    pending: 0
    skipped: 20
    failing_names: []
  additions: 387
  deletions: 0
  changed_files: 9
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T12:25:54Z"
  updated_at: "2026-12-24T07:36:35Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T07:36:36.711Z"
---

# Releases: Spec, ADR 0042 und Tickets

`pr-claude-releases-22f8fff` · [#284](https://github.com/MichaelKayos/Minimap/pull/284) · Stufe: design

Entwurf des Features **Releases** aus dem Grilling: Releases planen und festhalten (Version, Name, geplantes und tatsächliches Datum, Status) und ihren Umfang aus Epics, Features und Tickets bilden.

- Spec `.scratch/releases/spec.md` mit den Entscheidungen D1–D11 und den Festlegungen beim Aufschreiben
- ADR 0042: Releases als Markdown-Dateien im Backlog (`.scratch/releases/plan/<version>.md`)
- Glossar: **Release**, abgegrenzt von der Workflow-Fassung
- Tickets 01–06: 01 Clickdummy (`ready-for-human`), 02–06 `task`

Nur Dokumente, kein App-Code. Bauen, Tags und GitHub-Releases bleiben in der Paket-Pipeline (D2).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben

## Kommentare

- 2026-12-24 · Luis85 · Fortgesetzt: design, Use Cases, User-Flow und Clickdummy der Release-Planung (D14 bis D21)
- 2026-12-24 · Luis85 · Schneller Lauf nach dem Merge von `origin/main` (`npm run check:fast -- d18146085`): Typen und oxlint bestanden; Vitest 1 fehlgeschlagen, 714 bestanden, 6 übersprungen. Fehlgeschlagen: `tests/unit/main/adapters/claude-data/sdk-listing.test.ts › Agent SDK gegen das Fixture-Home › listet die Sessions wie in expected/sessions.json` mit `HookTimeoutError: Hook timed out in 10000ms` (Rechner unter Last, der Zweig ändert dort nichts). Zweiter Lauf über die Entwürfe des Clickdummys: bestanden.
- 2026-12-24 · Luis85 · Schneller Lauf über den Clickdummy (Runde 1): Typen und oxlint bestanden; Vitest 1 fehlgeschlagen, 574 bestanden, 2 übersprungen. Fehlgeschlagen: `tests/unit/main/workflows/monitor/wertstrom.test.ts › geht nach einem Neustart der App von selbst weiter, sobald die Phase beantwortet ist` mit `TestTimeoutError: Test timed out in 30000ms` (parallel liefen Bau und Bildschirmfotos); allein wiederholt: 4 von 4 bestanden.
- 2026-12-24 · Luis85 · Runde 1 des Clickdummys abgenommen: D15 bestätigt, D22 (lose Tickets in einem eigenen Ordner), D23 (Freigabekriterien als Liste mit Ticket-Bezug), D24 und D25 mit abgenommen. Schneller Lauf danach: Typen und oxlint bestanden; Vitest 3 fehlgeschlagen, 572 bestanden, 2 übersprungen, alle drei in `tests/unit/main/ipc/plugins/design-studio/studio-design-systems-delete.test.ts` mit `TestTimeoutError: Test timed out in 5000ms` (Rechner unter Last); allein wiederholt: 12 von 12 bestanden.
