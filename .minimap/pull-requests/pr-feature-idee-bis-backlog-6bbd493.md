---
schema_version: 3
id: "pr-feature-idee-bis-backlog-6bbd493"
title: "Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T20:37:01.593Z"
blocked_by: []
arbeitsstand: null
branch: "feature/idee-bis-backlog"
base: "main"
worktree: ".claude/worktrees/feature-idee-bis-backlog"
created_at: "2026-12-24T20:37:01.593Z"
updated_at: "2026-12-24T20:37:01.593Z"
github: null
---

# Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats

`pr-feature-idee-bis-backlog-6bbd493` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Am Handy eine Idee beschreiben, sie mit dem Agenten zu einem Entwurf klären und ihren Fortschritt im Backlog verfolgen. Dazu dürfen native Chats, auch vom Handy begonnene, Befehle im Terminal ausführen, mit Rückfrage vor jedem neuen Befehl.

**Nutzen:** Heute braucht der Weg von der Idee zum Pull Request den Rechner, und ein neuer Chat kann ohne Umstellen nur lesen. Danach beginnt beides unterwegs mit einem Satz.

**Outcome:** Annahme: Ideen landen am selben Tag als Draft-PR im Backlog, statt auf den nächsten Platz am Rechner zu warten.

```mermaid
flowchart LR
  A[Idee am Handy] --> B[Klären mit dem Agenten] --> C[Draft-PR] --> D[Autopilot baut] --> E[Backlog zeigt Fortschritt]
  E -- Frage --> B
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/14-clickdummy-idee-bis-backlog.md` · Entwurf angenommen, Design-Review läuft

## Von Hand prüfen

- Vom Handy einen Chat beginnen, einen Befehl erlauben und „Für diese Session erlauben“ wählen

## Offen

- Tickets für den Weg „Idee bis Backlog“ werden nach dem Design-Review geschnitten

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Entscheidungen 1 bis 14 in `.scratch/remote-control/specs/idee-bis-pr.md`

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
