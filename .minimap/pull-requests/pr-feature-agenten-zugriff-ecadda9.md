---
schema_version: 2
id: "pr-feature-agenten-zugriff-ecadda9"
title: "Agenten-Zugriff: Ansicht sehen, Bildschirmfoto, Minimap steuern (Agenten-API)"
stage: "in-development"
owner: null
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/agenten-zugriff"
base: "main"
worktree: null
created_at: "2026-12-20T09:55:35Z"
updated_at: "2026-12-21T08:04:09.843Z"
github:
  number: 280
  url: "https://github.com/MichaelKayos/Minimap/pull/280"
  node_id: "PR_kwDOWAAyNc8AAAABYbfCBA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-development"
  milestone: null
  head_sha: "1049c9e15c9eb707b11f334ebe2de244acfe634d"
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
    passing: 14
    failing: 0
    pending: 0
    skipped: 17
    failing_names: []
  additions: 18496
  deletions: 788
  changed_files: 335
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T09:55:35Z"
  updated_at: "2026-12-21T08:04:07Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T08:04:09.843Z"
---

# Agenten-Zugriff: Ansicht sehen, Bildschirmfoto, Minimap steuern (Agenten-API)

`pr-feature-agenten-zugriff-ecadda9` · [#280](https://github.com/MichaelKayos/Minimap/pull/280) · Stufe: in-development

Agents can see the user's current view in Minimap, inside and outside the app: they get its description, the windows, and an image of a window. Everything goes through one agent API, defined in a catalog and offered as both CLI and MCP (ADR 0034). This is use case 1, "Sehen, was der Mensch sieht". Draft: the work is complete, and the verification and live checks are still to do.

- **Plan:** spec, Skydive research, the 20 December 2026 grilling, ADR 0034, clickdummy 04 (approved as is), spike 03 (Windows only).
- **Built:**
  - catalog and gate (14);
  - images and annotations on the MCP port (06);
  - access per caller, with the access screens (07, 17);
  - session and client tokens (15, 15b);
  - view in the main process (05);
  - CLI over the local door, exit code 6 "Konflikt" (16);
  - `view.windows` and `view.show`, with the wiring into the app (08);
  - `view.capture` (09);
  - native sessions (11): the "Bild" reference in the composer, `minimap` for Claude native and Codex, and `access-revoked` for an ended token.
- **main:** merged as of 15dbe6523. Typecheck passes. `quality:change -- --base origin/main` adds no finding.
- **Known:**
  - `check:fast` is red only from load timeouts and from `plugin-area`/`extension-trust`, which already fail on main. Every file outside those groups passes when run alone.
  - The SEA build of the CLI has not run.
  - Capture on macOS and Linux has not been measured.

## Bezug zu #115 (Epic Agent Harness)

So that no work is done twice, each topic has one owner. The details are in `.scratch/agenten-zugriff/spec.md` ("Bezug zu #115") and in the "Bezug"/"Abgrenzung" lines of the #115 tickets.

- **Tools in native Claude sessions:** owned by agentenwerkzeuge/04 in #115. Spike 01 there shows that `--safe-mode` drops servers from `--mcp-config`, and Minimap starts native Claude with `--safe-mode`. So criterion 2 of agenten-zugriff/11 is open until 04 decides. Codex is not affected.
- **Tool register:** Minimap's own tools are in this PR's catalog. agentenwerkzeuge/03 covers only tools that agents build and foreign tools.
- **Rights:** agentenwerkzeuge/02 uses the caller's level from this PR (Aus, Ansicht, Sehen, Steuern) as the caller's right.
- **Behaviour model:** H2 belongs to #115. M4 here proposes an extension, to be decided in aap/69.
- **Session environment:** owned by security/11. This PR adds `MINIMAP_AGENT_TOKEN`, `MINIMAP_CLIENT_TOKEN` and `MINIMAP_AGENT_DOOR` to `ENV_HANDOFFS`.
- **Identity:** owned by aap/68. `Caller` is a built consumer of it.
- **"Harness":** keeps the meaning from #115. The module here is called `agents/thought`.

## Still to check

- live check of the access screens and the "Bild" button (1280/1030 px against the clickdummy);
- with codex-cli: whether `readOnlyHint` is respected, how images are shown, whether `env_vars` reaches the stdio server;
- whether Claude Code expands `${VAR:-}` in `--mcp-config`;
- the new E2E journey `05-agenten-kontext-geben` (never run locally).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
