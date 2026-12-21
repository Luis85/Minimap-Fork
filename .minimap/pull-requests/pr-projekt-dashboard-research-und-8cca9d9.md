---
schema_version: 2
id: "pr-projekt-dashboard-research-und-8cca9d9"
title: "projekt-dashboard: Research und Clickdummy (Entwurf)"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "worktree-projekt-dashboard"
  base: "main"
  worktree: null
created_at: "2026-12-14T01:02:18Z"
updated_at: "2026-12-20T14:24:28.613Z"
github:
  number: 60
  url: "https://github.com/MichaelKayos/Minimap/pull/60"
  node_id: "PR_kwDOWAAyNc8AAAABWnBEGQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "cf6bef46e1d8d7742566b7350cb3e9dd2a56f023"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 3
    failing: 2
    pending: 0
    skipped: 8
    failing_names:
      - "Unit-Tests, Build und fallow (Linux)"
      - "CI grün"
  additions: 15154
  deletions: 43
  changed_files: 105
  commits: 25
  closing_issues: []
  updated_at: "2026-12-18T08:43:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:24:28.613Z"
---

# projekt-dashboard: Research und Clickdummy (Entwurf)

`pr-projekt-dashboard-research-und-8cca9d9` · [#60](https://github.com/MichaelKayos/Minimap/pull/60) · Stufe: keine

> **Entwurf:** Der Clickdummy ist Runde 1 und muss noch weiter verfeinert werden. Dieser PR enthält keinen Produktcode.

## Worum es geht

Ein Projekt-Dashboard als neue erste Ansicht im Ordnerfenster. Neuer Bereich `.scratch/projekt-dashboard/` mit Spezifikation, Feature-Research und Clickdummy.

## Inhalt

- **`spec.md`**: Entscheidungen 1–6 und die Kurzfassung des Research.
  - Das Dashboard ist die erste Ansicht, das Raster bleibt als „Alle Sessions“.
  - Eigener Block „Zur Prüfung“, ohne Amber.
  - Git-Angaben sind gewollt; ADR 0016/0017 werden nachgezogen.
  - „Seit deinem Besuch“ vergleicht mit dem letzten Verlassen des Ordners.
- **`research/projekt-dashboard/`**: Feature-Research ITER-01 im Modus deep.
  - Empfehlung: reshape, Zuversicht niedrig.
  - Dossier, Evidenzregister, Opportunity-Baum und Experimente EXP-01 bis EXP-08.
  - Der Validator läuft ohne Fehler durch.
- **`prototype/dashboard/`**: Clickdummy Runde 1 mit den Blöcken Braucht dich, Zur Prüfung, Seit deinem Besuch, Läuft und Stand je Feature.
  - Echte Bereiche dieses Repos, dazu ein Last-Datensatz (`#last`) und Randfälle.
  - Die README erklärt das Durchklicken.

## Offen für die nächsten Runden

- **Zur Prüfung:** Sortierung oder Begrenzung des Blocks. Im Repo liegen rund 390 Tickets in Verify.
- **Seit deinem Besuch:** Eine Arbeit erscheint dort mehrfach (Session, Ticket, Commit, Datei, Worktree). Bündeln je Ticket oder Commits und Dateien erst nach EXP-06.
- **Workspace fortsetzen:** Braucht es den Knopf im Kopf des Dashboards zusätzlich zur Seitenleiste?
- **Commits:** Ein Klick auf einen Commit hat kein Sprungziel.
- **Startseite:** Die Ansicht über alle Ordner fehlt noch.
- **Experimente:** EXP-01 und EXP-02 mit dem Clickdummy durchführen.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
