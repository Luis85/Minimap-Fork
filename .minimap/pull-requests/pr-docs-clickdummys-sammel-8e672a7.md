---
schema_version: 3
id: "pr-docs-clickdummys-sammel-8e672a7"
title: "Drei Clickdummys zu Remote Control nach main bringen"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T10:22:28.410Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/clickdummys-sammel"
base: "main"
worktree: ".claude/worktrees/feature-integration-manager"
created_at: "2026-12-29T10:22:28.410Z"
updated_at: "2026-12-29T10:27:52.726Z"
github:
  number: 413
  url: "https://github.com/MichaelKayos/Minimap/pull/413"
  node_id: "PR_kwDOWAAyNc8AAAABbKlsOg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "ab038506bcfa07c4b180f18db4ec6b01dabb430e"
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
  additions: 6563
  deletions: 0
  changed_files: 67
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T10:27:49Z"
  updated_at: "2026-12-29T10:27:52Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T10:27:52.726Z"
---

# Drei Clickdummys zu Remote Control nach main bringen

`pr-docs-clickdummys-sammel-8e672a7` · [#413](https://github.com/MichaelKayos/Minimap/pull/413) · Stufe: in-review

## Worum es geht

**Was:** Die Clickdummys Gedankenbaum (#385), User Feedback (#390) und Zielbild (#386) kommen mit ihren Akten nach `main`. Kein Code der App ändert sich.

**Nutzen:** Wer ein Konzept zu Remote Control in `main` liest, kann den Entwurf dazu direkt öffnen. Bisher führten die Verweise ins Leere.

**Outcome:** Annahme – neue Pull Requests zu diesen Themen beginnen auf `main`, ohne die drei alten Branches zu brauchen.

**Vorhaben:** neben der Roadmap

## Tickets

Keine eigenen. Der Rest aus #412.

## Von Hand prüfen

- `npm run clickdummy -- remote-control/pr-stack` starten: Liste, Karte und Pfad öffnen sich mit Kopf und Zurück-Knopf.
- Zielbild nach seiner README bauen: Im Chat eine Nachricht schreiben und senden, bei laufendem Chat und leerem Feld „Unterbrechen“.

## Offen

- Die drei Clickdummys wurden nach der Umstellung nicht neu gebaut und nicht im Browser angesehen, nur ihre Typen sind geprüft.
- Das Eingabefeld im Zielbild ist vereinfacht: ohne Menü am Plus, ohne Suche nach Einträgen, Anhänge nur mit ihrem Namen.
- In #385, #386 und #390 zeigen dieselben Dateien noch auf Bausteine aus #372. Wer dort `main` nachzieht, behält die Fassung aus `main`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Je ein Commit übernimmt Ordner und Akte unverändert, mit dem Quellcommit in der Nachricht. Kein Commit aus #372 ist enthalten.
- Ein eigener Commit löst die Abhängigkeit von #372: `prototype/teile/` enthält Kopf, Hinweiszeile, Fuß und Stile der Handyseite als Momentaufnahme und ein vereinfachtes Eingabefeld.
- `zielbild/main.ts` importiert `@nuxt/ui` und `@iconify/vue`. Beide liegen nur im Installationsordner des Clickdummys, darum zweimal `@ts-ignore` mit Begründung.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Vue-Typen der drei Clickdummys, ohne installiertes Nuxt UI und mit Gegenprobe
- [x] Unit-Tests zu Skripten, Regeln und Konzepten (150 Dateien)
- [ ] `npm run check:fast`: am Stück nicht gelaufen, der Rechner hat dafür zu wenig Speicher; die CI prüft es
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-clickdummys-sammel-8e672a7 -->

## Kommentare
