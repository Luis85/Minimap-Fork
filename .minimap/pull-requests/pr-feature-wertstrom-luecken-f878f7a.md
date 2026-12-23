---
schema_version: 3
id: "pr-feature-wertstrom-luecken-f878f7a"
title: "Wertstrom: Lücken der Workflows geschlossen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T08:01:36.493Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/wertstrom-luecken"
base: "main"
worktree: ".claude/worktrees/feature-wertstrom-luecken"
created_at: "2026-12-23T08:01:36.493Z"
updated_at: "2026-12-23T08:12:43.026Z"
github:
  number: 335
  url: "https://github.com/MichaelKayos/Minimap/pull/335"
  node_id: "PR_kwDOWAAyNc8AAAABZXU92A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "32f594a794a243df7a07eee295bf583f4437c646"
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
    skipped: 11
    failing_names: []
  additions: 3280
  deletions: 401
  changed_files: 133
  commits: 12
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:12:38Z"
  updated_at: "2026-12-23T08:12:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T08:12:43.026Z"
---

# Wertstrom: Lücken der Workflows geschlossen

`pr-feature-wertstrom-luecken-f878f7a` · [#335](https://github.com/MichaelKayos/Minimap/pull/335) · Stufe: in-development

## Worum es geht

Beim Bau des Wertstroms ([PR 330](https://github.com/MichaelKayos/Minimap/pull/330)) fielen acht Lücken der App auf, zwei davon blockierten den Hauptablauf. Dieser PR schließt sie: Der Startdialog gibt auch die Rechte aufgerufener Workflows frei, ein Aufruf übersteht den Neustart, Werte des Agenten stehen als Vorschlag im Bestätigungsdialog, und Entscheidungen bleiben mit Grund im Bericht. Dazu kommt die Retro zu PR 330 mit sechs neuen Tickets.

## Tickets

- `.scratch/workflows/issues/63-werte-des-agenten-vorschlagen.md`: gebaut
- `.scratch/workflows/issues/64-rechte-aufgerufener-workflows-freigeben.md`: gebaut
- `.scratch/workflows/issues/65-gruende-im-journal-behalten.md`: gebaut
- `.scratch/workflows/issues/66-aufruf-uebersteht-neustart.md`: gebaut, Nachstellen in der App offen
- `.scratch/workflows/issues/67-modellpruefung-findet-blockaden.md`: gebaut
- `.scratch/workflows/issues/68-flusskennzahlen-aus-laeufen.md`: gebaut
- `.scratch/workflows/issues/69-skills-mit-doppelpunkt-fehlen.md`: gebaut
- `.scratch/projektkarte/issues/09-anforderungen-und-wirkung.md`: gebaut
- `.scratch/infrastructure/issues/36` bis `38`, `.scratch/workflows/issues/79` bis `81`: neu aus der Retro, offen

## Änderungen

- `src/main/workflows/monitor/`: Rechte über mehrere Ebenen, Aufrufe überstehen Neustart, Blockade und lange Dauer
- `src/shared/workflows/proposal.ts`, `WorkflowDecision.vue`: Werte aus der letzten Antwort des Agenten als Vorschlag, ohne Hooks
- `src/main/workflows/services/`: Dienst trägt eine Entscheidung als Tabellenzeile in ein Dokument ein
- `src/shared/workflows/validation.ts`, `joins.ts`: „Prüfen“ findet drei sichere Blockaden, `autopilot.bpmn` ist korrigiert
- `RunMetrics.vue`: Kennzahlen je Schritt ab fünf Läufen, Export ohne Inhalte
- `src/main/adapters/claude-native/project-skills.ts`: Skills mit Doppelpunkt erscheinen, unlesbare mit Grund
- Projektkarte: Anforderungen, Gates und Wirkung aus dem Plan
- Umbenennung der Rechtestufe `edit` in `workspace` auch in der Oberfläche der Workflows nachgezogen
- `pr:sitzungen` zählt Commits gemergter PRs
- `docs/wertstrom/`, `docs/workflows.md`, `docs/retros/pr-feature-wertstrom-73e0668.md`

**Umgekehrte Entscheidung:** workflows/16 hielt Freitext bewusst aus dem Laufjournal heraus. Mit workflows/65 bleiben Grund und Werte einer Entscheidung dort und im Bericht. Hinterlegte Geheimnisse werden abgewiesen.

## Prüfung

- [x] Typecheck, ESLint der geänderten Dateien, `tests/lint` (1122 Tests), vor dem letzten Merge von `main`
- [x] In der App angesehen: Startdialog des Wertstroms, Entscheidung mit Wert und Grund, Tabellenzeile in fünf Läufen, Kennzahlen, Projektkarte bei rund 300 px
- [x] Komplexität und CRAP mit gemessener Coverage: CI grün auf 0091c39c2; lokal meldet `npm run quality:change` sechs Befunde aus geschätzter Coverage
- [x] Betroffene E2E-Tests (Linux): grün in der CI auf 0091c39c2, lokal nicht gelaufen
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Vorgeschlagene Werte mit einer echten Agenten-Session (63)
- Neustart der App während eines Aufrufs (66)
- `autopilot.bpmn` in der App starten (67)
- Freigabe der Rechte (64) und Export der Kennzahlen (68) durch einen Menschen

## Offen

- Auftragsschritte starten heute nur Claude. Der Vorschlag der Werte liest auch Verläufe von Codex und Gemini.
- Der Startdialog des Wertstroms hat 36 Haken (workflows/81).
- Der Dienst heißt an der Oberfläche „Datei neu anlegen“, auch wenn er eine Zeile anfügt.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-wertstrom-luecken-f878f7a -->

## Kommentare
