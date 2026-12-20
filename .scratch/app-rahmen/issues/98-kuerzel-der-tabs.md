---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 98: Kürzel der Tabs

**What to build:** Ctrl+Tab und Ctrl+Shift+Tab (auch Ctrl+PageDown/PageUp) wechseln zum nächsten und vorigen Tab in der Reihenfolge der Leiste, Mod+1 bis Mod+8 springen, Mod+9 zum letzten. Mod+W schließt den aktiven Tab, beim letzten das Fenster. Die App fängt diese Tasten vor dem Terminal ab.

**Type:** task

**Blocked by:** 92

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 10, 24 und 25, Risiken „Mod+W“ und „Ctrl+Tab“. Register in `src/shared/commands.ts` und `src/shared/app-menu-commands.ts`; Ctrl+W heute Electron `role: 'close'` (`menu-template.ts`, ADR 0025); Abfangen vor xterm wie `switchesPane` in `terminal-keys.ts`. Kürzel und Menü „Gehe zu“ in `docs/user-flows.md` nachtragen.

## Abnahmekriterien

- [ ] Ctrl+Tab, Ctrl+Shift+Tab, Ctrl+PageDown und Ctrl+PageUp wirken überall im Fenster, auch im Terminal, und gehen nicht an die CLI (Entscheidung 25)
  - Prüfung: standard · Unit-Test von `terminal-keys.ts` · manual
- [ ] Mod+1 bis 8 zeigen Tab 1 bis 8, Mod+9 den letzten; unter Windows und Linux gehen Ctrl+1 bis 9 bei Fokus im Terminal an die CLI, unter macOS wirken Cmd+1 bis 9 überall
  - Prüfung: standard · Unit-Test von `terminal-keys.ts` · manual
- [ ] Cmd+T (macOS) bzw. Ctrl+T außerhalb des Terminals (Windows, Linux) öffnet einen neuen Workspace-Tab; im Terminal geht Ctrl+T an die CLI (Entscheidung 24)
  - Prüfung: standard · Unit-Test von `terminal-keys.ts` · manual
- [ ] Mod+W schließt den aktiven Tab mit denselben Rückfragen wie ✕; beim letzten Tab verbirgt bzw. schließt es das Fenster wie heute
  - Prüfung: critical · Unit-Test der Menüvorlage und E2E für Tab und Fenster · manual
- [ ] Vorher nachgeschlagen: welche Strg-Tasten Claude Code, Codex und Gemini im Terminal nutzen (Liste im Kommentar); ist eine der App-Tasten dort belegt, geht sie bei Fokus im Terminal an die CLI (Entscheidung 25)
  - Prüfung: standard · Liste im Kommentar mit Quellen · manual
- [ ] Alle Befehle stehen unter „Gehe zu“ und in der Übersicht der Tastenkürzel; `docs/user-flows.md` nennt sie
  - Prüfung: standard · Inhalt verglichen · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Prüfung von Hand nach dem Bau (Nutzer): Ctrl+Tab unter macOS, Windows und Linux (Fenstermanager), Mod+W am letzten Tab unter Windows und macOS. Ein Konflikt geht als neues Ticket zurück.
- 2026-12-20: Übergabe an den Autopilot.
