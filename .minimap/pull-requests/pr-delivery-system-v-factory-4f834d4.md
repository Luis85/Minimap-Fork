---
schema_version: 3
id: "pr-delivery-system-v-factory-4f834d4"
title: "Delivery System V: Factory ausstatten"
stage: "in-review"
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "delivery-system/v-factory-ausstatten"
base: "delivery-system/f-pruefbefehle-aus-dem-projekt"
worktree: null
created_at: "2027-01-02T10:55:59.562Z"
updated_at: "2027-01-02T11:22:23.212Z"
github:
  number: 69
  url: "https://github.com/Luis85/Minimap-Fork/pull/69"
  node_id: "PR_kwDOWhOD9c8AAAABcS7l-Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-review"
  milestone: null
  head_sha: "2d710bc9d66a94250e7d409fbb4a7b4c66a7405a"
  head_repository: null
  cross_repository: null
  maintainer_can_modify: null
  mergeable: null
  merge_state: null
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
  additions: null
  deletions: null
  changed_files: null
  commits: 0
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T11:09:58Z"
  updated_at: "2027-01-02T11:14:24Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T11:22:23.212Z"
features:
  - "delivery-system"
---

# Delivery System V: Factory ausstatten

`pr-delivery-system-v-factory-4f834d4` · [#69](https://github.com/Luis85/Minimap-Fork/pull/69) · Stufe: in-review

## Worum es geht

**Was:** Eine neue Factory erfährt vor dem ersten Ticket, was ihr zum Liefern fehlt und wie sie es nachholt.

**Nutzen:** Falsche Pakete, ein fehlendes Schreibrecht oder ein fehlendes Programm fallen sofort auf und nicht erst beim Bauen oder beim Abgeben. Worktrees holen sich die richtigen Pakete selbst.

**Outcome:** In einer echten Cloud-Session nennt ein Befehl alle Lücken. Ob eine frische Session damit ohne Nachhelfen liefert, zeigt erst der Durchlauf mit zwei Factories.

```mermaid
flowchart LR
  S[Startprompt] --> W[npm run werkbank]
  W -->|etwas fehlt| N[nachholen oder dem Nutzer sagen]
  N --> W
  W -->|bereit| A[erstes Ticket belegen]
```

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/delivery-system/issues/45-subfactory-ausstatten.md` · ein Kriterium belegt, drei brauchen die zwei Läufe des Nutzers

## Von Hand prüfen

- In einer Cloud-Session: `npm run werkbank`

## Offen

- Baut auf #10 auf und geht danach nach `main`.
- Die zwei Läufe in den beiden Cloud-Konten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/werkbank/`: neue Befunde. Das Schreibrecht fragt ein `git push --dry-run` ab, der nichts überträgt.
- `npm run worktree:add` verknüpft die Pakete des Hauptordners nur noch, wenn sie zur Lockdatei passen; sonst läuft dort `npm ci --ignore-scripts`. Skripte aus dem Branch starten nur mit `--install`, denn er kann von Fremden stammen. Electron fehlt ohne sie und lässt sich nachholen.
- `prove-pr-done` liest Prüfbefehle und Fertig-Regeln aus der Basis, damit eine Änderung ihre eigene Abnahme nicht abschwächt.
- `worktree:*` fragt Pull Requests über `gh api` ab. `gh pr` lehnen Cloud-Sessions ab.
- `references/factories.md`, Abschnitt „Ausstatten“.
- **Ausnahme:** Das erzeugte Skript `.claude/skills/claim-pr/pr-record.mjs` (aus #9) steht neben `diagrams.mjs` in den Ausnahmen von ESLint und oxlint. Seinen Quelltext unter `scripts/pr-record/` prüfen dafür jetzt Typprüfung, ESLint, oxlint und fallow. Keine andere Prüfung ist ausgenommen.
- Dieser Stand enthält #9 und #10. Für das Hauptprojekt reicht ein Pull Request mit diesem Kopf.
- Keine Änderung an `src/`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests der Werkbank, Worktrees, Doku, Skills und Akten
- [x] `npm run quality:change`
- [x] `npm run check:push`
- [ ] Voller CI-Lauf auf dem letzten Commit

</details>

## Kommentare
