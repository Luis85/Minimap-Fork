---
schema_version: 3
id: "pr-fix-bestandslisten-b80ecfc"
title: "Bestandslisten für fünf ungeprüfte Architekturregeln"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:38:29.778Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/bestandslisten-architekturregeln"
base: "docs/konformitaet-2026-12-29"
worktree: ".claude/worktrees/fix-bestandslisten-architekturregeln"
created_at: "2026-12-30T19:38:29.778Z"
updated_at: "2026-12-30T19:42:26.354Z"
github:
  number: 437
  url: "https://github.com/MichaelKayos/Minimap/pull/437"
  node_id: "PR_kwDOWAAyNc8AAAABboyrxw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "d8fd4b8618c28918fd18e6575296d1a34b3e0c98"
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
  additions: 712
  deletions: 11
  changed_files: 7
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:42:22Z"
  updated_at: "2026-12-30T19:42:25Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:42:26.354Z"
---

# Bestandslisten für fünf ungeprüfte Architekturregeln

`pr-fix-bestandslisten-b80ecfc` · [#437](https://github.com/MichaelKayos/Minimap/pull/437) · Stufe: in-development

## Worum es geht

**Was:** Ein Regeltest prüft fünf Architekturregeln, die bisher niemand prüfte: Domäne ohne Vertrag, Routen ohne Uhr, wer lauscht, wer Prozesse startet und wer Namen im Profil kennt.

**Nutzen:** Abweichungen wachsen nicht mehr unbemerkt. Die Importe vom Vertrag in die Domäne waren in fünf Tagen von 83 auf 128 Dateien gestiegen.

**Outcome:** Eine neue Stelle lässt den Test scheitern und wird genannt, eine überholte Zeile auch. Die Listen werden nur kürzer.

**Vorhaben:** Zielarchitektur

## Tickets

- architecture/167

## Von Hand prüfen

- Die sechs Server in `tests/lint/bestand-erlaubt.ts` (`SERVERS`) durchsehen: Adresse und Grund. Das Kriterium ist als kritisch eingestuft.

## Offen

- Baut auf #419 auf und kommt nach ihm.
- Pull Requests mit einer neuen Stelle scheitern nach dem Merge an diesem Test. Am häufigsten trifft das einen neuen Import aus `src/shared/contract/` in der Domäne.
- Grenzen der Suche stehen im Kopf von `tests/lint/bestand.ts`, etwa ein Name, der an einen vorher gemerkten Pfad gehängt wird.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `tests/lint/bestand.ts` sucht im Syntaxbaum, `bestand-erlaubt.ts` und `bestand-domaene-mit-vertrag.ts` halten die Listen, `bestand.test.ts` vergleicht in beide Richtungen und hat gute und schlechte Fälle je Regel.
- Stand: 128 Dateien der Domäne, 2 Routen mit Uhr, 6 Server, kein Prozessstart außerhalb der Adapter, 24 Dateien mit Namen im Profil.
- `docs/architecture.md` nennt den Test bei den fünf Regeln und in der Tabelle der Prüfer.
- Keine Änderung unter `src/`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Regeltest mit 31 Fällen, probeweise auch mit dem neuesten `main`
- [x] ESLint, oxlint und Format auf den neuen Dateien
- [x] `npm run typecheck` (Oberfläche und `src/shared` mit Tests prüft die CI)
- [x] `npm run quality:change`, kein sicherer neuer Befund
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-bestandslisten-b80ecfc -->

## Kommentare
