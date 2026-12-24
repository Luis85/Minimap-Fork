---
schema_version: 3
id: "pr-claude-startgroesse-erforschen-0154f44"
title: "Einstieg der Oberfläche verkleinern"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T20:56:22.989Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/startgroesse-erforschen-cf143f"
base: "main"
worktree: ".claude/worktrees/startgroesse-erforschen-cf143f"
created_at: "2026-12-24T20:56:22.989Z"
updated_at: "2026-12-24T21:40:47.752Z"
github:
  number: 373
  url: "https://github.com/MichaelKayos/Minimap/pull/373"
  node_id: "PR_kwDOWAAyNc8AAAABZ8CQgw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "333f6147f6be975c9288fb38ba0d913f3c2fa330"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 29
    failing_names: []
  additions: 675
  deletions: 0
  changed_files: 11
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T21:14:56Z"
  updated_at: "2026-12-24T21:40:46Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T21:40:47.752Z"
---

# Einstieg der Oberfläche verkleinern

`pr-claude-startgroesse-erforschen-0154f44` · [#373](https://github.com/MichaelKayos/Minimap/pull/373) · Stufe: in-development

## Worum es geht

**Was:** Minimap lädt vor dem ersten Bild nur noch die Texte, die die Startseite braucht. Alle anderen Texte kommen mit der ersten Ansicht, die sie zeigt. Gebaut ist bisher der erste Schritt, die neue Regel für das Budget.

**Nutzen:** Wer Minimap entwickelt, muss die erlaubte Startgröße nicht mehr bei fast jedem neuen Text anheben und trifft dort nicht mehr auf Merge-Konflikte. Für Nutzer ändert sich nichts Sichtbares.

**Outcome:** Der Einstieg schrumpft von 992.189 auf höchstens 425.000 Bytes, und das Budget steigt in den vier Wochen nach dem Merge höchstens einmal (seit dem 21. Dezember: 13 Änderungen). Ein schnellerer Start ist kein Ziel, die Messungen geben ihn nicht her.

```mermaid
flowchart LR
  subgraph Heute
    A["Start"] --> B["alle Texte, zwei Sprachen"] --> C["erstes Bild"]
  end
  subgraph Danach
    D["Start"] --> E["Texte der Startseite"] --> F["erstes Bild"] --> G["übrige Texte mit der ersten Ansicht"]
  end
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/performance/issues/07-budget-in-stufen.md` · gebaut, wartet auf die CI
- `.scratch/performance/issues/08-texte-mit-einem-leser.md` · offen, wartet auf PR 333
- `.scratch/performance/issues/09-worker-nur-seine-texte.md` · offen
- `.scratch/performance/issues/10-texte-der-erweiterungen-loesen.md` · offen
- `.scratch/performance/issues/11-startseite-eigener-textzugang.md` · offen, nach 10
- `.scratch/performance/issues/12-textmodule-im-einstieg-pruefen.md` · offen, nach 07 und 11

## Von Hand prüfen

nichts

## Offen

- Branches mit einem Budget neben einer Stufe (etwa PR 333 mit 910.000) tragen nach dem Merge 925.000 ein; die Meldung nennt den Wert.
- Ob der Start auf einem ruhigen Rechner gleich schnell bleibt, ist erst nach dem Bau messbar.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Recherche: `.scratch/performance/research/einstieg-verkleinern/bericht.md`
- Plan: `.scratch/performance/specs/einstieg-verkleinern.md`
- Budget: `scripts/lib/entry-budget.mjs` rechnet in Stufen von 25.000 und nennt die passende; Wert 903.000 → 925.000
- Kein Code der App geändert

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run check:push`: alles bestanden
- [x] `npm run quality:change`: kein neuer Befund
- [ ] `npm run check:fast`: 2 Tests rissen unter Last ihre Frist von 5 s, einzeln wiederholt bestanden (einer mit längerer Frist)
- [ ] `Entwurf grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-claude-startgroesse-erforschen-0154f44 -->

## Kommentare
