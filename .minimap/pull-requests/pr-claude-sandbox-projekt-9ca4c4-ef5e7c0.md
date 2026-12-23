---
schema_version: 3
id: "pr-claude-sandbox-projekt-9ca4c4-ef5e7c0"
title: "Sandbox-Projekt: Spec, Tickets, ADR 0048 und Clickdummy"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T13:51:45.529Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/sandbox-projekt-9ca4c4"
base: "main"
worktree: ".claude/worktrees/sandbox-projekt-9ca4c4"
created_at: "2026-12-20T07:57:16Z"
updated_at: "2026-12-22T14:28:26.976Z"
github:
  number: 278
  url: "https://github.com/MichaelKayos/Minimap/pull/278"
  node_id: "PR_kwDOWAAyNc8AAAABYalkTQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "9e280efa5863eb7c5fafc3c02fc26d2f888c311d"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 21
    failing: 0
    pending: 0
    skipped: 12
    failing_names: []
  additions: 1102
  deletions: 20
  changed_files: 22
  commits: 7
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T07:57:16Z"
  updated_at: "2026-12-22T14:28:23Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T14:28:26.976Z"
---

# Sandbox-Projekt: Spec, Tickets, ADR 0048 und Clickdummy

`pr-claude-sandbox-projekt-9ca4c4-ef5e7c0` · [#278](https://github.com/MichaelKayos/Minimap/pull/278) · Stufe: in-development

## Was

Entwurf des Bereichs **Sandbox-Projekt** (nur Planung, kein Produktcode): ein eingerichtetes Wegwerf-Projekt, das Minimap auf Klick anlegt und beim Beenden löscht.

- Spec: `.scratch/sandbox-projekt/spec.md`, Entscheidungen 1–25 in `specs/sandbox-projekt.md`
- Tickets 01–09: 01 (Clickdummy) geschlossen, 02–06, 08, 09 auf `ready-for-agent` für den Autopilot, 07 (Beispielprojekt) `needs-info`
- ADR 0048: Sandboxes liegen im eigenen Sandbox-Ordner von Minimap (nicht im Temp-Ordner), gelöscht wird nur mit Markierung, ohne Verknüpfungen zu folgen und nie bei fremdem Schreiber; Daten der Anbieter bleiben unberührt (ADR 0028)
- Glossar: Sandbox-Projekt, Sandbox-Ordner, Verwaist
- Clickdummy `.scratch/sandbox-projekt/prototype/start-und-beenden/` (Startseite, verwaiste Sandbox, Rückfrage beim Beenden)

## Hinweise

- ADR-Nummer 0048: ursprünglich 0039, beim Abgleich mit `main` am 2026-12-22 umnummeriert, weil 0039 dort vergeben ist.
- `ENVIRONMENT.md` kommt über die Einrichtung (PR #275), 02 wartet nicht darauf.
- Geprüft: Clickdummy durchgeklickt (alle Zustände, 700 px, Englisch), `vitest --project clickdummy` grün, Typecheck ohne Fehler in den neuen Dateien.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
