---
schema_version: 3
id: "pr-delivery-system-f-pruefbefehle-8dc2a9e"
title: "Delivery System F: Prüfbefehle aus dem Projekt"
stage: "in-review"
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "delivery-system/f-pruefbefehle-aus-dem-projekt"
base: "delivery-system/e-pr-skills-im-frischen-klon"
worktree: null
created_at: "2026-12-28T13:59:39.569Z"
updated_at: "2027-01-02T11:22:23.212Z"
github:
  number: 10
  url: "https://github.com/Luis85/Minimap-Fork/pull/10"
  node_id: "PR_kwDOWhOD9c8AAAABa4_ieQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-review"
  milestone: null
  head_sha: "0751e133f1ef3fdd88dbbe4282ed93606ea4dcae"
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
  created_at: "2026-12-28T14:07:16Z"
  updated_at: "2027-01-02T11:09:57Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T11:22:23.212Z"
---

# Delivery System F: Prüfbefehle aus dem Projekt

`pr-delivery-system-f-pruefbefehle-8dc2a9e` · [#10](https://github.com/Luis85/Minimap-Fork/pull/10) · Stufe: in-review

## Worum es geht

**Was:** Womit ein Projekt prüft, steht an einer Stelle in `ENVIRONMENT.md`. Die Skills zum Schneiden, Bauen und Belegen lesen es dort.

**Nutzen:** Die drei Skills funktionieren auch in Projekten ohne Minimap und ohne GitHub. Fehlt die Angabe, fragen sie einmal, statt einen Befehl zu erfinden.

**Outcome:** In einem fremden Projekt hat ein Agent damit ein Ticket geschnitten und gebaut, und ein zweiter hat es unabhängig belegt. Ohne die Angabe hat ein Agent vor dem Bauen gefragt.

```mermaid
flowchart LR
  P[Plan] --> S[slice-tickets] --> I[implement-ticket] --> N[prove-pr-done]
  E[ENVIRONMENT.md, Abschnitt Prüfen] -.->|welcher Befehl| S & I & N
```

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/delivery-system/issues/08-pruefbefehle-aus-dem-projekt.md` · vier von fünf Kriterien belegt

## Von Hand prüfen

- `ENVIRONMENT.md`, Abschnitt „Prüfen“: Stimmen die Befehle je Anlass?

## Offen

- Baut auf #9 auf und geht danach nach `main`.
- Ein echtes Ticket in diesem Projekt mit den geänderten Skills fehlt noch. Der Durchlauf mit zwei Factories kann es liefern.
- Die übrigen Skills nennen weiter Befehle dieses Projekts. Sie folgen, wenn sich der Weg bewährt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur `ENVIRONMENT.md`, drei Skills, Ticket, Akte und der Verlauf des Delivery Systems. Kein Code.
- Keine Prüfung entfällt. „Vor dem Push“ steht neu in `implement-ticket`; verlangt war es schon in `AGENTS.md`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests, die Doku, Skills, Tickets und Akten lesen
- [x] `npm run check:push`
- [x] `npm run quality:change` entfällt, kein Code geändert
- [ ] CI auf dem letzten Commit

</details>

## Kommentare
