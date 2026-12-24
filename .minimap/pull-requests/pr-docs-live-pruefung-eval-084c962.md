---
schema_version: 3
id: "pr-docs-live-pruefung-eval-084c962"
title: "Live-Prüfung: Was der Befehl eval annimmt"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T03:31:42.961Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/live-pruefung-eval"
base: "main"
worktree: null
created_at: "2026-12-24T03:31:42.961Z"
updated_at: "2026-12-24T03:32:05.812Z"
github:
  number: 349
  url: "https://github.com/MichaelKayos/Minimap/pull/349"
  node_id: "PR_kwDOWAAyNc8AAAABZrzC6A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "971ad3e422e46415e7811ecd5507b8547d91adef"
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
  additions: 57
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T03:32:02Z"
  updated_at: "2026-12-24T03:32:05Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T03:32:05.812Z"
---

# Live-Prüfung: Was der Befehl eval annimmt

`pr-docs-live-pruefung-eval-084c962` · [#349](https://github.com/MichaelKayos/Minimap/pull/349) · Stufe: in-development

## Worum es geht

`docs/howto/live-pruefung.md` zeigt `npm run live -- eval "…"`, sagt aber nicht, was der Befehl annimmt. Wer dort `await` oder mehrere Anweisungen schreibt, bekommt einen Fehler oder ein leeres Ergebnis. Die Anleitung soll es in höchstens drei Sätzen nennen. Zugleich dient dieser Pull Request als Probelauf der Autopiloten aus [Pull Request 333](https://github.com/MichaelKayos/Minimap/pull/333).

Zu tun:

- In `docs/howto/live-pruefung.md` beim Absatz zu `click`, `fill` und `text` ergänzen, was `eval` annimmt: ob nur ein Ausdruck oder auch mehrere Anweisungen gehen, ob ein Promise abgewartet wird und wie `await` geht. Dazu ein kurzes Beispiel im Fließtext.
- Jede Aussage an `scripts/dev/live.mjs` und am Verhalten von `page.evaluate` mit einem Text belegen, nicht raten.
- Sonst nichts ändern, vor allem nicht `scripts/dev/live.mjs`.

## Tickets

- keine

## Änderungen

- `docs/howto/live-pruefung.md`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

- nichts

## Offen

- nichts

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-live-pruefung-eval-084c962 -->

## Kommentare
