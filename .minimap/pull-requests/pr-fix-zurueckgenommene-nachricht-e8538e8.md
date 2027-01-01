---
schema_version: 3
id: "pr-fix-zurueckgenommene-nachricht-e8538e8"
title: "Zurückgenommene Nachricht bleibt beim Chat"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T23:07:48.609Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/zurueckgenommene-nachricht"
base: "main"
worktree: ".claude/worktrees/fix-zurueckgenommene-nachricht"
created_at: "2026-12-31T23:07:48.609Z"
updated_at: "2026-12-31T23:10:21.805Z"
github:
  number: 463
  url: "https://github.com/MichaelKayos/Minimap/pull/463"
  node_id: "PR_kwDOWAAyNc8AAAABb9jZrQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "6fce2c7f963724901d645536613602a71a241a95"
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
    skipped: 1
    failing_names: []
  additions: 336
  deletions: 20
  changed_files: 9
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T23:10:18Z"
  updated_at: "2026-12-31T23:10:21Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T23:10:21.805Z"
---

# Zurückgenommene Nachricht bleibt beim Chat

`pr-fix-zurueckgenommene-nachricht-e8538e8` · [#463](https://github.com/MichaelKayos/Minimap/pull/463) · Stufe: in-development

## Worum es geht

**Was:** Nimmt der Nutzer am Handy eine wartende Nachricht zurück, während im selben Feld ein Agent als Empfänger gewählt ist, steht sie wieder beim Chat. Der angefangene Text an den Agenten bleibt in dessen Entwurf.

**Nutzen:** Kein Text geht mehr versehentlich an den falschen Empfänger.

**Outcome:** Was im Feld steht, gehört immer zum angezeigten Empfänger.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/534-zurueckgenommene-nachricht-beim-richtigen-empfaenger.md` · gebaut

## Von Hand prüfen

- Am Handy in einem Chat mit einer nicht zugestellten Nachricht einen Agenten wählen, etwas schreiben, dann „Zurücknehmen“: Die Nachricht steht im Feld, Empfänger ist der Chat. Den Agenten wieder wählen: Sein Text steht da.

## Offen

- Kommt eine Anfrage, während ein Agent gewählt ist, verschwindet das Feld und mit ihm die Wahl. Danach steht der Text beim Chat, wie bisher.
- Wechselt der Nutzer nach dem Zurücknehmen direkt zu einem anderen Agenten, zeigt das Feld den Text des Chats.
- Blieb beim Senden an den Agenten die Antwort aus und nimmt der Nutzer dann eine Nachricht zurück, kann ein erneuter Versuch doppelt ankommen, wie schon beim Verlassen des Chats.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neu `use-agent-draft.ts`: Der beiseitegelegte Text liegt unter Projekt, Agent und Chat; ein anderer Chat oder eine neue Session zeigt ihn nie.
- Der Text wird beiseitegelegt, bevor die Bezüge der Nachricht dazukommen, denn sie schalten das Feld um.
- Solange eine Nachricht an den Agenten unterwegs ist, sind die Aktionen des Chats gesperrt, auch „Zurücknehmen“; sonst ginge sie doppelt ab.
- Nur Handyseite; an Rechner und Verträgen ändert sich nichts.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Alle Unit-Tests der Handyseite grün
- [x] `npm run quality:change`: kein sicherer neuer Befund
- [x] Unabhängig gegengelesen, zwei Funde behoben
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-zurueckgenommene-nachricht-e8538e8 -->

## Kommentare
