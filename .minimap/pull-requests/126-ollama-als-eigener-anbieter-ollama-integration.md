---
schema_version: 1
number: 126
title: "Ollama als eigener Anbieter (ollama-integration)"
url: "https://github.com/MichaelKayos/Minimap/pull/126"
node_id: "PR_kwDOWAAyNc8AAAABYOIJOg"
state: "open"
draft: false
author: "Luis85"
assignees: []
labels: []
milestone: null
base: "main"
head: "feature/ollama-integration"
head_sha: "7995f87e069c2f1ae4c171dfd135e518761fb28a"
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
  passing: 17
  failing: 1
  pending: 1
  skipped: 8
  failing_names:
    - "Plattform (windows)"
additions: 13923
deletions: 461
changed_files: 275
commits: 100
closing_issues: []
created_at: "2026-12-19T06:43:18Z"
updated_at: "2026-12-20T14:10:54Z"
closed_at: null
merged_at: null
merged_by: null
claim:
  owner: null
  status: "open"
  since: null
  worktree: null
synced_at: "2026-12-20T14:24:08.570Z"
---

# #126: Ollama als eigener Anbieter (ollama-integration)

Ollama wird ein eigener Agentenanbieter; Minimap führt die Agentenschleife selbst ([ADR 0029](docs/adr/0029-ollama-als-eigener-anbieter.md)).

- Bereich `.scratch/ollama-integration/`: Spec mit Entscheidungen G1–G26, Recherche zur Ollama-API, abgenommener Clickdummy
- Tickets 04–11 werden in diesem Zweig in Wellen gebaut; 12 (Abnahme auf drei Systemen) bleibt Handarbeit

Entwurf, bis alle Tickets in der Prüfspalte stehen.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
