---
schema_version: 3
id: "pr-fix-handyseite-last-0e005b1"
title: "Eine offene Handyseite belastet den Server kaum noch"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T01:52:51.481Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/handyseite-last"
base: "main"
worktree: ".claude/worktrees/fix-handyseite-last"
created_at: "2026-12-31T01:52:51.481Z"
updated_at: "2026-12-31T01:56:39.161Z"
github:
  number: 448
  url: "https://github.com/MichaelKayos/Minimap/pull/448"
  node_id: "PR_kwDOWAAyNc8AAAABbt5j6g"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "07c01410c4f2fccf14ea97b6518845716d4e79cc"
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
  additions: 1113
  deletions: 162
  changed_files: 31
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T01:56:35Z"
  updated_at: "2026-12-31T01:56:37Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T01:56:39.161Z"
features:
  - "performance"
---

# Eine offene Handyseite belastet den Server kaum noch

`pr-fix-handyseite-last-0e005b1` · [#448](https://github.com/MichaelKayos/Minimap/pull/448) · Stufe: in-development

## Worum es geht

**Was:** Der Server liest die Daten der Pull Requests nur noch neu, wenn sich daran etwas geändert hat, statt bei jeder Abfrage des Handys.

**Nutzen:** Wer Minimap am Handy offen ließ, lastete den Rechner dauernd mit einem halben bis ganzen Kern aus, auch wenn nichts geschah. Danach bleibt der Rechner frei für die laufenden Sessions, und die Liste am Handy steht schneller da.

**Outcome:** Bei offener Seite ohne Änderung höchstens 5 % eines Kerns. An einer Testinstanz mit 40 Worktrees gemessen: Chats 2,1 % (vorher 8,2 %), Backlog 6,1 % (vorher 28,4 %). Im Backlog fehlt also noch gut ein Prozentpunkt.

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/performance/issues/18-offene-handyseite-lastet-den-server-aus.md` · gebaut, das Ziel von 5 % ist im Backlog offen
- `.scratch/infrastructure/issues/47-sperre-in-der-cloud-nicht-erkannt.md` · nur notiert, offen

## Von Hand prüfen

- Am Handy den Backlog offen lassen, am Rechner einen Pull Request ändern: Die Änderung erscheint am Handy.
- Nach dem Einspielen die Last des Servers bei offener Handyseite ansehen.

## Offen

- Im Testprojekt lagen keine Chat-Verläufe. Am echten Server kann die Last deshalb höher bleiben als gemessen.
- Der Rest im Backlog sind großenteils frische Sperrprüfungen vor jedem Tickettext. Weniger wird es mit den Ereignissen aus `remote-control/386`.
- In einem Ordner, der sich auflisten, aber nicht betreten lässt, nennt die Liste Pfade aus Texten, die der einzelne Blick sperrt. An die Inhalte führt das nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neu: `record-folders.ts` (beobachtet Aktenordner über den vorhandenen Verteiler) und `workspace-reader.ts` (Lesen zum Zeigen und zum Ändern).
- `RepositoryView.forList()`: Sicht für eine lange Liste, je Ordner eine Frage, gilt für einen Durchgang.
- `DataFolder.credentialsNow()`: Ändert sich die Liste der Zugangsdaten, verfällt alles Gemerkte; ein laufendes Lesen beginnt neu.
- Gemerkt wird nur der Inhalt der Akten, nie, ob etwas gesperrt ist. Wer ändert oder vor einer Wirkung entscheidet, liest frisch.
- Geht eine Meldung verloren, sieht der Server spätestens nach einer Minute selbst nach.
- Der erste Commit (weniger Fragen je Lesen) kann auch allein nach `main`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests der berührten Ordner, Typen des Hauptprozesses, `npm run check:push`
- [x] `npm run quality:change`: kein neuer Befund
- [x] Unabhängiges Gegenlesen mit Schwerpunkt Sperren, Funde behoben
- [ ] `node tests/e2e/run.mjs --affected`: örtlich nicht gelaufen, prüft die CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
<!-- minimap-pr: pr-fix-handyseite-last-0e005b1 -->

## Kommentare
