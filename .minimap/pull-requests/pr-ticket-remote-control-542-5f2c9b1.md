---
schema_version: 3
id: "pr-ticket-remote-control-542-5f2c9b1"
title: "Viele Sessions auf einmal halten die App nicht mehr an"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T08:25:40.581Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "ticket/remote-control-542"
base: "main"
worktree: ".claude/worktrees/ticket-remote-control-542"
created_at: "2027-01-02T08:25:40.581Z"
updated_at: "2027-01-02T08:25:40.581Z"
github:
  number: 60
  url: "https://github.com/Luis85/Minimap-Fork/pull/60"
  node_id: "PR_kwDOWhOD9c8AAAABcRYi1w"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "1b95fc2f1542cde8c0f8e8a4386cd79066b253e0"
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
  additions: 527
  deletions: 51
  changed_files: 15
  commits: 0
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T08:25:37Z"
  updated_at: "2027-01-02T08:25:37Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T08:25:40.581Z"
---

# Viele Sessions auf einmal halten die App nicht mehr an

`pr-ticket-remote-control-542-5f2c9b1` · [#60](https://github.com/Luis85/Minimap-Fork/pull/60) · Stufe: in-development

## Worum es geht

**Was:** Zeigt Minimap viele Sessions auf einmal, bleibt es bedienbar, auch wenn die Festplatte gerade beschäftigt ist.

**Nutzen:** Bisher wartete die App für jede Session einzeln auf die Festplatte und stand dabei, bei siebzehn Sessions im schlimmsten Fall mehrere Sekunden. Jetzt speichert sie nebenher und fasst zusammen.

**Outcome:** Der Test mit zwanzig Sessions bleibt auch bei mäßiger Plattenlast unter einer halben Sekunde: vorher 7 von 12 Läufen darüber, nachher keiner.

```mermaid
flowchart LR
  A[17 Sessions erscheinen] --> B{Wer weiß davon?}
  B -->|nur Minimap: eigener Start, Chat| C[sofort sichern]
  B -->|nur beobachtet| D[nebenher und gesammelt sichern]
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/542-halt-beim-start-vieler-sessions.md` · Ursache belegt und behoben; drittes Kriterium offen, die Projektleitung entscheidet über eine Grenze

## Von Hand prüfen

- Ein Projekt mit vielen laufenden Sessions öffnen, während etwas Großes kopiert wird: Das Fenster bleibt bedienbar.

## Offen

- Bei sehr hoher Plattenlast (3 GB am Stück in Dauerschleife, Sichern bis 2 s) lagen 3 von 5 Läufen weiter über 500 ms, aus anderer Ursache: nicht mehr das Sichern des Registers, vermutlich Protokoll und Sperrdatei.
- Nach einem Absturz kann fehlen, was Minimap an fremden Sessions zuletzt nur beobachtete; der nächste Start liest es neu. Eigene Starts, Chats und Kennungen stehen weiter sofort in der Datei.
- In Ruhe ist die längste Pause im Mittel rund 30 ms länger (237 und 268 ms).
- Konflikt mit #30 in `session-register.ts`; #30 schreibt je Start weiter synchron.
- Nur unter Linux geprüft.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `src/main/sessions/save-schedule.ts`: Was warten darf (`isObservation`) und wann gesichert wird. Eine Änderung, die nicht warten darf, nimmt alles Wartende mit.
- `AppData.updateBehind` mit `adapters/app-data/update-behind.ts`: Entwurf samt `fsync` nebenher; unter der Sperre nur Vergleich und Umbenennen. Schrieb inzwischen jemand, beginnt es mit dessen Inhalt neu, nach drei Versuchen am Stück.
- `session-register.ts`: `flush` ist in Zusammenstellen und Nacharbeit geteilt; der synchrone Weg bleibt.
- Kein `fsync` entfällt, das Format der Datei bleibt.
- `tests/e2e/support/main-pauses.mjs`: Fehlen Stichproben, nennt die Meldung auch die Funktion, in der der Thread wartete. Die Grenze von 500 ms ist unverändert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`: 45 rot, dieselben 45 auf dem Ausgangspunkt (root, altes Git)
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`, `npm run quality:static`
- [ ] `CI grün` auf dem letzten Commit: erst, wenn der Pull Request bereit ist
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZnGNaxZEmZKoKNP8z
<!-- minimap-pr: pr-ticket-remote-control-542-5f2c9b1 -->

## Kommentare
