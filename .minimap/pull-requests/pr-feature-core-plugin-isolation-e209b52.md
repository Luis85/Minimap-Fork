---
schema_version: 2
id: "pr-feature-core-plugin-isolation-e209b52"
title: "Core Plugin Isolation – Kern-Erweiterungen unabhängig entfernbar machen"
stage: "ideation"
owner: "Luis85"
claim:
  status: "claimed"
  since: "2026-12-22T04:00:17.793Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/core-plugin-isolation"
base: "main"
worktree: ".claude/worktrees/feature-core-plugin-isolation"
created_at: "2026-12-22T04:00:17.793Z"
updated_at: "2026-12-22T04:01:15.093Z"
github:
  number: 305
  url: "https://github.com/MichaelKayos/Minimap/pull/305"
  node_id: "PR_kwDOWAAyNc8AAAABY6lcng"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "claimed"
    - "owner:Luis85"
    - "stage:ideation"
  milestone: null
  head_sha: "43fbc7d46623b63b1451156754e9db4bd1560f44"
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
    skipped: 21
    failing_names: []
  additions: 75
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T04:00:58Z"
  updated_at: "2026-12-22T04:00:59Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T04:01:15.093Z"
---

# Core Plugin Isolation – Kern-Erweiterungen unabhängig entfernbar machen

`pr-feature-core-plugin-isolation-e209b52` · [#305](https://github.com/MichaelKayos/Minimap/pull/305) · Stufe: ideation

## Worum es geht

Optionale Kern-Erweiterungen sollen sich aus dem Quellbaum entfernen lassen, ohne dass die Typprüfung im verbleibenden Kern scheitert. Dieser Entwurf dokumentiert die Diagnose und den vorgeschlagenen Arbeitsumfang. Er ändert weder Produktcode noch CI-Regeln.

## Tickets

Bestehende Arbeiten, deren Restumfang wir zuerst abgleichen sollten.

- `.scratch/erweiterungen/issues/36-design-studio-in-die-erweiterung-umziehen.md` · offen
- `.scratch/erweiterungen/issues/39-kern-tests-ohne-inbox-fakes.md` · Backlog
- `.scratch/erweiterungen/issues/41-texte-der-inbox-im-hauptprozess.md` · in Bearbeitung

## Änderungen

Geplante Reihenfolge nach dem [CI-Lauf auf main](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551).

| Probe | Befund | Vorschlag |
| --- | --- | --- |
| [Systemmonitor](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890268) | Der Test zur Ribbon-Reihenfolge setzt `monitor` voraus. | Die Migration früherer Einstellungen auch ohne registrierten Monitor prüfen. |
| [Worktrees](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890049) | `WorktreeGroup.vue` importiert die entfernte `WorktreeList.vue`. | Die Liste für den Sessionstart im Kern von den optionalen Verwaltungsaktionen trennen. Dateizuordnung entsprechend korrigieren. |
| [Inbox](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890137) | Einstellungen, Tests und ein Prototyp erwarten Inbox-Texte und Komponenten. | Inbox-spezifische Beiträge und Tests der Erweiterung zuordnen. Gemeinsame Einstellungen ohne Inbox prüfen. |
| [Pull Requests](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890059) | Die Dateiliste erfasst nur drei Plugin-Ordner. Auch gemeinsame Abläufe greifen auf die PR-API zu. | Eigene Komponenten und Stores erfassen, Aufrufer im Kern von der optionalen API lösen. |
| [Design-Studio](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890065) | Menü, Befehle und Tests erwarten ein vorhandenes Studio. | Studio-Beiträge über die Registrierung beziehen und die Grenzen aus Ticket 36 nachprüfen. |

## Prüfung

Die fünf Proben scheiterten bereits [vor dem Import-PR](https://github.com/MichaelKayos/Minimap/actions/runs/50885652444). Die ausgegebenen Dateipfade und TypeScript-Fehlercodes stimmen überein. Canvas, Studio-Assistenten und Erweiterungsentwicklung bestehen die Probe.

```text
npm run probe:remove -- <id>
  → temporäre Kopie des Commits
  → Erweiterung und über uses abhängige Erweiterungen entfernen
  → Hauptprozess, E2E und Oberfläche typprüfen
```

- [ ] Alle acht Entfernungsproben bestehen ohne neue pauschale Ausnahmen.
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

Bei deaktivierten Erweiterungen Navigation, Einstellungen und Sessionstart prüfen. Anschließend wieder aktivieren und gespeicherte Anordnungen kontrollieren.

## Offen

Im Architekturgespräch die Zuständigkeit für Worktree-Liste und PR-Aktionen festlegen. Erst wenn alle acht Proben zuverlässig bestehen, über die Aufnahme in die Pflichtprüfung entscheiden.

<!-- minimap-pr: pr-feature-core-plugin-isolation-e209b52 -->

## Kommentare
