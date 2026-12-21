---
schema_version: 2
id: "pr-handbuch-in-minimap-lesen-d4c7021"
title: "Handbuch in Minimap lesen, durchsuchen und aus der Arbeit heraus öffnen"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "feature/user-manuals"
  base: "main"
  worktree: null
created_at: "2026-12-18T04:38:04Z"
updated_at: "2026-12-20T14:24:17.320Z"
github:
  number: 109
  url: "https://github.com/MichaelKayos/Minimap/pull/109"
  node_id: "PR_kwDOWAAyNc8AAAABX7e5Eg"
  state: "open"
  draft: false
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "65daea43ab28e067a1d4bd2e748379c2246ae5bc"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 13
    failing: 0
    pending: 0
    skipped: 7
    failing_names: []
  additions: 4532
  deletions: 102
  changed_files: 118
  commits: 40
  closing_issues: []
  updated_at: "2026-12-18T05:17:52Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:24:17.320Z"
---

# Handbuch in Minimap lesen, durchsuchen und aus der Arbeit heraus öffnen

`pr-handbuch-in-minimap-lesen-d4c7021` · [#109](https://github.com/MichaelKayos/Minimap/pull/109) · Stufe: keine

## Summary

Das Handbuch ist offline über das Ribbon, die Startseite und die Hilfe neben Sessions, Feature Backlog und Board erreichbar. Einmal Zurück führt zur bisherigen Arbeit.

```text
user-manuals-manifest.json
└── sechs Artikel in elf Sprachfassungen mit lokalen Medien
    └── Handbuch in der App-Sprache, ersatzweise Englisch
        ├── Kategorien und Volltextsuche
        ├── Artikel mit markierten Fundstellen
        └── Gliederung mit aktivem Abschnitt
```

[Anleitung zur Pflege](docs/howto/handbuch.md) · [Spezifikation und Tickets](.scratch/user-manuals/spec.md)

## Evidence

- Vorher fehlte der direkte Weg vom Board in eine Anleitung. Die neue [Offline-Journey](tests/e2e/jobs/07-backlog-steuern/handbuch.e2e.mjs) prüft den Weg vom gefilterten Board über die Suche und den englischen Ersatzartikel zurück zum Hilfe-Symbol.
- Nach dem Abgleich mit main bestanden 106 gezielte Tests in 15 Dateien. In Electron wurden die Ansichten bei 1280, 1030 und 700 Pixeln geprüft.
- Der lokale Windows-Gesamtlauf zeigte unter Last Zeitüberschreitungen und einen Fokusfehler. Die Rückkehr wartet jetzt, bis Vue die Arbeitsansicht wieder eingeblendet hat.

## Merge Danger

**Reversibel.** Das Handbuch liest mitgelieferte Inhalte. Es gibt keine Datenmigration und keine neuen Zugriffe auf Projektdateien.

**Betroffene Bereiche** sind Renderer-Build, Fensterverlauf und Tastenkürzel. Beim Prüfen besonders auf die Rückkehr aus dem Handbuch zu einem offenen Editor und auf die Tastaturnavigation achten.

## Übergaben
