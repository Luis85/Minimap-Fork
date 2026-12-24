# 43: Ein Wirt des Rahmens für Dialoge, Hinweise und Fehler

**What to build:** Der Rahmen hält genau einen Wirt für Dialoge, Hinweise und Fehler; Erweiterungen bekommen die Dienste und Basis-Komponenten über `@minimap/extension-api`.

**Type:** task

**Blocked by:** 39, 71

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 4 · Entscheidungen 27, 42, 45

**Anforderungen:** A21, A22

**Offen:** Welche Dienste und Komponenten es gibt, regelt der Plan der Komponenten-Bibliothek; seine Anforderungen fehlen (Ticket 71).

**Geteilte Dateien:** `stores/notices.ts`, `stores/dialogs.ts`, `components/dialogs/EnvironmentDialogs.vue`, `EnvironmentQuestions.vue`, `components/frame/OperationStack.vue`.

## Abnahmekriterien

- [ ] Die beiden Sammelwirte in `components/dialogs/` ersetzt ein Wirt des Rahmens für den Behälter `dialogs`; `EnvironmentView.vue` importiert keinen Dialog eines Bereichs.
  - Prüfung: standard · Importe des Wirts in Bereiche: 0 · manual
- [ ] `stores/notices.ts` kennt keine fachlichen Arten (`window`, `stop`, `ticket`, `board`, `link-failed`) und importiert keinen Bereich; jeder Hinweis erscheint weiter an seinem Ort mit derselben Ansage.
  - Prüfung: standard · Bestehende Tests der Hinweise grün · test
- [ ] Dienste und Basis-Komponenten stehen in `@minimap/extension-api` als `unstable`; eine Erweiterung baut keinen eigenen Wirt.
  - Prüfung: standard · Lint-Test der erzeugten Typen; Probe nutzt den Dienst · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
