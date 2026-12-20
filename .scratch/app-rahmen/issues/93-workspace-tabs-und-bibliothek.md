---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 93: Workspace-Tabs und Bibliothek

**What to build:** Mehrere Workspace-Tabs sind nebeneinander offen. Ein gespeicherter Workspace aus Umschalter oder Seitenleiste öffnet als Tab oder bringt seinen Tab nach vorn; ein neuer ist unbenannt („Workspace 2“) bis „Als Workspace speichern …“. Die „Aktuelle Anordnung“ als eigener Eintrag entfällt.

**Type:** task

**Blocked by:** 92

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidung 6. Heute `stores/workspace-library.ts` (`select`, `capture`, `active`), `WorkspaceSwitcher.vue`, `SidebarWorkspaceList.vue`, `sidebar-workspace-rows.ts`, `workspace-library.json`. Vorlagen anwenden (`applyPreset`) wirkt auf den vorderen Workspace-Tab.

## Abnahmekriterien

- [ ] Wahl eines gespeicherten Workspace öffnet ihn als Tab rechts neben dem aktiven oder bringt seinen Tab nach vorn; der Verlauf anderer Tabs bleibt
  - Prüfung: standard · Unit-Test der Bibliothek, E2E `31-workspace-ansichten` angepasst · manual
- [ ] „+“ (Neuer Workspace-Tab) öffnet einen leeren, unbenannten Workspace-Tab „Workspace n“ (kleinste freie Zahl)
  - Prüfung: standard · Unit-Test · manual
- [ ] „Als Workspace speichern …“ (Kontextmenü des Tabs, Plus in der Kopfzeile) benennt den Tab und nimmt ihn in die Bibliothek; danach merkt er jede Änderung wie eine gespeicherte Ansicht
  - Prüfung: standard · Store-Test · manual
- [ ] Schließen eines gespeicherten Workspace-Tabs lässt ihn in der Bibliothek; Schließen eines unbenannten verwirft seine Anordnung; Sessions laufen weiter, eine Datei mit Ungespeichertem fragt (Speichern, Verwerfen, Abbrechen)
  - Prüfung: standard · Store-Test mit Wächter · manual
- [ ] Seitenleiste und Umschalter zeigen offene Workspaces als offen; „Aktuelle Anordnung“ gibt es nicht mehr; Umbenennen, Duplizieren und Löschen wirken auf den Tab mit
  - Prüfung: standard · Komponententest · studio
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Übergabe an den Autopilot.
