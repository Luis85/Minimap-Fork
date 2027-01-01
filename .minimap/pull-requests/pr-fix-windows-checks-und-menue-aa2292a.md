---
schema_version: 3
id: "pr-fix-windows-checks-und-menue-aa2292a"
title: "Unter Windows sind Checks wieder zu sehen, und die erste Antwort im Terminal zählt"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T07:27:45.692Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/windows-checks-und-menue"
base: "main"
worktree: ".claude/worktrees/fix-windows-checks-und-menue"
created_at: "2026-12-31T07:27:45.692Z"
updated_at: "2026-12-31T07:27:52.524Z"
github:
  number: 453
  url: "https://github.com/MichaelKayos/Minimap/pull/453"
  node_id: "PR_kwDOWAAyNc8AAAABbxqCew"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "d1e78f83d4125a29e7b6cb982b9a62f30dc5a9a3"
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
  additions: 513
  deletions: 32
  changed_files: 17
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T07:27:49Z"
  updated_at: "2026-12-31T07:27:52Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T07:27:52.524Z"
---

# Unter Windows sind Checks wieder zu sehen, und die erste Antwort im Terminal zählt

`pr-fix-windows-checks-und-menue-aa2292a` · [#453](https://github.com/MichaelKayos/Minimap/pull/453) · Stufe: in-development

## Worum es geht

**Was:** Zwei Fehler unter Windows sind behoben: Agenten und Handy sehen wieder, wie ein Check ausging und ob er von selbst startet. Und eine Rückfrage des Servers im Terminal nimmt gleich die erste Antwort an.

**Nutzen:** Bisher lief ein Check unter Windows durch, sein Ergebnis fehlte aber. Im Terminal verschwand die erste Antwort ohne ein Wort, erst die zweite zählte.

**Outcome:** Die drei Abläufe, die im Nachtlauf unter Windows rot waren, laufen dort zuverlässig, je dreimal hintereinander.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/26-laeufe-unter-windows-ausgeblendet.md` · gebaut
- `.scratch/remote-control/issues/517-erste-eingabe-nach-dem-menue.md` · gebaut

## Von Hand prüfen

nichts

## Offen

- Ohne Menü (`TERM=dumb`) kann unter Windows vermutlich weiter eine Antwort verloren gehen, wenn eine Frage kurz vor ihrem Erscheinen zugeht. Erteilt wird dabei nichts; steht im Ticket 517.
- In einem Diagnoselauf brach auf der Handyseite einmal eine Verbindung ab (`ERR_CONNECTION_ABORTED`). Die Ursache ist offen; kommt es wieder vor, gibt es ein eigenes Ticket.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `library-seen.ts`: Die Fassung eines Checks heißt `checks:<name>@…` und ist keine Datei. Unter Windows galt der Name als unklar und damit als gesperrt. Liegt unter genau diesem Namen nichts im Ordner der Workflows, zählt jetzt der Ordner.
- Die Regel für Minimaps Datenordner (`data-folder/rule.ts`) ist unverändert. Lässt sich der Ordner nicht lesen, gilt die bisherige Antwort.
- Neu `terminal-mode.ts`: Menü und Rückfrage teilen sich die Betriebsart des Terminals und schalten einmal um statt zweimal. Keine Wartezeit; vorher Getipptes erteilt weiter nichts.
- `minimap-serve-host.ts` gibt beiden dieselbe Betriebsart, ein Test hält das fest.
- Unabhängig gegengelesen, zuerst die Sperre: kein Befund ab P2.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run typecheck`, `npm run check:push`
- [x] `npm run quality:change`
- [ ] Windows: die drei E2E-Dateien, je dreimal
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-windows-checks-und-menue-aa2292a -->

## Kommentare
