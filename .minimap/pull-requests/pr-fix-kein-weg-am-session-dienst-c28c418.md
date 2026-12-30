---
schema_version: 3
id: "pr-fix-kein-weg-am-session-dienst-c28c418"
title: "Regel: Kein neuer Weg am Session-Dienst vorbei"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:12:18.258Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/kein-weg-am-session-dienst-vorbei"
base: "main"
worktree: ".claude/worktrees/fix-kein-weg-am-session-dienst-vorbei"
created_at: "2026-12-30T19:12:18.258Z"
updated_at: "2026-12-30T19:13:26.898Z"
github:
  number: 435
  url: "https://github.com/MichaelKayos/Minimap/pull/435"
  node_id: "PR_kwDOWAAyNc8AAAABboXYNQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "a8c1c150f33a80417d50d0f6ab1cafd762eec80f"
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
    skipped: 0
    failing_names: []
  additions: 757
  deletions: 5
  changed_files: 7
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:13:22Z"
  updated_at: "2026-12-30T19:13:25Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:13:26.898Z"
---

# Regel: Kein neuer Weg am Session-Dienst vorbei

`pr-fix-kein-weg-am-session-dienst-c28c418` · [#435](https://github.com/MichaelKayos/Minimap/pull/435) · Stufe: in-development

## Worum es geht

**Was:** Ein Regeltest führt jede Stelle, die heute am künftigen Session-Dienst vorbei arbeitet: wer ins Register schreibt, wer Sessions startet oder fortsetzt und wer sie anhält, freigibt, archiviert oder löscht.

**Nutzen:** Solange der Session-Dienst entsteht, kommt kein neuer Umweg dazu. Jede Zeile nennt das Ticket, das sie abbaut.

**Outcome:** Eine neue Stelle lässt den Test scheitern und wird mit Datei und Aufruf genannt; eine Zeile ohne Stelle ebenso. Die Liste wird nur kürzer.

**Vorhaben:** Zielarchitektur

## Tickets

- sessions/103

## Von Hand prüfen

- Nichts an der App: Unter `src/` ändert sich nur ein Satz in `src/main/sessions/CLAUDE.md`.

## Offen

- Offene Pull Requests, die einen neuen Weg enthalten, scheitern nach dem Merge an diesem Test. Der Weg gehört dann in den Dienst oder mit Ticket in die Liste.
- Grenzen der Suche stehen im Kopf von `tests/lint/session-wege.ts`, etwa ein Cast über `unknown` oder ein zweiter Aufruf desselben Wegs in derselben Datei.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `tests/lint/session-wege.ts` sucht mit den Typen des Compilers, nicht mit Namen: `change`, `open` und `close` heißen viele Funktionen.
- `tests/lint/session-wege-erlaubt.ts` hält die drei Listen. Acht Aufrufe dürfen bleiben und haben einen Grund statt eines Tickets (`KEPT`).
- `tests/lint/session-wege.test.ts`: Vergleich in beide Richtungen, dazu Proben je Form.
- Der Test dauert allein etwa 11 s und braucht gut 1 GB Speicher; unter Last bis zu einer Minute.
- Neu gezählt gegenüber dem Ticket: `sessions/chat-remains.ts`, `device-sessions/native-chat.ts`, `device-sessions/waiting-start.ts`, `sessions/native-verification.ts`, `sessions/native-folder-work.ts`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Regeltest mit 20 Fällen, auch auf dem aktuellen `main`
- [x] Tests zu Dokumenten und Skripten: zusammen 534 bestanden
- [x] ESLint, oxlint und Format auf den neuen Dateien
- [x] `npm run typecheck` vor dem Merge von `main` (Oberfläche und `src/shared` mit Tests prüft die CI)
- [ ] `npm run quality:change` lokal wegen Speichermangel abgebrochen, prüft die CI
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-kein-weg-am-session-dienst-c28c418 -->

## Kommentare
