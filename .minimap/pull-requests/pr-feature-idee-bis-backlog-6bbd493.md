---
schema_version: 3
id: "pr-feature-idee-bis-backlog-6bbd493"
title: "Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T20:37:01.593Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/idee-bis-backlog"
base: "main"
worktree: ".claude/worktrees/feature-idee-bis-backlog"
created_at: "2026-12-24T20:37:01.593Z"
updated_at: "2026-12-24T22:04:25.671Z"
github:
  number: 372
  url: "https://github.com/MichaelKayos/Minimap/pull/372"
  node_id: "PR_kwDOWAAyNc8AAAABZ7kN5w"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "86a8d91a24d9ef05e4dc4c874dd5392bcc477518"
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
    skipped: 9
    failing_names: []
  additions: 3422
  deletions: 1290
  changed_files: 147
  commits: 10
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T20:39:29Z"
  updated_at: "2026-12-24T22:04:24Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T22:04:25.671Z"
---

# Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats

`pr-feature-idee-bis-backlog-6bbd493` · [#372](https://github.com/MichaelKayos/Minimap/pull/372) · Stufe: in-development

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

- `.scratch/remote-control/issues/14-clickdummy-idee-bis-backlog.md` · Entwurf angenommen, Design-Review eingearbeitet
- `.scratch/remote-control/issues/16-bash-in-nativen-chats.md` · gebaut
- `.scratch/remote-control/issues/17-composer-am-unteren-rand.md` · gebaut
- `.scratch/remote-control/issues/18-zurueck-und-neuladen.md` bis `25-frage-des-autopiloten.md` · geschnitten, noch nicht gebaut

## Von Hand prüfen

- Vom Handy einen Chat beginnen, einen Befehl erlauben und „Für diese Session erlauben“ wählen

## Offen

- Der Weg „Idee bis Backlog“ ist entworfen und geschnitten, aber noch nicht gebaut (18 bis 25)
- Folgeaufträge in der Warteschlange warten bei „Erst fragen“ auf „Senden“; ob sie selbst abgehen sollen, entscheidet der Nutzer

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

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-idee-bis-backlog-6bbd493 -->

## Kommentare
