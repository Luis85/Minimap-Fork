---
schema_version: 3
id: "pr-docs-konformitaet-2026-12-29-52a22f7"
title: "Konformitätsprüfung der Architektur mit Verbesserungsplan"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-29T17:41:26.378Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/konformitaet-2026-12-29"
base: "feature/architektur-kennzahlen"
worktree: ".claude/worktrees/docs-konformitaet-2026-12-29"
created_at: "2026-12-29T17:41:26.378Z"
updated_at: "2026-12-29T17:41:45.839Z"
github:
  number: 419
  url: "https://github.com/MichaelKayos/Minimap/pull/419"
  node_id: "PR_kwDOWAAyNc8AAAABbR4QKQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "f4422c1591d4d869099a9efda0a018c2e77f4e92"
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
  additions: 245
  deletions: 9
  changed_files: 8
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T17:41:42Z"
  updated_at: "2026-12-29T17:41:45Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T17:41:45.839Z"
---

# Konformitätsprüfung der Architektur mit Verbesserungsplan

`pr-docs-konformitaet-2026-12-29-52a22f7` · [#419](https://github.com/MichaelKayos/Minimap/pull/419) · Stufe: in-development

## Worum es geht

**Was:** Die erste Konformitätsprüfung nach dem neuen Ablauf, gelesen auf `3067d0e078`: Bericht, Verbesserungsplan mit fünf Schritten und Startwert der Kennzahlen. Der Abschnitt „Zielarchitektur“ ist nachgezogen und übernimmt zwei Entscheidungen des Nutzers vom 30. Dezember: der Server als Modul (E404) und der Model-Router (ADR 0069). Der Entwurf des Session-Dienstes und Paket 20 folgen jetzt ADR 0067.

**Nutzen:** Es steht fest, wo Code und Ziel auseinandergehen und was zuerst kommt.

**Outcome:** Wichtigster Fund: Das Register der Sessions entfernt ab 500 beendeten Einträgen auch eigene Chats (sessions/104).

**Vorhaben:** Zielarchitektur

## Tickets

- Neu: architecture/167 (`ready-for-agent`, vom Nutzer freigegeben), fünf Bestandslisten für Regeln, die niemand prüft
- Kommentar ergänzt: sessions/103, 104, 110, 111, 126, vertrag-und-ipc/04, vertrag-und-ipc/05

## Von Hand prüfen

- Den [Bericht](https://github.com/MichaelKayos/Minimap/blob/docs/konformitaet-2026-12-29/docs/review/architektur-soll-ist-2026-12-30.md) lesen, vor allem „Verbesserungsplan“

## Offen

- Baut auf #418 auf und kommt erst danach nach `main`.
- Kein zweiter Prüfer; Befund 2 ist aus dem Code gelesen, nicht nachgestellt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

Nur Dokumente und Tickets, kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run quality:static` und neun Regeltests (302 Fälle) grün
- [x] Fünf Tests zu Dokumenten (21 Fälle) grün, keine toten Links in den geänderten Dokumenten
- [ ] `npm run check:fast` nicht gelaufen
- [ ] `node tests/e2e/run.mjs --affected` nicht gelaufen, kein Code geändert
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-konformitaet-2026-12-29-52a22f7 -->

## Kommentare
