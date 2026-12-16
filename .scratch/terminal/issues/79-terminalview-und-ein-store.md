---
stage: build
---
# 79: `TerminalView` und ein Store für alle Terminals

**What to build:** Eine Kernkomponente `TerminalView` übernimmt Aufbau von xterm, Tasten, Größe, Links, Einfügen, Aussehen und Quittung; `TerminalPane`, `ShellTerminal`, `PaneTerminal` und `StartTerminal` werden dünne Hüllen, ein Store hält die Verbindungen aller Terminals.

**Type:** task

**Blocked by:** 77, 78

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Logik in reinen Modulen unter `src/renderer/src/terminal/` oder Composables, nicht in den `.vue` (Ordnerregel der Oberfläche).
- [ ] Komponententests je Art; E2E-Kern grün; keine sichtbare Änderung (live geprüft mit `npm run live`).
- [ ] Budget des Einstiegs (`npm run budget`) hält.

## Comments

2026-12-16: Gebaut in Welle 4, Prüfung am Ende (Commit bf28c75e0, aus drei Commits des Schreibers zusammengelegt). check:fast gegen origin/main auf diesem Stand grün (12129 bestanden, 25 übersprungen). Budget, E2E und Live-Prüfung stehen aus. Auslegung: `TerminalView` ist die Fläche `TerminalView.vue` plus der Kern `useTerminalView` (Ordnerregel); Abläufe je Art in `use-session-terminal.ts`, `use-shell-terminal.ts`, `use-shell-drop.ts`, `use-start-terminal.ts`; Store `terminal-connections.ts`. `PaneTerminal.vue` unverändert (ohne eigenes xterm). Schreiben und Größe des Session-Terminals schicken jetzt die Verbindung mit, der Hauptprozess wertet sie bei Sessions nicht aus. Offen: `GitActionTerminal.vue` nutzt `useXterm` direkt (gehört zu terminal/80). Berührte E2E: fast alle Fake-Specs mit Terminal, dazu `messen/eingabe-latenz`, `real/start`.
