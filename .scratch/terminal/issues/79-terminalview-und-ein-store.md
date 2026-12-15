# 79: `TerminalView` und ein Store für alle Terminals

**What to build:** Eine Kernkomponente `TerminalView` übernimmt Aufbau von xterm, Tasten, Größe, Links, Einfügen, Aussehen und Quittung; `TerminalPane`, `ShellTerminal`, `PaneTerminal` und `StartTerminal` werden dünne Hüllen, ein Store hält die Verbindungen aller Terminals.

**Type:** task

**Blocked by:** 77, 78

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0025](../../../docs/adr/0025-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Logik in reinen Modulen unter `src/renderer/src/terminal/` oder Composables, nicht in den `.vue` (Ordnerregel der Oberfläche).
- [ ] Komponententests je Art; E2E-Kern grün; keine sichtbare Änderung (live geprüft mit `npm run live`).
- [ ] Budget des Einstiegs (`npm run budget`) hält.

## Comments
