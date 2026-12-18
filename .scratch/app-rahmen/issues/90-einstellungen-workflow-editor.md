---
references:
  - .scratch/app-rahmen/specs/einstellungen-neu.md
  - .scratch/app-rahmen/prototype/einstellungen-neu/README.md
---

# 90: Einstellungen: Workflow-Editor auf der Seite

**What to build:** Gruppe Workflow mit „Board“ (Pfad im Ordner, Spalten, Status-Zuordnung, Session-Start, Worktrees) und „Vorlagen“ (Liste und Entwurf, in der Breite des alten Dialogs). Sofort gespeichert: Board nach der Frist und beim Verlassen, der Pfad beim Verlassen seines Feldes oder mit Enter; eine geänderte Vorlage aus einer Datei schreibt in ihre Datei, eine eingebaute wird zur eigenen Datei (bei der ersten mit der bestehenden Frage nach den übrigen Vorgaben). Der Dialog „Workflow konfigurieren“ entfällt, seine Einstiege führen zum Abschnitt.

**Type:** task

**Blocked by:** 84, 89

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 4, 8, 11. Entwürfe: `AbschnittWorkflow.vue`, `AbschnittVorlagen.vue` (betten die Teile des Dialogs ein: `ConfigColumnList`, `ConfigMappingSection`, `ConfigSessionSection`, `ConfigWorktreeSection`, `ConfigTemplatesTab`; Zustand über `use-config-draft.ts`, `use-template-drafts.ts`). Erklärende Tooltips und Hinweissätze der Teile entfallen.

**Gemeinsame Dateien gehören 84:** Register, Filterindex, gemeinsames CSS und Katalog der Seite nur ergänzen, nicht umbauen; die eigene Abschnittskomponente als neue Datei, in der Zuordnung nur die eigene Zeile tauschen. Baut auf 89 auf. Löscht `SettingsFolder.vue`, `composables/use-settings-links.ts` und `WorkflowConfigDialog.vue` samt Weg über `workflowDialogs` `config`.

## Abnahmekriterien

- [ ] Workflow › Board bearbeitet Pfad, Spalten, Zuordnung, Session-Start und Worktrees; eine gültige Änderung schreibt nach der Frist und beim Verlassen; der Pfad schreibt nicht bei Tipp-Pausen (Unit-Tests)
- [ ] Ein Konflikt mit einer außen geänderten Konfiguration zeigt die bestehende Wahl (neu laden oder behalten) auf der Seite (Unit-Test)
- [ ] Workflow › Vorlagen: eine geänderte Vorlage aus einer Datei schreibt nach der Frist; eine eingebaute wird zur eigenen Datei, bei der ersten mit der bestehenden Frage (Unit-Test)
- [ ] Der Dialog „Workflow konfigurieren“ ist entfernt; „Workflow konfigurieren“ im Feature Backlog und im Befehlsregister öffnet Workflow › Board (Unit-Test, bestehende E2E angepasst)
- [ ] Keine erklärenden Tooltips oder Sätze; „Ordner gefunden“ nicht unter 12 px
- [ ] Texte aus dem Katalog de und en
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün

## Comments
