---
schema_version: 3
id: "pr-feature-diagramme-ohne-app-a6ac384"
title: "Diagramme ohne laufende App, als Kern-Erweiterung"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T17:08:22.091Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/diagramme-ohne-app"
base: "main"
worktree: ".claude/worktrees/feature-diagramme-ohne-app"
created_at: "2026-12-23T17:08:22.091Z"
updated_at: "2026-12-23T17:11:30.134Z"
github:
  number: 342
  url: "https://github.com/MichaelKayos/Minimap/pull/342"
  node_id: "PR_kwDOWAAyNc8AAAABZheWWQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "3a0cf701ead5e5bba3a02c20f28a244d3754365e"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 1
    failing: 0
    pending: 1
    skipped: 18
    failing_names: []
  additions: 54
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T17:09:25Z"
  updated_at: "2026-12-23T17:09:28Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T17:11:30.134Z"
---

# Diagramme ohne laufende App, als Kern-Erweiterung

`pr-feature-diagramme-ohne-app-a6ac384` · [#342](https://github.com/MichaelKayos/Minimap/pull/342) · Stufe: in-development

# Diagramme ohne laufende App, als Kern-Erweiterung

`pr-feature-diagramme-ohne-app-a6ac384` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

Wer ein unbekanntes Projekt klont, lässt es sich von seinem Agenten in Bildern erklären, vom Systemkontext bis zum einzelnen Ablauf. Minimap läuft dabei nicht, das Projekt wird weder installiert noch gebaut; nötig ist nur Node. Der Agent schreibt eine Diagrammdatei, Kommandos prüfen und zeichnen sie.

## Tickets

- agent-driven-interactions/69: Layout des Systemkontexts als Clickdummy
- agent-driven-interactions/70: Erweiterbare Diagrammtypen und Bilder ohne App
- agent-driven-interactions/71: Kommandos und Skill für die Story
- agent-driven-interactions/74: Diagramme als Kern-Erweiterung

## Änderungen

- `src/shared/diagrams/`: Diagrammdatei, Typen `c4` (sieben Sichten auf ein Modell) und `mermaid`, Bild mit Fokus, Story-Seite. Ein neuer Typ ist eine Datei und eine Zeile.
- Neues Layout für Container, Komponenten, Code, Landschaft und Deployment: Zeilen nach Rang, verschachtelte Grenzen, Linien ohne Überdeckung; größere Schrift, Farben aus den Tokens
- Kern-Erweiterung `diagrams`: Dateien auf `.diagrams.json` zeigen im Feld ihre Story, Belege öffnen ihre Stelle; abschaltbar
- `scripts/diagrams/` und Skill `explain-system` mit eingechecktem Bündel: `types`, `docs`, `check`, `render`, `story`
- Belege im C4-Modell dürfen überall im Projekt liegen, nicht nur unter `src/`; das gilt auch für den Baustein `architecture` in der App.
- Beispielstory `docs/diagramme/minimap.diagrams.json`, Rezept `docs/howto/neuer-diagrammtyp.md`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- `node .claude/skills/explain-system/diagrams.mjs story docs/diagramme/minimap.diagrams.json --out dist/diagramme`, dann `dist/diagramme/index.html` öffnen
- In der App `docs/diagramme/minimap.diagrams.json` öffnen, blättern, unter „Belege“ eine Stelle öffnen

## Offen

- Skill in andere Projekte bringen (agent-driven-interactions/72)
- App und Export zeichnen noch im alten Layout (agent-driven-interactions/73)
- E2E-Journey für die Ansicht in der App
- PNG nur unter Windows mit Edge ausprobiert

## Kommentare

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-diagramme-ohne-app-a6ac384 -->

## Kommentare
