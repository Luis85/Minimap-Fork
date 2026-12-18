# 07: `workflows` (BPMN-Abläufe) in Architektur und Glossar beschreiben

**What to build:** `docs/architecture.md` beschreibt `src/shared/workflows/` und seine Gegenstücke im Hauptprozess und in der Oberfläche, und `GLOSSARY.md` hat Einträge für Workflow, Workflow-Definition und Lauf, abgegrenzt vom Workflow-Board.

**Type:** task

**Status:** needs-triage

## Befund

- `docs/architecture.md` nennt `src/shared/workflows/` nicht; `src/main/workflows/` kommt nur einmal nebenbei vor (Zeile 105, `review-journal.ts`).
- `GLOSSARY.md` hat „Workflow-Board“ (`GLOSSARY.md:172`), aber keinen Eintrag für den BPMN-Ablauf, seine Definition oder einen Lauf. `docs/workflows.md:3` führt diese Wörter für Nutzer ein.
- Im Code liegen `src/shared/workflow/` (Board, Tickets) und `src/shared/workflows/` (Abläufe, Engine, `src/shared/workflows/model.ts`) nebeneinander, mit fast gleichem Namen und eigenen Bedeutungen.
- Folge: Ein Agent ohne Vorwissen sucht Board-Logik in `workflows/` oder umgekehrt.

## Abnahmekriterien

- [ ] `docs/architecture.md` hat unter „Was wohin gehört“ einen Eintrag für die Workflows: Modell und Prüfung, BPMN, Engine, Journal in `src/shared/workflows/`, Ausführung in `src/main/workflows/`, Ansicht in der Oberfläche.
  - Prüfung: standard · Jeder genannte Pfad existiert · manual
- [ ] `GLOSSARY.md` hat Einträge für Workflow, Workflow-Definition und Lauf mit „Im Code …“ und einer Abgrenzung zum Workflow-Board.
  - Prüfung: standard · Begriffe stimmen mit `docs/workflows.md` und den Typen in `src/shared/workflows/model.ts` überein · manual

## Comments
