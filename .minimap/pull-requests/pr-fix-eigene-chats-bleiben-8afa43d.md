---
schema_version: 3
id: "pr-fix-eigene-chats-bleiben-8afa43d"
title: "Eigene Chats bleiben im Register der Sessions"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T18:51:55.837Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/eigene-chats-bleiben"
base: "main"
worktree: ".claude/worktrees/fix-eigene-chats-bleiben"
created_at: "2026-12-30T18:51:55.837Z"
updated_at: "2026-12-30T18:52:02.707Z"
github:
  number: 433
  url: "https://github.com/MichaelKayos/Minimap/pull/433"
  node_id: "PR_kwDOWAAyNc8AAAABboCXzw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "4ef2916ffe09651610d62994b53b3aae184583bb"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 234
  deletions: 19
  changed_files: 14
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:51:59Z"
  updated_at: "2026-12-30T18:52:02Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:52:02.707Z"
---

# Eigene Chats bleiben im Register der Sessions

`pr-fix-eigene-chats-bleiben-8afa43d` · [#433](https://github.com/MichaelKayos/Minimap/pull/433) · Stufe: in-development

## Worum es geht

**Was:** Das Register der Sessions behält jeden Chat, den Minimap gestartet hat. Die Grenze von 500 beendeten Einträgen gilt nur noch für gefundene fremde Sessions und Shells.

**Nutzen:** Herkunft und Konto alter Chats gehen nicht mehr verloren.

**Outcome:** Mit 600 eigenen und 600 fremden Sessions bleiben alle eigenen und die 500 jüngsten fremden, auch nach einem Neustart.

**Vorhaben:** Zielarchitektur

## Tickets

- sessions/104

## Von Hand prüfen

- App mit dem vorhandenen Profil starten: Die Liste der Sessions sieht aus wie vorher.

## Offen

- Je Startweg ein eigener Test für Handy, Autopilot und Workflow; getestet sind die gemeinsamen Wege darunter.
- Mit 5.000 eigenen Einträgen dauert eine Änderung mit Speichern 82 ms im Hauptprozess. Ein Vorschlag steht im Ticket. `sessions.list` ist nicht gemessen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neues Feld `own` am Eintrag (`session-record.ts`), gesetzt an jedem Startweg. Fehlt es, ist die Zeile älter und bleibt.
- `session-retention.ts`: Die Grenze zählt nur Shells und Sessions mit `own: false`.
- Zwei bestehende Tests hielten die alte Regel fest und prüfen jetzt fremde Sessions.
- `docs/breaking-changes.md` nennt das Feld und den Rückweg: Eine ältere Fassung kürzt wieder auf 500.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Verwandte Unit-Tests: 1795 bestanden, 7 übersprungen
- [x] ESLint und oxlint auf den geänderten Dateien
- [x] `npm run typecheck` (Oberfläche und `src/shared` mit Tests prüft die CI)
- [x] `npm run quality:change`, kein sicherer neuer Befund
- [ ] `node tests/e2e/run.mjs --affected` nicht gelaufen
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-eigene-chats-bleiben-8afa43d -->

## Kommentare
