---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 96: Zurück und Vor je Tab

**What to build:** Jeder Tab führt seinen eigenen Verlauf im Speicher, wie im Browser. Ein Wechsel des Tabs ist kein Schritt; Schließen verwirft den Verlauf des Tabs.

**Type:** task

**Blocked by:** 92

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidung 8. Heute ein Verlauf je Fenster (`stores/view-history.ts`, `use-view-history.ts`, höchstens 50 Einträge); Workspace-Wahl setzt ihn zurück (`recordWorkspace`).

## Abnahmekriterien

- [ ] Zurück und Vor (Alt+←/→, Cmd+[ / Cmd+], Knöpfe der Titelzeile) wirken nur im vorderen Tab; die Knöpfe sind aus, wenn dieser Tab keinen Schritt hat
  - Prüfung: standard · Unit-Test des Stores · manual
- [ ] Ein Wechsel des Tabs und das Öffnen eines vorhandenen Tabs ergeben keinen Eintrag; im losen Tab ist jedes Ersetzen ein Eintrag
  - Prüfung: standard · Unit-Test · manual
- [ ] Workspace-Wahl setzt keinen fremden Verlauf mehr zurück; höchstens 50 Einträge je Tab
  - Prüfung: standard · Unit-Test · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Übergabe an den Autopilot.
