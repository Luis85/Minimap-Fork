---
schema_version: 3
id: "pr-feature-integration-manager-375c51c"
title: "Integration Management: PR-Stapel mergebar halten"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-27T15:26:22.899Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/integration-manager"
base: "feature/zielarchitektur-umbau-tickets"
worktree: ".claude/worktrees/feature-integration-manager"
created_at: "2026-12-27T15:26:22.899Z"
updated_at: "2026-12-27T15:26:49.326Z"
github:
  number: 396
  url: "https://github.com/MichaelKayos/Minimap/pull/396"
  node_id: "PR_kwDOWAAyNc8AAAABanuT0w"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "9c00e95cf08779a7091f39674c8d51eeda263cae"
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
  additions: 727
  deletions: 7
  changed_files: 20
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T15:26:46Z"
  updated_at: "2026-12-27T15:26:48Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T15:26:49.326Z"
---

# Integration Management: PR-Stapel mergebar halten

`pr-feature-integration-manager-375c51c` · [#396](https://github.com/MichaelKayos/Minimap/pull/396) · Stufe: in-development

## Worum es geht

**Was:** Ein fünfter Agent im Team, das Integration Management. Er hält Pull Requests mergebar, die aufeinander aufbauen, und nimmt fertige Stände an, die eine andere Sitzung auf einem Fork gebaut hat. Dazu gehören sein Ablauf, sein Bericht und ein Befehl, der den ganzen Stapel auf einmal zeigt.

**Nutzen:** Bisher sieht man je Pull Request nur seinen eigenen Weg. Wo der Stapel zurückliegt und welcher Konflikt zuerst gelöst werden muss, sucht man von Hand zusammen, und derselbe Konflikt wird leicht in mehreren Pull Requests gelöst.

**Outcome:** Annahme – ein neuer Stand des Unterbaus kommt durch den ganzen Stapel, ohne dass ein Konflikt zweimal gelöst wird. Erkennbar daran, dass der Befehl nach einer Lieferung für jedes Glied einen nächsten Schritt oder „aktuell“ nennt.

```mermaid
flowchart LR
  L[Lieferant auf dem Fork] -->|fertiger Stand| I[Integration Manager]
  I -->|Prüfung und Frage| N[Nutzer]
  N -->|Ja zu jedem Push| I
  I -->|überträgt| W[Unterster Pull Request]
  W --> G[Pull Requests darüber]
  I -->|Aufträge bei Konflikten| U[Umsetzung]
  U --> G
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 27.12.2026.

## Von Hand prüfen

- `npm run stapel -- 369` aufrufen und mit den Pull Requests auf GitHub vergleichen.
- Den Agenten in der Inbox ansehen und freigeben; er darf nur lesen.
- In einer Sitzung `/integrate-stack 369` starten und die erste Nachricht lesen.

## Offen

- Der Agent ist in der Inbox noch nicht ausprobiert.
- Ein Fork meldet keine Ereignisse; ein Chat muss in Abständen nachsehen.
- Neue Lieferungen findet der Befehl nur auf Branches mit dem Namen `pr-<nr>/uebertrag`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `.minimap/agents/integration-manager.md`; Produkt- und Delivery Management dürfen ihn ansprechen.
- Skill `integrate-stack` mit der Vorlage der Integrationsakte (`integration.md` im Kanal).
- `scripts/stapel/`: Regeln, Lesen und Ausgabe getrennt wie bei `lieferweg`; liest nur. `scripts/lieferweg/lesen.ts` gibt dafür zwei Helfer und zwei Typen heraus.
- Glossar: Integration Manager, PR-Stapel, Lieferung. „Stapel“ allein bleibt die Arbeitsliste eines Rechners.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests zu `stapel` und `lieferweg`: 41 von 41
- [x] ESLint, oxlint und Typen für die eigenen Dateien, Formatprüfung über alles, fünf Regeltests
- [ ] `npm run check:push`: am Stück nicht gelaufen, ESLint über den ganzen Unterbau passt auf dem Rechner nicht in den Speicher
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `npm run quality:change`: nicht gelaufen
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-integration-manager-375c51c -->

## Kommentare
