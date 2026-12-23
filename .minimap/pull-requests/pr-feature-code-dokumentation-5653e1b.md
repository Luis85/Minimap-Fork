---
schema_version: 3
id: "pr-feature-code-dokumentation-5653e1b"
title: "Code-Dokumentation aus dem Quelltext"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T10:40:04.063Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/code-dokumentation"
base: "main"
worktree: ".claude/worktrees/feature-code-dokumentation"
created_at: "2026-12-23T10:40:04.063Z"
updated_at: "2026-12-23T10:41:32.491Z"
github:
  number: 337
  url: "https://github.com/MichaelKayos/Minimap/pull/337"
  node_id: "PR_kwDOWAAyNc8AAAABZZ8Odw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "470232a2a5ea6b6a6eb86c928ed26ba60ee7d3c7"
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
    skipped: 18
    failing_names: []
  additions: 2366
  deletions: 47
  changed_files: 59
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T10:41:27Z"
  updated_at: "2026-12-23T10:41:30Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T10:41:32.491Z"
---

# Code-Dokumentation aus dem Quelltext

`pr-feature-code-dokumentation-5653e1b` · [#337](https://github.com/MichaelKayos/Minimap/pull/337) · Stufe: in-development

## Worum es geht

Die Doc-Kommentare unter `src/` und die Dokumente unter `docs/` werden zu einer durchsuchbaren Website. Sie wird nur erzeugt und liegt nie im Repository. Agenten schlagen dieselben Kommentare ohne Bau im Terminal nach. ESLint prüft, dass die Kommentare gültiges TSDoc sind.

## Tickets

- `.scratch/infrastructure/issues/39-code-dokumentation.md`: gebaut, der erste Lauf des Workflows steht aus

## Änderungen

- `scripts/code-doku/`: Plugin, Links und Theme für TypeDoc; `npm run code-doku [-- <ordner>]` schreibt nach `dist/code-doku/` und endet bei einem Link ins Leere mit Exit 1
- `npm run code-doku:suche -- <symbol|datei|ordner>`: Signatur, Kommentar und Fundstelle direkt aus dem Quelltext
- `eslint.config.js`: `tsdoc/syntax` für `src/`; die 69 Verstöße sind behoben, nur Kommentartext
- `tests/lint/doc-kommentare.test.ts`: Ports, Verträge und Einstiege brauchen einen Kommentar; 45 Altfälle in einer Liste, die nur schrumpfen darf
- `.github/workflows/code-doku.yml`: baut die Seiten und legt sie als Artefakt ab, nicht Teil von „CI grün“
- Rezept `docs/howto/code-dokumentieren.md`, Entscheidung `docs/adr/0051-code-dokumentation-aus-dem-quelltext.md`, Befehle in `AGENTS.md`
- Zwei tote Links in `docs/howto/architektur-einstieg.md` und einer in ADR 0024 korrigiert

## Prüfung

- [ ] `npm run check:fast`: 11 Tests unter Last gescheitert; einzeln wiederholt bestehen alle bis auf `outside-scan.test.ts` (Frist 5 s, hier nicht geändert). Typen, oxlint bestanden
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, unter `src/` ändern sich nur Kommentare
- [ ] `npm run quality:change`: vor dem Merge von main bestanden, mit Coverage der neuen Tests
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- `npm run code-doku`, dann `dist/code-doku/index.html` öffnen: Startseite, Suche, ein Modul, eine Komponente, eine ADR

## Offen

- Ob die Seiten veröffentlicht werden: GitHub Pages trägt heute den PR-Bericht
- ADR 0051 ist vorgeschlagen, nicht angenommen

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-code-dokumentation-5653e1b -->

## Kommentare
