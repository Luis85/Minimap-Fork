---
schema_version: 3
id: "pr-fix-schutz-vor-datenverlust-1e2abfe"
title: "Schutz vor Datenverlust bei Dateien, Entwürfen und Arbeitsständen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T13:04:55.494Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/schutz-vor-datenverlust"
base: "main"
worktree: ".claude/worktrees/feature-integration-manager"
created_at: "2026-12-29T13:04:55.494Z"
updated_at: "2026-12-29T13:05:03.410Z"
github:
  number: 415
  url: "https://github.com/MichaelKayos/Minimap/pull/415"
  node_id: "PR_kwDOWAAyNc8AAAABbNBzAQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "cbb86f392ff39b0bbe72f051a92e3bc8682cf483"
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
  additions: 8585
  deletions: 1159
  changed_files: 118
  commits: 27
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T13:05:00Z"
  updated_at: "2026-12-29T13:05:03Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T13:05:03.410Z"
---

# Schutz vor Datenverlust bei Dateien, Entwürfen und Arbeitsständen

`pr-fix-schutz-vor-datenverlust-1e2abfe` · [#415](https://github.com/MichaelKayos/Minimap/pull/415) · Stufe: in-review

## Worum es geht

**Was:** Minimap verliert beim Bearbeiten von Dateien, bei Entwürfen und bei Arbeitsständen nichts mehr, wenn sich etwas gleichzeitig ändert, eine Antwort ausbleibt oder das Fenster wechselt.

**Nutzen:** Wer schreibt, behält seinen Text. Beim Senden geht genau der Kontext hinaus, der beim Klick zu sehen war, und genau einmal.

**Outcome:** Annahme – es gibt keine Meldungen mehr über verschwundene oder wiedergekehrte Änderungen.

**Vorhaben:** erstes Release, Phase 1 „Nichts geht verloren“

## Tickets

- `dateien/99`, `dateien/101`
- `native-agent-sessions/120`, `121`, `122`
- `testarchitektur/113`

## Von Hand prüfen

- Eine Markdown-Datei ändern, das Feld schließen und wieder öffnen: Die Änderung ist da. Zurückgenommenes kommt nicht wieder.
- In einem Chat einen Arbeitsstand anhängen und senden: Er steht einmal im Verlauf, genau so wie beim Klick.

## Offen

- Vier kleine Punkte zu `native-agent-sessions/122`: Zustand als Wort beim Warten, eine fehlende Frist nach einem Entwurfskonflikt, der Text der Zeitgrenze, der Vergleich mit einem fremden Lauf. Sie folgen vor 0.1.0.
- Nicht geprüft: echte Anbieter und die Bedienung durch den Nutzer in der App.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Übernommen ist genau `3ce98a1cb2883b98f1adf96152cf5bf7422dfb5b` aus `Luis85/Minimap-Fork` (`arbeit/leitung-phase1-main`), aufgesetzt auf `main` `cb7917d1d4`. Dazu kommt nur diese Akte.
- Keine neuen Abhängigkeiten, keine Änderung an den Workflows, keine neuen Dateiformate.
- Mit dabei: der Clickdummy zum Composer, einige Tickets, die langsame Testdatei zu `factory.mjs` auf drei verteilt (Zeitgrenze unter Windows) und die Zeile zum Design Studio in `plugin-removal.json`, die mit #412 fehlte.
- Keine Textkonflikte mit #372. Sechs Dateien ändern beide.

</details>

## Prüfung

<details>
<summary>Checks auf dem übernommenen Commit</summary>

- [x] Volle CI im Fork unter Linux und Windows. Ein App-Test war unter Windows im ersten Anlauf rot (`agents.halted: delivery-waiting`, kein Zusammenhang gefunden) und im zweiten grün
- [x] `npm run check:push` auf dem übernommenen Commit, durch das Team im Fork
- [x] Jeder Teil unabhängig gegengelesen, alle P1 und P2 behoben
- [ ] macOS: im Fork kein Läufer, prüft die CI hier
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-schutz-vor-datenverlust-1e2abfe -->

## Kommentare
