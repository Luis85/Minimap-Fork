---
schema_version: 3
id: "pr-feature-ueberblick-behalten-503abc0"
title: "Überblick behalten: Stand, Roadmap und Erklärdokumente mit keep-overview"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T10:16:58.796Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/ueberblick-behalten"
base: "feature/diagramme-ein-layout-und-veraltete-belege"
worktree: ".claude/worktrees/feature-ueberblick-behalten"
created_at: "2026-12-24T10:16:58.796Z"
updated_at: "2026-12-24T10:32:00.356Z"
github:
  number: 359
  url: "https://github.com/MichaelKayos/Minimap/pull/359"
  node_id: "PR_kwDOWAAyNc8AAAABZyBaTA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "e9a18be840f2c6cb6854b3fa004476d768e9d1d2"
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
    pending: 3
    skipped: 0
    failing_names: []
  additions: 1455
  deletions: 0
  changed_files: 22
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T10:31:56Z"
  updated_at: "2026-12-24T10:31:58Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T10:32:00.356Z"
---

# Überblick behalten: Stand, Roadmap und Erklärdokumente mit keep-overview

`pr-feature-ueberblick-behalten-503abc0` · [#359](https://github.com/MichaelKayos/Minimap/pull/359) · Stufe: in-development

## Worum es geht

Wer den Überblick verloren hat, bekommt ihn mit einer Frage zurück. `npm run ueberblick` berechnet, wo das Projekt steht, was neu ist und was auf den Nutzer wartet. Der Skill `keep-overview` erklärt es in einfachen Worten, stellt höchstens drei Fragen und hält die Antworten in einer Roadmap fest.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/projektkarte/issues/10-kommando-ueberblick.md`: Nachprüfen
- `.scratch/projektkarte/issues/11-roadmap-und-themen.md`: Nachprüfen
- `.scratch/projektkarte/issues/12-skill-keep-overview.md`: gebaut, Belege fehlen noch
- `.scratch/projektkarte/issues/13-roadmap-in-der-app.md`: neu, wartet
- `.scratch/projektkarte/issues/14-sammelabnahme.md`: neu

## Änderungen

- `scripts/ueberblick/`, `scripts/dev/ueberblick.mjs`: das Kommando, nur lesend
- `PULL_REQUEST_TEMPLATE.md`, `start-pr`, `update-pr`, `continue-pr`: Zeile „Vorhaben“ und der Überblick in einer Zeile
- `docs/ueberblick/`: Einstieg, Roadmap (sechs Einträge entschieden am 24.12.2026), erstes Thema, Rückblick auf Woche 51
- `.claude/skills/keep-overview/`: der Skill
- Plan und Entscheidungen: `.scratch/projektkarte/specs/ueberblick-behalten.md`

Baut auf [PR 353](https://github.com/MichaelKayos/Minimap/pull/353) auf (`eli5` und dessen Bilder).

## Prüfung

- [x] `CI grün` auf `d37aa5df6`, mit Unit-Tests und E2E unter Linux (danach nur Tickets und Beschreibung)
- [x] `npm run quality:change`: kein neuer Befund (auf `a7746eb23`)
- [x] Skill einmal mit einem Agenten ohne Vorwissen erprobt, Kritik eingebaut
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Die Roadmap: Stimmt bei jedem Vorhaben das „Fertig, wenn“?

## Offen

- Kein bisheriger Pull Request nennt ein Vorhaben. Bis sie es tun, zählen fast alle als neben der Roadmap.
- Die überarbeitete Fassung des Skills ist nicht erneut erprobt.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-ueberblick-behalten-503abc0 -->

## Kommentare
