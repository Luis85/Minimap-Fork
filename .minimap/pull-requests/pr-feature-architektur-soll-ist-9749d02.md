---
schema_version: 3
id: "pr-feature-architektur-soll-ist-9749d02"
title: "Architektur: Soll und Ist mit Hotzones"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T18:18:11.257Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/architektur-soll-ist"
base: "main"
worktree: ".claude/worktrees/feature-architektur-soll-ist"
created_at: "2026-12-23T18:18:11.257Z"
updated_at: "2026-12-24T08:24:39.495Z"
github:
  number: 344
  url: "https://github.com/MichaelKayos/Minimap/pull/344"
  node_id: "PR_kwDOWAAyNc8AAAABZiyzcw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "eef9e1aac1f9dc2d06f863812409c1283edce052"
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
    passing: 12
    failing: 0
    pending: 0
    skipped: 14
    failing_names: []
  additions: 186
  deletions: 0
  changed_files: 2
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T18:18:59Z"
  updated_at: "2026-12-24T08:24:38Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T08:24:39.495Z"
---

# Architektur: Soll und Ist mit Hotzones

`pr-feature-architektur-soll-ist-9749d02` · [#344](https://github.com/MichaelKayos/Minimap/pull/344) · Stufe: in-development

## Worum es geht

Vergleich der Zielarchitektur mit dem Code auf `914837243` und elf Hotzones mit Verbesserungsbedarf. Die Schichten halten; der Bedarf liegt dort, wo kein Werkzeug prüft, und in wenigen Dateien, durch die viele Änderungen laufen. Der PR hält die Befunde fest, umgesetzt ist noch nichts.

## Tickets

Alle offen, in vorgeschlagener Reihenfolge:

- `.scratch/daten-und-persistenz/issues/02-app-daten-mit-flush-und-bom.md`, danach `03-app-data-meldet-ergebnisse.md`
- `.scratch/prozesse-und-zusammenbau/issues/02-routen-abhaengigkeiten-aus-compose.md` (im Code zum Teil umgesetzt), `03-reihenfolge-im-zusammenbau.md`, `04-fachlogik-aus-dem-zusammenbau.md`
- `.scratch/oberflaechen-architektur/issues/02-view-store-nach-aufgabe-teilen.md`

Die Tickets der übrigen Hotzones stehen im Dokument.

## Änderungen

- `docs/review/architektur-soll-ist-2026-12-23.md`: Schichtenbild, elf Hotzones mit Soll, Ist und Ticket, meistgeänderte Dateien.

## Prüfung

Bisher nur Dokumentation, kein Code geändert. Die beiden Grenzprüfungen `fallow architecture --boundaries` (`.fallowrc.jsonc` und `.fallowrc.main.jsonc`) liefen auf dem Stand von `src` ohne Befund.

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Reihenfolge der Hotzones und die Einordnung als Abweichung oder Druckstelle.

## Offen

- Entscheiden, welche Hotzones in diesem PR umgesetzt werden und welche eigene PRs bekommen.
- `prozesse-und-zusammenbau/02` und `vertrag-und-ipc/05` mit dem Code abgleichen.
- Kein Ticket haben drei der vier Dateien aus Hotzone 5 und die Dateien an der Grenze außerhalb von Git (Hotzone 11).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-architektur-soll-ist-9749d02 -->

## Kommentare

- 2026-12-24, Entscheidungen zur Umsetzung:
  1. Umfang: alle sechs Tickets in diesem Pull Request, nacheinander (daten-und-persistenz/02, 03; prozesse-und-zusammenbau/02, 03, 04; oberflaechen-architektur/02).
  2. Vorwärtsverweise in `compose.ts`: Phasen mit Übergabe. Echte Kreise bleiben begründet und mit einem Test des frühen Aufrufs.
  3. Fachlogik aus `src/main/app/`: in die passende Funktion, Session-Logik zu den Sessions und Anbietern, die Zustellung der Workflows in eine eigene Funktion. Hier entstehen Entscheidung, Einordnung aller Dateien und Folgetickets; verschoben wird später.
