---
schema_version: 3
id: "pr-feature-server-debug-session-c624fc2"
title: "Debug-Session am laufenden Server: Skill und Befehl"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-29T17:06:14.640Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/server-debug-session"
base: "main"
worktree: ".claude/worktrees/feature-server-debug-session"
created_at: "2026-12-29T17:06:14.640Z"
updated_at: "2026-12-29T17:07:14.193Z"
github:
  number: 417
  url: "https://github.com/MichaelKayos/Minimap/pull/417"
  node_id: "PR_kwDOWAAyNc8AAAABbRRk5A"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3a7e9c69c77f82b96e7a5da5f20d9f8cadf65f06"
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
  additions: 1254
  deletions: 1
  changed_files: 18
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T17:07:11Z"
  updated_at: "2026-12-29T17:07:13Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T17:07:14.193Z"
---

# Debug-Session am laufenden Server: Skill und Befehl

`pr-feature-server-debug-session-c624fc2` · [#417](https://github.com/MichaelKayos/Minimap/pull/417) · Stufe: in-development

## Worum es geht

**Was:** Ein Agent kann sich an den laufenden Server von Minimap hängen, bekommt jedes Problem sofort als eine Zeile gemeldet und misst, wie schnell der Server arbeitet. Der Server läuft dabei unverändert weiter.

**Nutzen:** Bisher schrieb sich jede Session eigene Skripte zum Beobachten und Messen, und eines davon verschwieg über Stunden alle Meldungen. Jetzt gibt es einen Befehl und eine Anleitung, und Messungen lassen sich vergleichen.

**Outcome:** Annahme: Ein langsamer oder abgestürzter Server ist in einer Sitzung untersucht, mit Zahlen statt Vermutungen. Erkennbar daran, dass Sessions keine eigenen Messskripte mehr anlegen.

```mermaid
flowchart LR
  S[Laufender Server] -->|Protokoll| B[npm run server:debug]
  S -->|Werte des Prozesses| B
  B -->|lauschen: je Ereignis eine Zeile| A[Agent mit Skill debug-server]
  B -->|messen und vergleichen| A
  B -->|auswerten| A
  A -->|Befund in einfachen Worten| N[Nutzer]
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/440-debug-session-am-server.md` · gebaut, der Skill ist noch in keiner eigenen Session benutzt

## Von Hand prüfen

- Eine Session bitten: „Starte eine Debug-Session am Server.“ Sie dockt an, lauscht und berichtet.

## Offen

- Last, Speicher und Verbindungen gibt es nur unter Linux. Unter macOS und Windows bleibt das Protokoll; dort nicht ausprobiert.
- Ein echter Absturz ist nur im Test nachgestellt.
- Ereignisse, die Minimap selbst meldet, bleiben Sache von remote-control/311.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Kein Produktcode. Neu: `scripts/server-debug/`, `npm run server:debug`, der Skill `debug-server`, `docs/howto/server-debuggen.md`.
- Liest nur: `main.log` samt voriger Datei, `SingletonLock` und `/proc`. Schreibt nur Messungen unter `artifacts/logs/`.
- Der Skill verbietet, den Server zu beenden oder Zugangsdaten aus dem Profil zu lesen.
- Basis ist `main`, seit #372 dort gemergt ist.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests des Befehls (50), Typprüfung und ESLint der neuen Dateien, Regeltests
- [ ] `npm run quality:change`: örtlich fehlt der Speicher, die CI misst Komplexität und Coverage
- [ ] `node tests/e2e/run.mjs --affected`: entfällt, kein Produktcode
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-server-debug-session-c624fc2 -->

## Kommentare
