---
schema_version: 3
id: "pr-docs-projekt-dashboard-ins-47ee382"
title: "Projekt-Dashboard: Plan aus #60 ins Backlog"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-27T21:55:01.018Z"
blocked_by: []
arbeitsstand: null
branch: "docs/projekt-dashboard-ins-backlog"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-27T21:55:01.018Z"
updated_at: "2026-12-27T21:55:01.018Z"
github: null
---

# Projekt-Dashboard: Plan aus #60 ins Backlog

`pr-docs-projekt-dashboard-ins-47ee382` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Der Plan für das Projekt-Dashboard kommt aus #60 ins Backlog: Spezifikation, Research, Clickdummys, vier Tickets und eine Architekturentscheidung. Kein App-Code.

**Nutzen:** Die Idee bleibt auffindbar und lässt sich priorisieren, ohne dass ein veralteter Pull Request offen steht.

**Outcome:** Annahme: Offen sind nur noch Pull Requests, an denen gearbeitet wird.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/projekt-dashboard/issues/01` bis `04` · offen, von `ready-for-agent` auf `needs-triage` gesetzt

## Von Hand prüfen

nichts

## Offen

- Eine erste Fassung ist auf dem Branch `worktree-projekt-dashboard` gebaut und bleibt dort. Übertragen oder neu bauen ist nicht entschieden.
- Der Composer im Dashboard überschneidet sich mit #110.
- Der Bereich gehört zu keinem Epic.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- ADR 0027 des Branches ist hier 0065.
- Nicht übernommen: App-Code, Tests, Texte der README und `.claude/feature-research.config.yaml`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
