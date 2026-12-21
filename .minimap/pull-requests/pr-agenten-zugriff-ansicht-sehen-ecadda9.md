---
schema_version: 2
id: "pr-agenten-zugriff-ansicht-sehen-ecadda9"
title: "Agenten-Zugriff: Ansicht sehen, Bildschirmfoto, Minimap steuern (Agenten-API)"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "feature/agenten-zugriff"
  base: "main"
  worktree: null
created_at: "2026-12-20T09:55:35Z"
updated_at: "2026-12-20T14:23:43.266Z"
github:
  number: 280
  url: "https://github.com/MichaelKayos/Minimap/pull/280"
  node_id: "PR_kwDOWAAyNc8AAAABYbfCBA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "49b2066aaa5832bf68935d4879018b61afb04c16"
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
    passing: 1
    failing: 2
    pending: 0
    skipped: 14
    failing_names:
      - "Schnellprüfung / Format, oxlint, fallow und Typprüfung"
      - "CI grün"
  additions: 14605
  deletions: 532
  changed_files: 263
  commits: 70
  closing_issues: []
  updated_at: "2026-12-20T12:11:49Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:23:43.266Z"
---

# Agenten-Zugriff: Ansicht sehen, Bildschirmfoto, Minimap steuern (Agenten-API)

`pr-agenten-zugriff-ansicht-sehen-ecadda9` · [#280](https://github.com/MichaelKayos/Minimap/pull/280) · Stufe: keine

Agenten sehen und steuern Minimap: Agenten in und außerhalb der App sehen die aktuelle Ansicht des Nutzers, machen Bildschirmfotos davon und steuern Minimap über eine Agenten-API (CLI und MCP aus einem Katalog). Feature-Zweig der Session „Agent access to Minimap“; Entwurf, noch in Arbeit (Ticket 08 läuft).

- **Plan:** Spec, Skydive-Recherche, Grilling vom 20. Dezember 2026, ADR 0034, Clickdummy 04 abgenommen.
- **Zusammengeführt:** Spike 03 (Windows), Wellen 1 bis 3 mit den Tickets 05, 06, 07, 14, 15, 15b, 16 und 17 (CLI mit lokaler Tür, Exit-Code 6 „Konflikt“).
- **Offen:** 08 (Server und App-Ansicht, `view.windows`, `view.show`), danach 09 bis 13.
- **Bekannt:** Der letzte schnelle Lauf hatte 5 rote Tests; `plugin-area` scheitert schon auf dem Ausgangszweig, die anderen vier waren einzeln grün. Der SEA-Build der CLI lief nicht (er lädt Node), nur das Bündeln.
- Der Zweig liegt 366 Commits hinter `main`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
