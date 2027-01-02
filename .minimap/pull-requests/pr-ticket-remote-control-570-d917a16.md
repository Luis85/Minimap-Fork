---
schema_version: 3
id: "pr-ticket-remote-control-570-d917a16"
title: "Die Roadmap in der App lesen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T10:13:20.942Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "ticket/remote-control-570"
base: "main"
worktree: ".claude/worktrees/ticket-remote-control-570"
created_at: "2027-01-02T10:13:20.942Z"
updated_at: "2027-01-02T10:13:56.970Z"
github:
  number: 66
  url: "https://github.com/Luis85/Minimap-Fork/pull/66"
  node_id: "PR_kwDOWhOD9c8AAAABcSZGCw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "6da496053152804173fa31303bacda58e27cf05a"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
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
  additions: 3014
  deletions: 326
  changed_files: 167
  commits: 0
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T10:13:45Z"
  updated_at: "2027-01-02T10:13:55Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T10:13:56.970Z"
---

# Die Roadmap in der App lesen

`pr-ticket-remote-control-570-d917a16` · [#66](https://github.com/Luis85/Minimap-Fork/pull/66) · Stufe: in-development

## Worum es geht

**Was:** Minimap kann die Roadmap eines Projekts lesen und sagt zu jedem Vorhaben, warum es sich lohnt, worauf es wartet und wie weit seine Tickets sind. Eine Ansicht dafür gibt es noch nicht.

**Nutzen:** Wer wissen will, was als Nächstes kommt, braucht heute ein Terminal. Damit ist der Weg frei, es am Handy und in der App zu zeigen. Agenten können schon jetzt danach fragen, und alle bekommen dieselben Zahlen wie der bisherige Befehl.

**Outcome:** Annahme: Niemand muss mehr im Terminal nachsehen, was gerade zählt. Erkennbar daran, dass die Ansicht am Handy ohne eigenes Rechnen auskommt.

```mermaid
flowchart LR
  R[Roadmap] --> L[ein Leser und Rechner]
  T[Tickets] --> L
  P[Plan eines Release] --> L
  L --> A[App, Handy, Agenten]
  L --> B[npm run ueberblick]
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/570-roadmap-fuer-app-und-skript-gleich-lesen.md` · gebaut, Kriterien offen bis zum grünen Lauf

## Von Hand prüfen

- In einem Projekt mit Roadmap `minimap roadmap read` aufrufen und mit `npm run ueberblick` vergleichen.

## Offen

- Fork #15 muss vorher nach `main`: Dieser Stand baut darauf auf, sein Inhalt steht bis dahin mit im Vergleich.
- Gemergte und offene Pull Requests liest die App noch nicht. Die Antwort sagt das unter `missingSources`; nur der Befehl nennt sie.
- Die Handyseite fragt noch nicht danach. Das Tor beantwortet die Frage eines gekoppelten Handys, den Weg im Server der Seite baut remote-control/569.
- `AGENT_API_VERSION` ist 1.28, weil #45 (1.26) und #56 (1.27) voraussichtlich vorher nach `main` gehen. Mit #56 entsteht ein Konflikt an dieser Zahl und an einer Zeile in `docs/breaking-changes.md`.
- Mit Worktrees zählt die App wie das Board die Fassung aus dem Worktree, der Befehl nur den ausgecheckten Ordner. Die Zahlen können dann verschieden sein.
- Nur unter Linux geprüft; macOS und Windows laufen nachts.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Format und Rechnung stehen rein in `src/shared/roadmap/` (`parser.ts`, `progress.ts`), aus `scripts/ueberblick/` verschoben und übersetzt. Das Skript gibt den Zahlen nur noch ihre deutschen Namen und rechnet die Pull Requests dazu.
- Neu im Katalog: `roadmap.read` (Stufe „Sehen“), für Fenster, CLI, Agenten und gekoppelte Geräte derselbe Handler. Gründe: `roadmap-missing`, `roadmap-unreadable`, dazu `outside-scope` und `credential-file`.
- Gelesen wird über den Dienst `board` und `agentView`: Was Minimaps Datenordner verbirgt, fehlt Agenten auch in den Zahlen.
- Zwei freiwillige Felder je Vorhaben: **Wartet auf:** und **Release:**. Mit Release zählt dessen Umfang; fehlt die Plandatei, weicht nichts auf die Bereiche aus.
- Jede Zahl nennt mit `basis`, woher sie stammt. Fehler eines Vorhabens stehen bei ihm unter `problems`.
- `src/shared/releases/scope.ts` rechnet jetzt auch mit einem Teil der Ticketfelder; `planFolder` zog nach `src/shared/releases/folder.ts`.
- `PROJECT_KIT_OPERATIONS` ist dieselbe Änderung wie in #56, damit `kernel-operations.ts` unter der Grenze bleibt.
- `scripts/lib/draft-tests.mjs`: derselbe Commit wie Fork #59.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run typecheck`, `npm run quality:change`, `npm run quality:static`
- [x] Unit-Tests der berührten Ordner: 21.778 grün, 6 rot, dieselben 6 auf `origin/main` (Git und SSH dieser Maschine)
- [ ] `npm run check:push`: alles grün bis auf oxlint über alle Dateien, das hier am Speicher abbricht; über die geänderten Dateien ohne Befund
- [ ] `node tests/e2e/run.mjs --affected`: nicht lokal, läuft in der CI
- [ ] `Entwurf grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z
<!-- minimap-pr: pr-ticket-remote-control-570-d917a16 -->

---
_Generated by [Claude Code](https://claude.ai/code)_

## Kommentare
