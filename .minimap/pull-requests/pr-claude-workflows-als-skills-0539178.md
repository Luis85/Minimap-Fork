---
schema_version: 2
id: "pr-claude-workflows-als-skills-0539178"
title: "workflows: Workflows als Skills (Plan, ADR 0035, Tickets) und Clickdummy mit Projekt-Skills"
stage: "in-development"
owner: "Luis85"
claim:
  status: "claimed"
  since: "2026-12-20T09:37:50.906Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/workflows-als-skills-6e7bc2"
base: "main"
worktree: ".claude/worktrees/agent-harness-freehand-b64312"
created_at: "2026-12-20T07:29:32Z"
updated_at: "2026-12-21T08:04:20.927Z"
github:
  number: 276
  url: "https://github.com/MichaelKayos/Minimap/pull/276"
  node_id: "PR_kwDOWAAyNc8AAAABYaZELg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "claimed"
    - "owner:Luis85"
    - "stage:in-development"
    - "ready-for-feedback"
  milestone: null
  head_sha: "8c47f7e36b63bcb672df8988f29251e11569818a"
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
    skipped: 19
    failing_names:
      - "Schnellprüfung / Format, oxlint, fallow und Typprüfung"
      - "CI grün"
  additions: 18353
  deletions: 237
  changed_files: 244
  commits: 100
  comments: 1
  closing_issues: []
  created_at: "2026-12-20T07:29:32Z"
  updated_at: "2026-12-21T08:04:19Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T08:04:20.927Z"
---

# workflows: Workflows als Skills (Plan, ADR 0035, Tickets) und Clickdummy mit Projekt-Skills

