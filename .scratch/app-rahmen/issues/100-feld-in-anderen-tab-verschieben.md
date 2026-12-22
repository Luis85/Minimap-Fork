---
stage: build
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0046-tabs-im-hauptbereich.md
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
- 2026-12-22: Gebaut in Welle 4 (a6b441fae … 4814be047), Prüfung am Ende. `frame/tab-move.ts`, Schritt `move-to-tab`; „In Tab verschieben …“ als Menü am ⋯ (auch im nativen Kopfmenü einer Datei, daher Vertrag `explorer`); Ziehen der Kopfzeile auf einen Workspace-Tab bringt ihn nach 600 ms nach vorn, nur gültige Ziele reagieren. Das Ziel kommt nach vorn; ein leer gewordener unbenannter Workspace-Tab schließt, ein gespeicherter bleibt. Risiko: nach dem Verweilen ist die Quelle entmountet, `dragend` beim Loslassen außerhalb eines Tabs noch live zu prüfen. E2E-Schritte in `06/zwischen-tabs-wechseln`, lokal nicht gelaufen.
