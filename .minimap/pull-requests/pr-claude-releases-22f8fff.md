---
schema_version: 3
id: "pr-claude-releases-22f8fff"
title: "Releases: Spec, ADR 0042 und Tickets"
stage: "in-development"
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
updated_at: "2026-12-24T08:48:54.721Z"
github:
  number: 284
  url: "https://github.com/MichaelKayos/Minimap/pull/284"
  node_id: "PR_kwDOWAAyNc8AAAABYcuNmQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-development"
  milestone: null
  head_sha: "83f5d0083ad22fb3bb2d24ae3e1863d8465b3557"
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
    passing: 11
    failing: 0
    pending: 13
    skipped: 15
    failing_names: []
  additions: 4220
  deletions: 8
  changed_files: 25
  commits: 8
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T12:25:54Z"
  updated_at: "2026-12-24T08:48:53Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T08:48:54.721Z"
---

# Releases: Spec, ADR 0042 und Tickets

`pr-claude-releases-22f8fff` · [#284](https://github.com/MichaelKayos/Minimap/pull/284) · Stufe: in-development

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
- 2026-12-24 · Luis85 · Verfeinert: D26 (Sammel-Feature für lose Tickets), D27 (Meldungen als `follow_ups`), D28 (Pipeline wartet auf `release-workflow/04`); Dateiformat um `criteria`, `follow_ups` und Release Notes ergänzt; Tickets 02 bis 06 angepasst, 07 bis 13 neu. Bau aller baubaren Tickets freigegeben („Alles Baubare“), 13 wartet.
- 2026-12-24 · Luis85 · Bau gestartet (`implement-feature` auf diesem PR): Wellen 02 → 03, 06 → 04 → 07 → 08 → 05 → 09 → 10 → 11 → 12, Schreiber nacheinander (Rechner unter Last, 28 GB frei, 22 Kerne); 13 geparkt (wartet auf `release-workflow/04`). Neu genutzte Fähigkeiten: keine.
