---
schema_version: 3
id: "pr-fix-akten-dauernd-gelesen-0411b3d"
title: "Der Server liest die Akten der Pull Requests nicht mehr ununterbrochen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T15:49:52.089Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/akten-dauernd-gelesen"
base: "main"
worktree: ".claude/worktrees/fix-akten-dauernd-gelesen"
created_at: "2026-12-31T15:49:52.089Z"
updated_at: "2026-12-31T15:51:44.776Z"
github:
  number: 457
  url: "https://github.com/MichaelKayos/Minimap/pull/457"
  node_id: "PR_kwDOWAAyNc8AAAABb4O0hA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "0e100c5d2acbe411c9f75644c35fe5f52d627736"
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
    pending: 1
    skipped: 0
    failing_names: []
  additions: 1115
  deletions: 45
  changed_files: 29
  commits: 7
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T15:51:41Z"
  updated_at: "2026-12-31T15:51:44Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T15:51:44.776Z"
---

# Der Server liest die Akten der Pull Requests nicht mehr ununterbrochen

`pr-fix-akten-dauernd-gelesen-0411b3d` · [#457](https://github.com/MichaelKayos/Minimap/pull/457) · Stufe: in-development

## Worum es geht

**Was:** Der Server las in Ruhe alle paar Sekunden sämtliche Akten der Pull Requests in allen Arbeitskopien. Jetzt liest er nur, was sich geändert hat.

**Nutzen:** Weniger Last auf dem Rechner, auf dem der Server läuft. Vorher gemessen: 106 % eines Kerns und 538.000 Leseaufrufe in 30 Sekunden.

**Outcome:** In Ruhe höchstens 5 % eines Kerns. Das misst die Projektleitung nach dem Einspielen; dass die gefundene Stelle die ganze Last erklärt, ist bis dahin vermutet.

Ohne Bild: An der Oberfläche ändert sich nichts.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/538-server-rechnet-dauernd-an-den-akten.md` · gebaut, Messung am Server offen
- `.scratch/remote-control/issues/539-pruef-worktrees-mit-unveraenderten-akten.md` · neu, nur festgehalten

## Von Hand prüfen

- Nach dem Einspielen die Last des Servers in Ruhe über eine Minute messen.

## Offen

- Gibt der Löschschutz einen Worktree frei und scheitert Git danach, liest jeder Versuch alles neu, höchstens alle fünf Minuten.
- Prüf-Worktrees mit unveränderten, älteren Akten bleiben weiter stehen (539, entscheidet der Nutzer).

## Änderungen

<details>
<summary>Für Reviewer</summary>

- **Löschschutz** (`src/main/app/pr-removal.ts`): fragt zuerst den gemerkten Stand. Daraus gilt nur „geschützt“; frei gibt allein ein vollständiges frisches Lesen wie bisher.
- **Takt der Läufe** (`workflows/git/commit-workspace.ts`): Vergebliche Versuche, einen Worktree zu entfernen, werden seltener, höchstens alle fünf Minuten. Ein neuer Stand des Laufs oder ein Neustart versucht es sofort.
- **Projektkarte und Features der Pull Requests** lesen unveränderte Akten nicht mehr neu.
- Das Lesen trägt in der Aufzeichnung Namen: `worktrees.protect-removal`, `pull-requests.records`, `pull-requests.features`, `project-map.read`.
- Der Test des MCP-Clients wartet auf die Portnummer statt nur auf die Datei.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Betroffene Unit-Tests grün, neue vorher rot
- [x] `npm run quality:change` und `npm run check:push`: kein Befund
- [x] Zweimal unabhängig gegengelesen (Zugangsschutz, Löschschutz)
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-akten-dauernd-gelesen-0411b3d -->

## Kommentare
