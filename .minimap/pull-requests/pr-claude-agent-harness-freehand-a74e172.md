---
schema_version: 2
id: "pr-claude-agent-harness-freehand-a74e172"
title: "Epic Agent Harness mit Bereichen und Tickets"
stage: null
owner: null
collaborators: []
claim:
  status: "open"
  since: null
arbeitsstand: null
branch: "claude/agent-harness-freehand-b64312"
base: "feature/ollama-integration"
worktree: null
created_at: "2026-12-18T08:45:21Z"
updated_at: "2026-12-20T14:24:11.869Z"
github:
  number: 115
  url: "https://github.com/MichaelKayos/Minimap/pull/115"
  node_id: "PR_kwDOWAAyNc8AAAABX-TRSQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels: []
  milestone: null
  head_sha: "1da37e0c30940f356d20c43321c79ec037634ee3"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "conflicting"
  merge_state: "dirty"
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
  additions: 65526
  deletions: 875
  changed_files: 874
  commits: 100
  closing_issues: []
  updated_at: "2026-12-20T07:27:54Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-20T14:24:11.869Z"
---

# Epic Agent Harness mit Bereichen und Tickets

`pr-claude-agent-harness-freehand-a74e172` · [#115](https://github.com/MichaelKayos/Minimap/pull/115) · Stufe: keine

## Summary

Neues Epic **Agent Harness**: Minimap trägt den Harness der Agenten rund um die Schleifen der Anbieter. Nur Specs und Tickets, kein Code.

```diff
 .minimap/workflow.json
+  epic agent-harness
 .scratch/
+├── agent-harness/          # Grundsätze, Ebenen T/N/M/H, Zuständigkeit je Anliegen, Tickets 01–07
+│   └── research/freehand/  # was Minimap von FreeHand übernehmen kann
+├── agentenwerkzeuge/       # Werkzeuge, die Agenten bauen und teilen (01 Spike, 02 Grilling, 03 Register)
+├── laufgrenzen/            # Grenzen für unbeaufsichtigte Läufe, Zugangsdaten-Filter, Laufausgänge zählen
+├── harness-evaluation/     # Prüfstand, laut Recherche später
 ├── always-on-agents/spec.md   # epic → agent-harness; Q28 für unbeaufsichtigte Läufe wieder offen
 └── session-templates/issues/
+    └── 13-knappe-vorlage-fuer-eigene-setups.md   # FreeHand-artige Vorlage, wählbar, nie Standard
```

Grundlage ist eine Feature-Discovery-Recherche (ITER-01, sieben Perspektiven, kritisches Review in zwei Runden). Empfehlung: **umformen, Zuversicht niedrig**. Je Anliegen ein zuständiger Bereich statt eines eigenen Harness-Layers. Zuerst Grenzen für unbeaufsichtigte Läufe und ein Filter für geerbte Zugangsdaten, Werkzeuge von Agenten nur deklarativ. Laufereignisse, Prüfstand und Wahl per Verhaltensbaum kommen später. Das Dossier liegt lokal unter `docs/research/` und ist nicht versioniert.

Alle Tickets sind `needs-triage`. Schnitt und Prüftiefen sind Vorschläge.

## Evidence

- **Before:** kein Epic; Harness-Anliegen verteilt auf rund zehn Bereiche, Laufgrenzen dreifach gefragt (laufgrenzen/01, workflows/14, agents-actors-and-personas/48).
  **After:** `.minimap/workflow.json` parst; alle relativen Links der neuen und geänderten Specs und Tickets lösen auf; die Zuständigkeitstabelle in `agent-harness/spec.md` nennt je Anliegen einen Bereich, laufgrenzen verweist auf die vorhandenen Budgetmodelle statt ein viertes festzulegen.

## Merge Danger

**Door:** two-way

Nur Markdown und ein neuer Eintrag in `.minimap/workflow.json`. `always-on-agents` wechselt vom Epic `agentic-development` zu `agent-harness`; Q28 ist dort als wieder offen markiert.

**Blast Radius:** Board

Der Autopilot-Bereich erscheint unter dem neuen Epic. Offene Punkte: `always-on-agents/07` und `workflows/14` sind freigegeben, stehen aber noch auf `ready-for-agent`; nicht geändert.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
