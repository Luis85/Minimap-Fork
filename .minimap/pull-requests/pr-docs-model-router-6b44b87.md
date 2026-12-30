---
schema_version: 3
id: "pr-docs-model-router-6b44b87"
title: "Model-Router und Server in der Zielarchitektur"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-30T14:44:06.645Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/model-router"
base: "main"
worktree: ".claude/worktrees/docs-model-router"
created_at: "2026-12-30T14:44:06.645Z"
updated_at: "2026-12-30T17:45:43.297Z"
github:
  number: 423
  url: "https://github.com/MichaelKayos/Minimap/pull/423"
  node_id: "PR_kwDOWAAyNc8AAAABbj8jNQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:ideation"
  milestone: null
  head_sha: "34de5de0c90f98fa931afb48e9558b2ff037fe5c"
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
  additions: 129
  deletions: 0
  changed_files: 3
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T14:44:10Z"
  updated_at: "2026-12-30T14:44:13Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T14:44:14.062Z"
---

# Model-Router und Server in der Zielarchitektur

`pr-docs-model-router-6b44b87` · [#423](https://github.com/MichaelKayos/Minimap/pull/423) · Stufe: in-review

## Worum es geht

**Was:** Zwei Richtungsentscheidungen sind festgehalten: Ein Server stellt den Kern von Minimap allen Oberflächen bereit, und ein Model-Router soll später Aufgaben automatisch an den passenden KI-Anbieter geben. Gebaut wird hier noch nichts.

**Nutzen:** Heute wählt man den Anbieter für jede Aufgabe selbst. Später übernimmt das Minimap nach sichtbaren Regeln, und was lokal bleiben muss, bleibt lokal.

**Outcome:** Annahme: Aufgaben landen ohne Handarbeit beim passenden Anbieter, und die Wahl wird selten überstimmt.

```mermaid
flowchart LR
  UI["Electron-App, Web-App, Remote Control, CLI, MCP"] <--> S
  subgraph S["Server"]
    K["Kern mit Model-Router (geplant)"]
  end
  S <--> P["Plugins"]
  P <--> X["Externe Systeme"]
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/agent-providers/issues/47-wahlregel-des-model-routers.md` · bereit, erster Schritt
- `.scratch/agent-providers/issues/48-anbieter-melden-ort-eignung-und-abrechnung.md` · bereit, nach 47
- `.scratch/agent-providers/issues/49-regeln-und-lokal-bleiben-als-einstellungen.md` · offen, wartet auf Triage
- `.scratch/agent-providers/issues/50-model-router-vor-der-harness-laufzeit.md` · offen, wartet auf Triage
- `.scratch/agent-providers/issues/51-ausfall-und-leeres-kontingent.md` · offen, wartet auf Triage
- `.scratch/agent-providers/issues/52-aufgabentyp-am-composer.md` · offen, wartet auf Triage
- `.scratch/agent-providers/issues/53-regeln-des-model-routers-bearbeiten.md` · offen, wartet auf Triage

## Von Hand prüfen

nichts

## Offen

- Was die Web-App über Remote Control hinaus kann.
- Abweichung von `DEFINITION_OF_DONE.md`: Die Tickets stehen nicht in der Prüfspalte, weil dieser PR nur Plan und Tickets liefert.
- `oxlint` lief lokal nicht durch (Speicher und Zeitgrenze); die CI muss es zeigen. `check:fast` und E2E liefen auf dem letzten Commit nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer ADR `0069-model-router-im-kern`.
- Plan Zielarchitektur: E404 bis E411 und A29, dazu Einträge unter „ADRs“ und „Offen“.
- E2, E14 und E17 gelten weiter: kein eigener Hintergrunddienst.
- `docs/architecture.md` ist noch nicht nachgeführt.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`: keine Befunde
- [x] `npm run format:check`: bestanden
- [x] Tests, die Doku und Tickets lesen: 818 bestanden
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-model-router-6b44b87 -->

## Kommentare
