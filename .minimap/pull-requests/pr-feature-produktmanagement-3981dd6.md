---
schema_version: 3
id: "pr-feature-produktmanagement-3981dd6"
title: "Agententeam: Produkt, Support, Lieferung und Umsetzung"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-26T15:17:55.020Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/produktmanagement"
base: "main"
worktree: ".claude/worktrees/feature-produktmanagement"
created_at: "2026-12-26T15:17:55.020Z"
updated_at: "2026-12-26T15:25:29.768Z"
github:
  number: 391
  url: "https://github.com/MichaelKayos/Minimap/pull/391"
  node_id: "PR_kwDOWAAyNc8AAAABaYp5XA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "d9568b652b8ca79b44269a9b156087d99c516a74"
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
  additions: 1010
  deletions: 10
  changed_files: 19
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T15:25:27Z"
  updated_at: "2026-12-26T15:25:29Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T15:25:29.768Z"
---

# Agententeam: Produkt, Support, Lieferung und Umsetzung

`pr-feature-produktmanagement-3981dd6` · [#391](https://github.com/MichaelKayos/Minimap/pull/391) · Stufe: in-development

## Worum es geht

**Was:** Vier Agenten, die ein Projekt gemeinsam voranbringen. Der Produktmanager ordnet die Arbeit und setzt normale Features mit einem eigenen Team um. Der Support Manager hilft Nutzern und sammelt, was sie stört. Der Delivery Manager bringt große und kritische Pull Requests nach `main`. Factory Worker bauen für beide.

**Nutzen:** Wer mit vielen Agenten entwickelt, ist heute selbst die Schaltstelle: Stand zusammensuchen, Aufträge verteilen, Fehlern in der CI nachgehen, Rückmeldungen sortieren. Danach hat jede dieser Aufgaben einen festen Ansprechpartner, und beim Menschen landet nur, was er entscheiden muss, mit Belegen und Empfehlung.

**Outcome:** Annahme – der Nutzer steuert das Projekt mit kurzen Antworten, auch vom Handy. Erkennbar daran, dass Features vom Ticket bis zum fertigen Pull Request kommen, ohne dass er Aufträge zwischen Sitzungen hin- und herträgt.

```mermaid
flowchart LR
  A[Anwender] <-->|Fragen, Beschwerden, Antworten| S[Support Manager]
  S <-->|Nutzerprobleme, Entscheidungen| P[Produktmanager]
  P -->|normale Features| W[Factory Worker]
  P -->|groß oder kritisch| D[Delivery Manager]
  D -->|Inkremente| W
  P <-->|Ziele, Freigaben| N[Nutzer]
  D <-->|Beratung, Merge| N
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Aufträge des Nutzers vom 26.12.2026.

## Von Hand prüfen

- Die vier Agenten in der Inbox ansehen und freigeben. Die Umsetzung darf in den Projektordner schreiben, die drei anderen lesen nur.
- Dem Produktmanagement eine kleine Aufgabe geben und sehen, ob es sie an die Umsetzung weitergibt.
- `npm run lieferweg -- 391`, `npm run werkbank`, `npm run support` und `npm run lagebild` aufrufen.
- In einer Sitzung `/deliver-pr 391` starten und die erste Nachricht lesen.

## Offen

- Die Agenten sind in der Inbox noch nicht ausprobiert. Delivery Manager, Support und Produktmanagement liefen nur lesend als Probe; ihre 18 Befunde sind eingearbeitet.
- Kein Agent wacht von selbst auf; ein regelmäßiger Bericht braucht einen Autopiloten.
- Der freie Speicher im Lagebild ist nur unter Linux bekannt, sonst steht er unter „Nicht gelesen“.
- Skills und Befehle sind auf dieses Projekt zugeschnitten; in einem anderen fehlen ihnen Teile der Doku und der Skripte.
- `factory` und `factory-worker` kommen auch mit #369; wer später mergt, hat dort kleine Konflikte.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Agenten unter `.minimap/agents/` (`product-manager`, `support-manager`, `delivery-manager`, `factory-worker`), dazu der Subagent `.claude/agents/factory-worker.md`.
- Skills `manage-product`, `decision-brief`, `support-users`, `deliver-pr`, `factory`, `factory-worker`; Codex-Einstieg `minimap-factory-worker`.
- `scripts/lagebild/`, `scripts/lieferweg/`, `scripts/werkbank/`, `scripts/support/`: je Regeln, Lesen und Ausgabe getrennt. Sie lesen nur; scheitert eine Quelle, steht sie als Lücke da.
- `docs/faq.md`: acht geprüfte Antworten mit Beleg. `docs/entscheidungen/`: die Entscheidung zum Weg nach main.
- Kanal zwischen Sitzungen: je Datei ein Schreiber, Format in `manage-product/references/kanal.md`.
- Bereitsetzen, Merge, Release und öffentliche Antworten bleiben beim Nutzer; das steht in jedem Skill.
- Roadmap: „Von unterwegs weiterarbeiten“ nach „Jetzt“, „Agenten und Mensch arbeiten über Minimap zusammen“ nach „Danach“.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run check:push -- --voll`: Format, Typen, oxlint, ESLint, Regeln, Build, `quality:static` grün
- [x] `npx vitest run --project lint`: 1253 von 1253
- [x] `npx vitest run --changed origin/main` (Linux): 26.039 grün, 50 rot in 14 Dateien. Alle scheitern in der Cloud auch ohne diese Änderung (root, altes Git, kein `ssh-keygen`)
- [x] `npm run quality:change`: kein sicherer neuer Befund
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet
- Nicht geprüft: Windows und macOS

</details>


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oWZc3816m3tsVVBcQk

<!-- minimap-pr: pr-feature-produktmanagement-3981dd6 -->

## Kommentare
