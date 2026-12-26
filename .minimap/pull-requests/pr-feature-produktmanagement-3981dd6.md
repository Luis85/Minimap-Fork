---
schema_version: 3
id: "pr-feature-produktmanagement-3981dd6"
title: "Produktmanagement: Lagebild, Vorlagen und Kanal zwischen Sessions"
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

# Produktmanagement: Lagebild, Vorlagen und Kanal zwischen Sessions

`pr-feature-produktmanagement-3981dd6` · [#391](https://github.com/MichaelKayos/Minimap/pull/391) · Stufe: in-development

## Worum es geht

**Was:** Ein Befehl zeigt in wenigen Sekunden, wie es um die Lieferung steht und was auffällt. Zwei Skills und ein Agent machen daraus Lageberichte, eine Reihenfolge für die Umsetzung und Entscheidungsvorlagen. Mehrere Sessions stimmen sich über Dateien ab, von denen jede nur einen Schreiber hat.

**Nutzen:** Wer viele Agenten nebeneinander steuert, sucht den Stand heute aus CI, Pull Requests und einzelnen Chats zusammen. Danach steht er auf einer Seite, und was nur ein Mensch entscheiden kann, liegt mit Belegen und Empfehlung bereit.

**Outcome:** Annahme – der Nutzer steuert die Arbeit vom Handy mit kurzen Antworten, ohne selbst in CI, Pull Requests oder Sessions nachzusehen. Der erste Lauf fand, dass 26 von 27 offenen Pull Requests an einem hängen.

```mermaid
flowchart LR
  F[Feedback] --> P[Produktmanagement]
  L[Lagebild: CI, PRs, Sessions] --> P
  P -->|Reihenfolge| U[Umsetzung]
  U -->|Stand, Fragen| P
  P -->|Bericht, Vorlage| N[Nutzer]
  N -->|Entscheidung| P
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 26.12.2026.

## Von Hand prüfen

- `npm run lagebild` und `npm run lagebild -- --html` im Hauptordner aufrufen.
- Den Agenten „Produktmanagement“ in der Inbox ansehen und freigeben, dann nach der Lage fragen.

## Offen

- Der Agent wacht nicht von selbst auf; ein regelmäßiger Bericht braucht einen Autopiloten oder remote-control/124.
- Der freie Speicher ist nur unter Linux bekannt, sonst steht er unter „Nicht gelesen“.
- Der Agent arbeitet nur lesend und ist in der Inbox noch nicht ausprobiert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/lagebild/`: Regeln (`lage.ts`), Kanaldateien (`kanal.ts`), Lesen (`lesen.ts`), Ausgabe (`ausgabe.ts`). Liest nur; scheitert eine Quelle, steht sie als Lücke da.
- Skills `manage-product` und `decision-brief`, Agent `.minimap/agents/product-manager.md`.
- `docs/entscheidungen/` ist neu, mit der ersten Entscheidung zum Weg nach main.
- Roadmap: „Von unterwegs weiterarbeiten“ nach „Jetzt“, „Agenten und Mensch arbeiten über Minimap zusammen“ nach „Danach“.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>


🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-produktmanagement-3981dd6 -->

## Kommentare
