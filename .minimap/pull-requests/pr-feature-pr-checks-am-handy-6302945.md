---
schema_version: 3
id: "pr-feature-pr-checks-am-handy-6302945"
title: "Eigene Checks am Handy bedienen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T18:39:43.329Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/pr-checks-am-handy"
base: "main"
worktree: ".claude/worktrees/pr-checks-am-handy"
created_at: "2026-12-30T18:39:43.329Z"
updated_at: "2026-12-30T18:40:07.612Z"
github:
  number: 430
  url: "https://github.com/MichaelKayos/Minimap/pull/430"
  node_id: "PR_kwDOWAAyNc8AAAABbn2Zdw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "87c718cb610b8c2a81a22e1e92803b308192a384"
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
  additions: 661
  deletions: 148
  changed_files: 50
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:40:04Z"
  updated_at: "2026-12-30T18:40:06Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:40:07.612Z"
---

# Eigene Checks am Handy bedienen

`pr-feature-pr-checks-am-handy-6302945` · [#430](https://github.com/MichaelKayos/Minimap/pull/430) · Stufe: in-development

## Worum es geht

**Was:** Eigene Checks eines Pull Requests lassen sich am Handy freigeben, starten und beurteilen.

**Für wen:** Wer einen Pull Request am Handy abnimmt und dort einen eigenen Check angelegt hat. Bisher blieb dieser bei „Wartet auf Freigabe“ stehen, bis ihn jemand am Rechner freigab.

**Nutzen:** Der Weg vom Anlegen bis zum Ergebnis geht ohne Rechner. Der Check läuft in dem Ordner, in dem der Branch liegt, und nur Läufe von dort zählen.

**Outcome:** Annahme: Eigene Checks werden auch dann genutzt, wenn der Mensch nur das Handy dabei hat.

![Gebaute Handyansicht: eigenen Check öffnen, Inhalt prüfen, freigeben, starten und eine Sichtprüfung beurteilen](https://raw.githubusercontent.com/MichaelKayos/Minimap/4645ad86319120dda1687e0e0a32b29d028dde44/alle.png)

Gebaute Handyseite mit Testdaten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/23-pr-checks-am-handy-bedienen.md`

## Von Hand prüfen

- Am Handy an einem Pull Request einen Befehl anlegen, aufklappen, „Freigeben“ wählen, den Inhalt prüfen, freigeben und starten: Das Ergebnis steht danach unter „Prüfungen“.
- Eine Sichtprüfung starten und beurteilen: „Bestanden“ oder „Durchgefallen“ gilt für diesen Commit.

## Offen

- Eigene Checks starten nicht von selbst, auch nicht bei einem neuen Commit.
- Liegt der Branch in keinem Ordner auf dem Rechner, lassen sie sich nicht starten.
- Der Ablauf ist mit Testdaten und Unit-Tests geprüft, aber noch an keinem echten Pull Request gesehen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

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

<!-- minimap-pr: pr-feature-pr-checks-am-handy-6302945 -->

## Kommentare
