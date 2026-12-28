---
schema_version: 3
id: "pr-fix-hauptthread-protokoll-f0df667"
title: "Das Protokoll nennt, was den Hauptprozess blockiert"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-28T18:41:51.201Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/hauptthread-protokoll"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/fix-hauptthread-protokoll"
created_at: "2026-12-28T18:41:51.201Z"
updated_at: "2026-12-28T18:42:29.576Z"
github:
  number: 407
  url: "https://github.com/MichaelKayos/Minimap/pull/407"
  node_id: "PR_kwDOWAAyNc8AAAABa9rtAQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "1de89424c1a55a33fc20fe4cc7f729ef936b3a99"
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
  additions: 402
  deletions: 18
  changed_files: 18
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-28T18:42:25Z"
  updated_at: "2026-12-28T18:42:29Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-28T18:42:29.576Z"
---

# Das Protokoll nennt, was den Hauptprozess blockiert

`pr-fix-hauptthread-protokoll-f0df667` · [#407](https://github.com/MichaelKayos/Minimap/pull/407) · Stufe: in-development

## Worum es geht

**Was:** Reagiert der Hauptprozess der App länger als eine Sekunde nicht, steht das im Protokoll: wie lange, wie viel er dabei rechnete und welche Vorgänge liefen.

**Nutzen:** Lädt eine Seite am Handy zäh, lässt sich danach nachsehen, woran es lag, statt es von außen zu messen.

**Outcome:** Annahme: Die nächste Auslastung der App lässt sich aus `main.log` einem Vorgang zuordnen.

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

`.scratch/remote-control/issues/313-hauptprozess-dauerhaft-ausgelastet.md` · nur das Kriterium zum Protokoll; die Messungen unter Last bleiben offen

## Von Hand prüfen

Nach dem Update der App in `main.log` nach `main-thread.blocked` suchen.

## Offen

- Arbeit ohne Namen, etwa Beobachter im Hintergrund, steht mit Dauer, aber leerer Liste im Protokoll. Zeigt sich das oft, bekommt sie einen Namen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `src/main/diagnostics/main-thread.ts`: ein Zeitgeber alle 250 ms; kommt er zu spät, war der Thread belegt. Eine lange Lücke fast ohne Rechenzeit gilt als Ruhezustand des Rechners.
- Namen kommen vom Router (Kanal), vom Tor der Agenten-API (Operation) und aus dem Zusammenbau (Board, Chats). Es sind nur Namen aus dem Code, keine Inhalte oder Pfade.
- Höchstens zehn Zeilen je Minute, die nächste nennt, wie viele fehlen.
- `NativeComposer.vue` und `SessionDock.vue`: Bedingungen aus der Vorlage geholt, ohne geänderte Anzeige. Zwei Vorlagen lagen seit remote-control/348 über der Schwelle von „Coverage und fallow“.

</details>

## Prüfung

Örtlich grün: Unit-Tests zu Protokoll, Router, Tor und Zusammenbau, ESLint und Format der geänderten Dateien, `quality:change`. Die Typprüfung passt auf diesen Rechner nicht in den Speicher; sie läuft in der CI.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-hauptthread-protokoll-f0df667 -->

## Kommentare
