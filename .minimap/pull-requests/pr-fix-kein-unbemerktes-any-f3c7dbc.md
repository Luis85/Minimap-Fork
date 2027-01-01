---
schema_version: 3
id: "pr-fix-kein-unbemerktes-any-f3c7dbc"
title: "Kein unbemerktes any in src: fünf Regeln werden Fehler"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T20:48:30.429Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/kein-unbemerktes-any"
base: "feature/lint-verbesserungsliste"
worktree: ".claude/worktrees/fix-kein-unbemerktes-any"
created_at: "2027-01-01T20:48:30.429Z"
updated_at: "2027-01-01T20:48:54.827Z"
github:
  number: 474
  url: "https://github.com/MichaelKayos/Minimap/pull/474"
  node_id: "PR_kwDOWAAyNc8AAAABcKrE-Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "6538fdb52a5abdbf33ccbfd7ce5e5f3e74d8bcda"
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
    pending: 2
    skipped: 0
    failing_names: []
  additions: 221
  deletions: 73
  changed_files: 50
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T20:48:51Z"
  updated_at: "2027-01-01T20:48:54Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T20:48:54.827Z"
---

# Kein unbemerktes any in src: fünf Regeln werden Fehler

`pr-fix-kein-unbemerktes-any-f3c7dbc` · [#474](https://github.com/MichaelKayos/Minimap/pull/474) · Stufe: in-development

## Worum es geht

**Was:** An 68 Stellen in `src` floss ein Wert ohne Typ (`any`) aus Node, `JSON.parse` oder der Standardbibliothek weiter, ohne dass es auffiel. Sie sind jetzt eng typisiert. Die fünf Regeln dagegen sind in `src/**/*.ts` Fehler.

**Nutzen:** Ein `any` schaltet die Typprüfung für alles ab, was daraus entsteht. Neue solche Stellen fallen ab jetzt in der CI auf.

**Outcome:** `lint:liste` nennt diese fünf Regeln nicht mehr; der App-Code bleibt frei von unbemerktem `any`.

**Vorhaben:** Codequalität, Ticket quality/42. Baut auf #473 auf.

## Tickets

- [quality/42](https://github.com/MichaelKayos/Minimap/blob/fix/kein-unbemerktes-any/.scratch/quality/issues/42-kein-unbemerktes-any-in-src.md): Kein unbemerktes `any` im App-Code

## Von Hand prüfen

Nichts. Das Verhalten soll gleich bleiben.

## Offen

- 40 der 108 Meldungen waren Fehlalarme: oxlint kann Importe von `.vue`-Dateien nicht auflösen und hält sie für `any`. In den Dateien, die solche Importe sammeln (`main.ts`, `phone/main.ts`, `use-views.ts`, `plugins/*/index.ts`), sind die fünf Regeln deshalb aus. `vue-tsc` prüft sie weiter. Ein allgemeiner Typ für `*.vue` würde falsch geschriebene Pfade verdecken.
- `.vue`-Dateien prüfen die fünf Regeln nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neu: `bytesOf` in `src/shared/util/async-iterable.ts` prüft beim Lesen eines Stroms jedes Stück; Text statt Bytes ist ein Fehler. Genutzt beim Laden von Bildern, bei Aufträgen vom Handy und beim Verwerfen von Dateien.
- `createMainThreadWatch`: `named` und `namedAll` teilen sich `watchedPart`; vorher verdeckte `any`, dass die Namen nicht zum Typ passten.
- Der Rest sind Typangaben ohne neues `as` außer `as const`. Ein vorhandenes `as AsyncComponentLoader` ist enger geworden.
- Der Test der Liste prüft nun auch die Regeln, die nur für `src` gelten.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:push`
- [ ] Unit-Tests der geänderten Dateien
- [ ] oxlint und Typprüfung in der CI
- [ ] `CI grün` auf dem letzten Commit

</details>


🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-kein-unbemerktes-any-f3c7dbc -->

## Kommentare
