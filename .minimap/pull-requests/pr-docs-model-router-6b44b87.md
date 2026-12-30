---
schema_version: 3
id: "pr-docs-model-router-6b44b87"
title: "Model-Router und Server in der Zielarchitektur"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T14:44:06.645Z"
blocked_by: []
arbeitsstand: null
branch: "docs/model-router"
base: "main"
worktree: ".claude/worktrees/docs-model-router"
created_at: "2026-12-30T14:44:06.645Z"
updated_at: "2026-12-30T14:44:06.645Z"
github: null
---

# Model-Router und Server in der Zielarchitektur

`pr-docs-model-router-6b44b87` · noch nicht auf GitHub · Stufe: ideation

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

Noch keine.

## Von Hand prüfen

nichts

## Offen

- Welche Aufgabentypen es gibt, wo die Regeln liegen und was bei Ausfall oder erschöpftem Kontingent geschieht.
- Was die Web-App über Remote Control hinaus kann.
- `oxlint` lief lokal nicht durch (abgebrochen, vermutlich zu wenig Speicher); die CI muss es zeigen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer ADR `0069-model-router-im-kern`.
- Plan Zielarchitektur: E404 bis E407, dazu Einträge unter „ADRs“ und „Offen“.
- E2, E14 und E17 gelten weiter: kein eigener Hintergrunddienst.
- `docs/architecture.md` ist noch nicht nachgeführt.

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

🤖 Generated with [Claude Code](https://claude.com/claude-code)
