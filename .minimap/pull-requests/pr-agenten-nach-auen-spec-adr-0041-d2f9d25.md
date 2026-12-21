---
schema_version: 2
id: "pr-agenten-nach-auen-spec-adr-0041-d2f9d25"
title: "Agenten nach außen: Spec, ADR 0041, Tickets 69–73"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand:
  branch: "claude/agenten-nach-aussen"
  base: "main"
  worktree: null
created_at: "2026-12-20T09:02:36Z"
updated_at: "2026-12-20T14:23:45.103Z"
github:
  number: 279
  url: "https://github.com/MichaelKayos/Minimap/pull/279"
  node_id: "PR_kwDOWAAyNc8AAAABYbFD2g"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "19e8211d2e1220096c37266c62a4de153451137c"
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
    passing: 3
    failing: 0
    pending: 0
    skipped: 14
    failing_names: []
  additions: 248
  deletions: 0
  changed_files: 8
  commits: 5
  closing_issues: []
  updated_at: "2026-12-20T09:26:31Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:23:45.103Z"
---

# Agenten nach außen: Spec, ADR 0041, Tickets 69–73

`pr-agenten-nach-auen-spec-adr-0041-d2f9d25` · [#279](https://github.com/MichaelKayos/Minimap/pull/279) · Stufe: keine

Die Agenten aus `.minimap/agents/` sollen auch in Agenten-Werkzeugen außerhalb der App zur Verfügung stehen, so wie Claude Code `.claude/agents/` liest. Gegenstück zu den Workflows als Skills (#276, ADR 0035). Nur Doku, gegrillt am 20. Dezember 2026 (G1 bis G15).

- **Recherche** (`.scratch/agents-actors-and-personas/research/agenten-nach-aussen/agenten-dateien.md`): Es gibt keinen gemeinsamen Agenten-Ordner. `.claude/agents/` lesen Claude Code, VS Code/Copilot und Cursor; Codex braucht `.codex/agents/*.toml`, Gemini CLI `.gemini/agents/`.
- **ADR 0041 (beschlossen):** Das Profil bleibt die eine Quelle. Daraus erzeugte Kopien mit Marker, geschrieben nur auf Klick nach einem Diff, Zustand als Wort (*nicht eingerichtet*, *aktuell*, *veraltet*, *abweichend*, *verwaist*, *fremd*), nie weitere Rechte.
- **Spec** `specs/agenten-nach-aussen.md` mit den Entscheidungen G1 bis G15 und der Abbildung der Felder.
- **Tickets 69–73:** 69, 70 und 72 an den Autopilot übergeben; 71 bei der Person (Clickdummy zuerst, wartet auch auf #275); 73 `needs-info` bis zur Agenten-API.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
