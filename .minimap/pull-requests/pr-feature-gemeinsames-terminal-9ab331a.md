---
schema_version: 3
id: "pr-feature-gemeinsames-terminal-9ab331a"
title: "Gemeinsames Terminal: vom Handy starten, am Rechner mitschreiben"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-30T18:08:42.015Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/gemeinsames-terminal"
base: "main"
worktree: ".claude/worktrees/feature-gemeinsames-terminal"
created_at: "2026-12-30T18:08:42.015Z"
updated_at: "2026-12-30T18:19:57.422Z"
github:
  number: 427
  url: "https://github.com/MichaelKayos/Minimap/pull/427"
  node_id: "PR_kwDOWAAyNc8AAAABbnWOrQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "949df2a071cec93767a3fe9eb19a1788cab4f080"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 22
    failing_names: []
  additions: 694
  deletions: 0
  changed_files: 9
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:08:46Z"
  updated_at: "2026-12-30T18:19:55Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:19:57.422Z"
---

# Gemeinsames Terminal: vom Handy starten, am Rechner mitschreiben

`pr-feature-gemeinsames-terminal-9ab331a` · [#427](https://github.com/MichaelKayos/Minimap/pull/427) · Stufe: refinement

## Worum es geht

**Was:** Vom Handy startet man ein Terminal auf dem eigenen Rechner. Dort geht das Standardterminal des Systems auf, verbunden mit derselben Shell, und beide Seiten können tippen.

**Nutzen:** Heute lässt sich vom Handy nur das Terminal eines Agenten bedienen. Danach geht unterwegs jeder Befehl, und am Rechner arbeitet man ohne Neustart im gewohnten Terminal weiter.

**Outcome:** Annahme: Wer unterwegs einen Befehl braucht, muss nicht mehr an den Rechner. Erkennbar daran, dass ein am Handy begonnenes Terminal am Rechner weiterbenutzt wird und umgekehrt.

```mermaid
flowchart LR
  H["Handy"] <-->|tippen und sehen| S["Eine Shell in Minimap"]
  T["Standardterminal am Rechner"] <-->|tippen und sehen| S
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/478-shell-im-kern-fuer-geraete.md` · offen, freigegeben, Bau zurückgestellt
- `.scratch/remote-control/issues/479-terminal-am-handy.md` · offen, Clickdummy abgenommen
- `.scratch/remote-control/issues/480-minimap-attach.md` · offen
- `.scratch/remote-control/issues/481-standardterminal-oeffnen.md` · offen

Plan: `.scratch/remote-control/specs/gemeinsames-terminal.md`. Gebaut wird später in einem eigenen PR, zuerst 478.

## Von Hand prüfen

- Clickdummy am echten Handy: `.scratch/remote-control/prototype/gemeinsames-terminal/index.html`, mit Bildschirmtastatur und Zoom mit zwei Fingern.

## Offen

- Nur Plan, Tickets und Clickdummy, kein Code der App. Die Tickets bleiben darum offen und stehen nicht in der Prüfspalte.
- 478 braucht einen Nachtrag zu ADR 0053: Eine freie Shell führt Befehle ohne Freigabe aus. Sie verlangt „Zusatzrechte“, und schon berechtigte Geräte bestätigt der Nutzer einmal am Rechner.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Plan mit 16 Entscheidungen und den Stellen, an denen er früheren widerspricht.
- Vier Tickets und ein Clickdummy mit simulierter Shell, der nichts ausführt.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`: nicht gelaufen, kein Code der App geändert
- [ ] `CI grün` auf dem letzten Commit
- Clickdummy im simulierten Handybrowser bei 320 und 390 Pixeln durchgespielt, ohne Fehler

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-gemeinsames-terminal-9ab331a -->

## Kommentare
