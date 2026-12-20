---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 100: Feld in einen anderen Tab verschieben

**What to build:** Ein Feld lässt sich an seiner Kopfzeile auf einen Tab ziehen oder über „In Tab verschieben …“ im ⋯-Menü in einen anderen Workspace-Tab oder einen neuen bringen. Es verlässt seinen Platz wie beim Schließen und kommt im Ziel rechts neben das aktive Feld.

**Type:** task

**Blocked by:** 93, 94

**Status:** ready-for-agent

## Ausgangslage

Plan: Tickets, Entscheidung 18 (zuletzt). Vorbild: „Feld verschieben …“ (app-rahmen/45, `MovePaneDialog.vue`), Drag-Store `stores/drag.ts`.

## Abnahmekriterien

- [ ] Ziehen eines Felds auf einen Tab bringt diesen nach kurzer Verweildauer nach vorn; Loslassen auf dem Tab legt das Feld dort rechts neben das aktive Feld
  - Prüfung: standard · Komponententest, E2E · manual
- [ ] „In Tab verschieben …“ bietet die offenen Workspace-Tabs und „Neuer Workspace-Tab“, per Tastatur bedienbar
  - Prüfung: standard · Komponententest · studio
- [ ] Die Session behält ihr Terminal ohne neues `attach`, eine Datei ihre ungespeicherten Änderungen; ein leer gewordener unbenannter Workspace-Tab schließt sich
  - Prüfung: standard · Store-Test · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Übergabe an den Autopilot.
