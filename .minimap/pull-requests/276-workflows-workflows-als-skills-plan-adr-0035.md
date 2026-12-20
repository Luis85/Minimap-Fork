---
schema_version: 1
number: 276
title: "workflows: Workflows als Skills (Plan, ADR 0035, Tickets) und Clickdummy mit Projekt-Skills"
url: "https://github.com/MichaelKayos/Minimap/pull/276"
node_id: "PR_kwDOWAAyNc8AAAABYaZELg"
state: "open"
draft: true
author: "Luis85"
assignees: []
labels:
  - "claimed"
  - "owner:Luis85"
  - "in-development"
milestone: null
base: "main"
head: "claude/workflows-als-skills-6e7bc2"
head_sha: "c10b9e36605512aeaa685fd8c22168de5cde9bd6"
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
  skipped: 6
  failing_names: []
additions: 10222
deletions: 127
changed_files: 138
commits: 56
closing_issues: []
created_at: "2026-12-20T07:29:32Z"
updated_at: "2026-12-20T14:23:23Z"
closed_at: null
merged_at: null
merged_by: null
claim:
  owner: "Luis85"
  status: "claimed"
  since: "2026-12-20T09:37:50.906Z"
  worktree: ".claude/worktrees/agent-harness-freehand-b64312"
synced_at: "2026-12-20T14:23:52.862Z"
---

# #276: workflows: Workflows als Skills (Plan, ADR 0035, Tickets) und Clickdummy mit Projekt-Skills

## Worum es geht

Entwurf des Features „Workflows als Skills“ plus Review und Ausbau des Workflow-Clickdummys. Kein Produktcode.

- **Plan und Entscheidungen:** `.scratch/workflows/specs/workflows-als-skills.md`, ADR 0035 (Workflow als anbieterneutraler Skill, eigene Ordner mit Marker, Schreiben nur nach Diff und Klick).
- **Tickets:** workflows/29–36 und setup-onboarding/07 (an den Autopilot übergeben), workflows/37–50 (Editor-Bedarf aus dem Review, `needs-triage`).
- **Clickdummy** `.scratch/workflows/prototype/workflows/clickdummy.html`:
  - elf Projekt-Skills und der Ablauf „Von der Idee zum gemergten PR“ als Beispiel-Workflows (Einträge 5–16);
  - poliert nach dem Review: lesbar bei Einpassung, wartender Knoten bleibt amber, Pause im Lauf, Befehle am Knoten, Schleifen um Blöcke, keine Erklärsätze.
- **Review:** `.scratch/workflows/prototype/workflows/review-projekt-skills.md` (impeccable critique, 22/40, 34 Befunde, 14 Editor-Bedarfe).

## Prüfung

Alle 17 Workflows des Clickdummys bestehen `validate()`; die Skill-Workflows laufen in allen 9 Szenarien bis zum Ende, auch mit Rückgaben. README-Links, Datensätze und englische Ansicht geprüft, keine Konsolenfehler.

Offen im Clickdummy: Wortumbruch langer Einzelwörter bei kompaktem Zoom, eine Beschriftung in Eintrag 15 bei 1030 px.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben
