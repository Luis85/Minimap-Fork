---
schema_version: 3
id: "pr-feature-wertstrom-luecken-f878f7a"
title: "Wertstrom: Lücken der Workflows geschlossen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T08:01:36.493Z"
blocked_by: []
arbeitsstand: null
branch: "feature/wertstrom-luecken"
base: "main"
worktree: ".claude/worktrees/feature-wertstrom-luecken"
created_at: "2026-12-23T08:01:36.493Z"
updated_at: "2026-12-23T08:01:36.493Z"
github: null
---

# Wertstrom: Lücken der Workflows geschlossen

`pr-feature-wertstrom-luecken-f878f7a` · noch nicht auf GitHub · Stufe: in-development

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
- [ ] `npm run quality:change`: sechs neue Befunde, alle aus geschätzter Coverage; die CI misst sie
- [ ] `node tests/e2e/run.mjs --affected`: trifft die ganze erste Stufe, läuft in der CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Vorgeschlagene Werte mit einer echten Agenten-Session (63)
- Neustart der App während eines Aufrufs (66)
- Freigabe der Rechte (64) und Export der Kennzahlen (68) durch einen Menschen

## Offen

- Auftragsschritte starten heute nur Claude. Der Vorschlag der Werte liest auch Verläufe von Codex und Gemini.
- Der Startdialog des Wertstroms hat 36 Haken (workflows/81).
- Der Dienst heißt an der Oberfläche „Datei neu anlegen“, auch wenn er eine Zeile anfügt.

## Kommentare
