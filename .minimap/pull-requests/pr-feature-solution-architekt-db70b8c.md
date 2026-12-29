---
schema_version: 3
id: "pr-feature-solution-architekt-db70b8c"
title: "Solution Architektur: Zielarchitektur prüfen und in Schritten bauen lassen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-28T13:05:51.265Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/solution-architekt"
base: "main"
worktree: ".claude/worktrees/feature-solution-architekt"
created_at: "2026-12-28T13:05:51.265Z"
updated_at: "2026-12-29T01:34:19.888Z"
github:
  number: 406
  url: "https://github.com/MichaelKayos/Minimap/pull/406"
  node_id: "PR_kwDOWAAyNc8AAAABa3-5nw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "37ee9c7b809951134e434d470ad3f2b975db9fb1"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "conflicting"
  merge_state: "dirty"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 2
    failing: 2
    pending: 0
    skipped: 11
    failing_names:
      - "Schnellprüfung / Format, oxlint, fallow und Typprüfung"
      - "Entwurf grün"
  additions: 812
  deletions: 4
  changed_files: 23
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-28T13:08:21Z"
  updated_at: "2026-12-29T01:34:18Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T01:34:19.888Z"
---

# Solution Architektur: Zielarchitektur prüfen und in Schritten bauen lassen

`pr-feature-solution-architekt-db70b8c` · [#406](https://github.com/MichaelKayos/Minimap/pull/406) · Stufe: in-development

## Worum es geht

**Was:** Ein weiterer Agent im Team, die Solution Architektur. Er verantwortet das Architekturdokument samt Entscheidungen und Plänen, vergleicht den Code regelmäßig damit, schreibt einen Verbesserungsplan und lässt die Zielarchitektur in kleinen Schritten bauen. Dazu gehören sein Ablauf, ein Befehl, der zeigt, was fällig ist, und ein wöchentlicher Workflow.

**Nutzen:** Bisher merkt niemand von selbst, dass Dokument und Code auseinanderlaufen: Das Ziel wurde zuletzt vor über 4000 Commits geprüft, und sechs Ziele haben kein Ticket. Danach steht an einer Stelle, was fällig ist und welcher Schritt als Nächstes lohnt.

**Outcome:** Annahme – Dokument und Code bleiben beieinander. Erkennbar daran, dass der Befehl nach einer Runde nichts Fälliges nennt und die Zahl der Regeln ohne Prüfung (heute 27 von 59) von Bericht zu Bericht sinkt.

```mermaid
flowchart LR
  Z[Zielarchitektur] --> P[Konformitätsprüfung]
  C[Code] --> P
  P --> V[Verbesserungsplan]
  V -->|Reihenfolge mit dem Produktmanagement| U[Umsetzung baut einen Schritt]
  U --> C
  P -->|Ziel überholt?| N[Nutzer entscheidet]
  N --> Z
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 28.12.2026.

## Von Hand prüfen

- `npm run architektur` aufrufen und mit dem Abschnitt „Zielarchitektur“ vergleichen.
- Den Agenten in der Inbox ansehen und freigeben; er darf dort nur lesen.
- Den Workflow „Architektur: Konformität prüfen“ im Editor ansehen, veröffentlichen und einschalten.

## Offen

- Agent, Skill und Workflow sind noch nicht in einer echten Runde ausprobiert; die erste Konformitätsprüfung steht aus.
- Der Workflow ist ein Entwurf. Ohne Einschalten prüft nichts von selbst.
- #396 (Integration Management) ändert dieselben Zeilen zu Rollen und Skills; wer als Zweiter kommt, führt sie zusammen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `.minimap/agents/solution-architect.md`; Produktmanagement, Delivery Management und Umsetzung dürfen ihn ansprechen.
- Skill `steer-architecture` mit Vorlagen für Bericht und Architekturakte; er nutzt `target-architecture`, `slice-tickets` und `foundation-review`.
- `scripts/architektur/`: Regeln, Lesen und Ausgabe getrennt; liest nur. `scripts/werkbank/lesen.ts` gibt dafür `ticketDatei` heraus.
- `.minimap/workflows/architektur-konformitaet.bpmn`: Zeitplan alle sieben Tage, eigener Worktree, endet bei einem Menschen.
- Glossar: Solution Architekt, Konformitätsprüfung.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests nach dem Zusammenführen mit `main`: 200 zum Vorhaben, 1640 weitere, die Agenten, Skills und Dokumente lesen
- [x] `npm run check:push`: alles bestanden
- [x] `npm run quality:static`: kein Befund; der doppelte Typname `Angaben` aus dem ersten CI-Lauf heißt hier jetzt `ArchitekturAngaben`
- [x] `npm run architektur` aufgerufen: liest das Dokument und nennt zwei fällige Punkte
- [x] `npm run workflows -- pruefen architektur-konformitaet`: 0 Fehler (vor dem Zusammenführen)
- [ ] `node tests/e2e/run.mjs --affected`: örtlich nicht gelaufen, an der App ändert sich nichts; die CI führt die E2E aus
- [ ] `CI grün` auf dem letzten Commit: Bedingung für den Merge

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-solution-architekt-db70b8c -->

## Kommentare
