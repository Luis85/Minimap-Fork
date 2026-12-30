---
schema_version: 3
id: "pr-feature-server-als-engine-6136484"
title: "Server als Engine: interaktiv oder im Hintergrund, alles andere ist Client"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-30T21:30:48.342Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/server-als-engine"
base: "main"
worktree: ".claude/worktrees/feature-server-als-engine"
created_at: "2026-12-30T21:30:48.342Z"
updated_at: "2026-12-30T21:33:10.463Z"
github:
  number: 442
  url: "https://github.com/MichaelKayos/Minimap/pull/442"
  node_id: "PR_kwDOWAAyNc8AAAABbqcJHQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "ffaf163f2578b779732310cfd7ee62faf13d23f3"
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
    skipped: 10
    failing_names: []
  additions: 418
  deletions: 3
  changed_files: 18
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T21:30:52Z"
  updated_at: "2026-12-30T21:33:08Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T21:33:10.463Z"
---

# Server als Engine: interaktiv oder im Hintergrund, alles andere ist Client

`pr-feature-server-als-engine-6136484` · [#442](https://github.com/MichaelKayos/Minimap/pull/442) · Stufe: refinement

## Worum es geht

**Was:** Der Minimap Server wird zum Mittelpunkt: App, Terminal, Handy und Agenten verbinden sich mit ihm. Er läuft mit Menü im Terminal oder im Hintergrund, auch ohne die App.

**Nutzen:** Heute endet der Server mit dem Terminal, in dem er gestartet wurde, und blockiert es so lange. Danach startet ein Befehl ihn im Hintergrund, und jede Oberfläche arbeitet am selben Stand weiter.

**Outcome:** Annahme: Niemand muss mehr überlegen, ob App oder Server läuft. Erkennbar daran, dass Handy, Terminal und App ohne Neustart nebeneinander benutzt werden.

```mermaid
flowchart LR
  A["App"] --> S["Minimap Server"]
  C["CLI und Agenten"] --> S
  T["Terminals"] --> S
  H["Handy"] --> S
  S --> P["Sessions, Shells, Projekte"]
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/510-server-im-hintergrund.md` · offen, freigegeben, zuerst
- `.scratch/remote-control/issues/511-status-protokoll-neustart.md` · offen
- `.scratch/remote-control/issues/512-minimap-console.md` · offen
- `.scratch/remote-control/issues/513-schnittstelle-fuer-entwickler-und-agenten.md` · offen
- `.scratch/remote-control/issues/514-fenster-zeigt-gemeinsame-shells.md` · offen
- `.scratch/remote-control/issues/515-kern-ohne-electron-zuschneiden.md` · offen, Untersuchung

Plan: `.scratch/remote-control/specs/server-als-engine.md`. Gebaut wird in eigenen PRs, zuerst 510.

## Von Hand prüfen

- ADR 0071 und die Tabelle der Befehle im Plan lesen.

## Offen

- Nur Plan, ADR und Tickets, kein Code der App. Die Tickets bleiben darum offen und stehen nicht in der Prüfspalte. 510 bis 513 sind freigegeben, 514 und 515 noch nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- ADR 0071 hebt „kein Daemon“ aus ADR 0024 für einen ausdrücklich gestarteten Server auf und ergänzt ADR 0059 um Hintergrund und `minimap console`.
- Neuer Plan und sechs Tickets; 480 bekommt `minimap terminal`; Verweise in 148, 376, 478 und 481.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`: nicht gelaufen, kein Code der App geändert
- [ ] `CI grün` auf dem letzten Commit
- Verweise der neuen Dateien geprüft

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-server-als-engine-6136484 -->

## Kommentare
