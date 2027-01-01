---
stage: verify
---

# 05: Entscheidungen aus der Route des Boards in die Funktion `workflow`

**What to build:** `seedSet`, `keepsConfigPrompts` und `rootProblem` ziehen aus `src/main/ipc/routes/workflow.ts` in die Funktion `src/main/workflow/` und werden über ihre Einstiegsdatei importiert; die Route reicht nur noch weiter.

**Type:** task

**Status:** ready-for-agent

## Befund

- `src/main/ipc/routes/workflow.ts:105-110` (`seedSet`): wählt den eingebauten Satz der Vorlagen in der Sprache der App.
- `src/main/ipc/routes/workflow.ts:118-121` (`keepsConfigPrompts`): entscheidet, ob die Prompts noch aus `.minimap/workflow.json` kommen.
- `src/main/ipc/routes/workflow.ts:137-146` (`rootProblem`): entscheidet, was am Ordner der Tickets nicht geht.
- ADR 0015 und `docs/architecture.md` (Tabelle der Schichten): Routen reichen nur weiter, Entscheidungen liegen in der Funktion oder in `src/shared`. Mit 434 Zeilen ist die Datei die größte Route; Logik in ihr ist nur über das Route-Harness testbar.

## Abnahmekriterien

- [x] Die drei Funktionen liegen unter `src/main/workflow/` und sind über `src/main/workflow/index.ts` exportiert.
  - Prüfung: standard · Die Route importiert sie nur über die Einstiegsdatei · manual
- [x] Jede hat einen Unit-Test unter `tests/unit/main/workflow/` mit Ersatzteilen aus `tests/fakes/`, ohne Router.
  - Prüfung: standard · Tests grün · manual
- [x] Die Route verhält sich gleich.
  - Prüfung: standard · Bestehende Tests unter tests/unit/main/ipc/routes für workflow bleiben grün · manual

## Comments

- 2026-12-30, Konformitätsprüfung auf `3067d0e078`: `seedSet`, `keepsConfigPrompts` und `rootProblem` stehen nicht mehr in `src/main/ipc/routes/workflow.ts`; die Route reicht nur noch weiter. Ob die Unit-Tests aus Kriterium 2 da sind, ist nicht geprüft.
- 2026-12-30: Der Umzug ist mit workflow-board/81 geschehen: `seedSet` steht in `board-lookup.ts`, `rootProblem` in `board-settings.ts`, `keepsConfigPrompts` in `save-config.ts`. Die Tests ohne Router fehlten und stehen jetzt in `tests/unit/main/workflow/board-settings.test.ts`. Kriterium 1 bleibt offen: Nur `seedSet` ist über `index.ts` exportiert. Die beiden anderen nutzt nur der Ordner selbst, ein Export wäre ungenutzt. Vorschlag: so abnehmen.
- 2026-12-30: Der Nutzer nimmt Kriterium 1 ohne die zwei ungenutzten Exporte an.