`pr-claude-workflows-als-skills-0539178` · [#276](https://github.com/MichaelKayos/Minimap/pull/276) · Stufe: in-development

## Worum es geht

Entwurf und Bau des Features „Workflows als Skills“: Eine veröffentlichte Fassung wird zu einem anbieterneutralen Skill-Ordner (`SKILL.md` und `references/`), vor dem Schreiben geprüft und nur nach Diff und Klick unter `.claude/skills/` und `.agents/skills/` geschrieben (ADR 0035). Dazu der Ausbau des Workflow-Clickdummys mit Projekt-Skills und Werkzeug für die Arbeit mit PRs, Worktrees und Branches.

## Tickets

- `.scratch/workflows/issues/29-skill-aus-veroeffentlichter-fassung.md`: gebaut (Welle 1)
- `.scratch/workflows/issues/34-vorlage-projekt-aufsetzen.md`: gebaut (Welle 1)
- `.scratch/workflows/issues/30-skill-pruefen-vor-dem-schreiben.md`: gebaut (Welle 2)
- `.scratch/workflows/issues/31-skill-ordner-schreiben-und-zustaende.md`: gebaut (Welle 3)
- `.scratch/workflows/issues/32-als-skill-speichern-in-der-bibliothek.md`: offen, im Bau (Welle 4)
- `.scratch/setup-onboarding/issues/07-standard-skill-minimap-tickets.md`: offen, im Bau (Welle 4; vorher 06, auf `main` vergeben)
- `.scratch/workflows/issues/33-mit-minimap-berichten.md`: zurückgestellt (S18), wartet auf agenten-zugriff/14
- `.scratch/workflows/issues/35-doku-und-zusage-fuer-skills.md`: wartet auf den Merge von `claude/produktwissen-anbieter`
- `.scratch/workflows/issues/36-evals-fuer-workflow-skills.md`: zurückgestellt (S19)
- workflows/37–50: Editor-Bedarf aus dem Review, `needs-triage`

## Änderungen

- **Plan und Entscheidungen:** `.scratch/workflows/specs/workflows-als-skills.md` (S1–S23; S21–S23 aus diesem Lauf: Schleifen immer mit Hinweis „Grenze setzen“, „Halte an und frage“ nennt annehmen/ablehnen/überarbeiten und die Felder, Vorlage mit Dienstbefehlen und `<Platzhalter>`), ADR 0035.
- **Skill erzeugen (29):** `src/shared/workflows/skill/` (`workflowSkill`, `assembleSkill`, Fingerabdruck), Katalog `src/shared/i18n/{de,en}/workflow-skill.ts`, Fixtures `fixtures/workflows/skill/`; `src/shared/util/text-digest.ts` aus `work-contexts` herausgelöst.
- **Prüfen (30):** `checkSkill` in `src/shared/workflows/skill/check.ts` mit eigenem Frontmatter-Leser; Formfehler sperren, Hinweise nicht.
- **Schreiben, Zustände, Entfernen (31):** `src/shared/workflows/skill/install.ts` (Zustände nicht eingerichtet, aktuell, veraltet, abweichend, fremd), `src/main/workflows/skills/` (Schreiben Datei für Datei mit Rücknahme), Vertrag `src/shared/contract/workflow-skills.ts` mit `skillState`, `skillWrite`, `skillRename`, `skillRemove`; der Speicher-Fake `tests/fakes/memory-files.ts` kann jetzt Ordner.
- **Vorlage „Projekt aufsetzen“ (34):** sechster Katalogeintrag in `src/shared/i18n/{de,en}/workflow-library.ts`, Schritte mit `command`, `prompt` oder `answers`.
- **Clickdummy** `.scratch/workflows/prototype/workflows/clickdummy.html`: elf Projekt-Skills und der Ablauf „Von der Idee zum gemergten PR“ (Einträge 5–16); poliert nach dem Review `.scratch/workflows/prototype/workflows/review-projekt-skills.md` (impeccable critique, 22/40, 34 Befunde, 14 Editor-Bedarfe).
- **PR-Werkzeug:** Skills `contribute-to-pr`, `sync-prs`, `release-pr`, `ready-for-dev-pr`, `prepare-pr-review`, `prove-pr-done`, `update-pr`; `ready-for-orchestrator` setzt `autopilot`, `implement-feature` setzt `in-development`; Regeln in `DEFINITION_OF_READY.md` und `DEFINITION_OF_DONE.md`, Vorlage `PULL_REQUEST_TEMPLATE.md`, Labelliste `.minimap/pr-labels.json`, Datensätze aller offenen PRs unter `.minimap/pull-requests/`.
- **Worktrees:** `npm run worktree:add|list|merge|remove|tidy` (`scripts/dev/worktree.mjs`, Logik getestet in `scripts/lib/worktree-commands.mjs` und `worktree-plan.mjs`), mit `--pr <n>` für Teil-Branches `pr-<n>/<name>`; `node_modules` wird vor dem Entfernen gelöst.

## Prüfung

- [ ] `npm run check:fast`: je Ticket im Worktree des Schreibers grün (unter Last einzelne fremde Zeitüberschreitungen, allein grün); auf diesem Commit nicht gelaufen
- [ ] `node tests/e2e/run.mjs --affected`: noch nicht gelaufen
- [ ] `npm run quality:change`: noch nicht gelaufen
- [ ] `CI grün` auf dem letzten Commit: läuft (`Schnellprüfung` grün, Unit-Tests, ESLint, Build und E2E ausstehend)
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

Clickdummy: alle 17 Workflows bestehen `validate()`; die Skill-Workflows laufen in allen 9 Szenarien bis zum Ende, auch mit Rückgaben. README-Links, Datensätze und englische Ansicht geprüft, keine Konsolenfehler.

## Von Hand prüfen

- Einen veröffentlichten Workflow als Skill speichern, sobald 32 gebaut ist: Diff, Zustand als Wort, abweichender Ordner nur nach Bestätigung, fremder Ordner bleibt unberührt.
- „Projekt einrichten …“ ohne Haken für `minimap-tickets`: `.claude/` und `.agents/` bleiben unberührt (setup-onboarding/07).

## Offen

- Tickets 32 und setup-onboarding/07 sind im Bau; danach Prüfung, Reviews und Feinschliff des ganzen Features.
- Veraltet heißt: die Fassung im Marker weicht von der angefragten ab. Versionen sind freier Text, der Dialog übergibt die neueste Fassung und immer die Sprache.
- Clickdummy: Wortumbruch langer Einzelwörter bei kompaktem Zoom, eine Beschriftung in Eintrag 15 bei 1030 px.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben

## Kommentare auf GitHub

- 2026-12-20 · Luis85 · ## Zwischenstand zur Rückmeldung · `0c030ed10` ([Link](https://github.com/MichaelKayos/Minimap/pull/276#issuecomment-7891409794))
