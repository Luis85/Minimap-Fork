---
schema_version: 3
id: "pr-docs-statuswoerter-baubar-320cbb3"
title: "Statuswörter „bereit“ und „wartet“ baubar machen"
stage: "refinement"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T20:30:50.631Z"
blocked_by: []
arbeitsstand: null
branch: "docs/statuswoerter-baubar"
base: "main"
worktree: ".claude/worktrees/docs-factory-ablauf"
created_at: "2027-01-01T20:30:50.631Z"
updated_at: "2027-01-01T20:30:50.631Z"
github: null
---

# Statuswörter „bereit“ und „wartet“ baubar machen

`pr-docs-statuswoerter-baubar-320cbb3` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Das Ticket für die Statuswörter „bereit“ und „wartet“ ist fertig zum Bauen: Der angenommene Entwurf ist eingearbeitet, die Grenze zum Folgeticket steht fest.

**Nutzen:** Wer mehrere Chats offen hat, sieht danach am Wort, wo eine neue Antwort liegt und was erledigt ist.

**Outcome:** Annahme: Testende öffnen ohne Suchen den Chat, der sie braucht (Hypothese H2 der Nutzertests).

**Vorhaben:** Minimap rund machen

## Tickets

- `.scratch/remote-control/issues/346-status-bereit-nur-bei-ungelesener-antwort.md` · baubar, offen

## Von Hand prüfen

nichts

## Offen

- Entwurf und Wortlaut liegen auf `arbeit/ux-zielbild-session` und sind noch nicht in `main`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur ein Ticket und die PR-Akte, kein Code.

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
