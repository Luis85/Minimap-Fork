---
schema_version: 3
id: "pr-feature-session-nachrichten-13eefc7"
title: "Nachrichten zwischen Sessions: Stand, Entscheidungen und zwei Lücken"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-30T18:02:26.239Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/session-nachrichten"
base: "main"
worktree: ".claude/worktrees/feature-session-nachrichten"
created_at: "2026-12-30T18:02:26.239Z"
updated_at: "2026-12-30T18:03:49.838Z"
github:
  number: 426
  url: "https://github.com/MichaelKayos/Minimap/pull/426"
  node_id: "PR_kwDOWAAyNc8AAAABbnRFlw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "a597c9c8def3e2674fc404c5cd01d40a2b1ca023"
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
  additions: 270
  deletions: 3
  changed_files: 8
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:03:46Z"
  updated_at: "2026-12-30T18:03:49Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:03:49.838Z"
features:
  - "agent-inbox"
  - "minimap-agenten"
  - "remote-control"
---

# Nachrichten zwischen Sessions: Stand, Entscheidungen und zwei Lücken

`pr-feature-session-nachrichten-13eefc7` · [#426](https://github.com/MichaelKayos/Minimap/pull/426) · Stufe: refinement

## Worum es geht

**Was:** Ein Plan, der zeigt, wie Agenten einander schreiben und auf Ereignisse warten können: was es schon gibt, was geplant ist und was fehlt. Dazu zwei neue Tickets und geschärfte Regeln für Nachrichten zwischen Chats. Gebaut wird hier noch nichts.

**Nutzen:** Heute trägt man Nachrichten von Hand von einem Chat in den anderen. Bisher standen die Pläne dazu an mehreren Stellen und widersprachen sich bei Freigabe und Grenzen.

**Outcome:** Annahme: Ein Agent richtet einem anderen Chat etwas aus, und der Nutzer gibt es nur noch frei.

```mermaid
flowchart LR
  A["Agent in Chat A"] -->|"Nachricht, mit Freigabe"| P["Post von Minimap"]
  P -->|"sobald B frei ist"| B["Agent in Chat B"]
  B -->|"eine Antwort"| P
  P --> A
```

**Vorhaben:** Agenten und Mensch arbeiten über Minimap zusammen

## Tickets

- `.scratch/agent-inbox/issues/73-spike-session-im-terminal-wecken.md` · neu, bereit
- `.scratch/minimap-agenten/issues/01-dauerhafte-abos-eines-agenten.md` · neu, wartet auf Klärung und die Laufzeit der Agenten
- `.scratch/remote-control/issues/253-agent-schreibt-gezielt-einer-session.md` · Kriterien geändert, bereit
- `.scratch/sessions/issues/86-sessions-schreiben-uebergabe-unter-sessions-und-post-zwische.md` · Kommentar ergänzt, wartet auf andere

## Von Hand prüfen

nichts

## Offen

- Vorerst wird nichts davon gebaut. Wenn es losgeht, kommt 253 zuerst; den Platz im Plan für den Stapel trägt die Projektleitung ein.
- Ob Watcher und dauerhafte Abos dieselbe Regel sind, ist vor dem Bau von minimap-agenten/01 zu klären.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Plan `.scratch/agent-inbox/specs/session-nachrichten.md`, verlinkt in den Specs von `agent-inbox` und `minimap-agenten`.
- 253, vom Nutzer am 30.12.2026 entschieden: eine Antwort je Nachricht statt sechs Zügen, Freigabe je Zielsession für höchstens acht Stunden, dazu Hinweise, die keinen Lauf starten.
- Zielarchitektur: E412 ergänzt E39, E413 ergänzt E50.
- Nur Dokumentation und Tickets, kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:push` · Format und Regeltests grün, danach am Speicher des Rechners abgebrochen; den Rest prüft die CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

`check:fast`, E2E und `quality:change` entfallen: Es ändern sich nur Markdown-Dateien.

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-session-nachrichten-13eefc7 -->

## Kommentare
