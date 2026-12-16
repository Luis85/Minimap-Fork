---
stage: build
---
# 77: Ein Vertrag `terminal.*` mit `TerminalId` für alle Arten

**What to build:** Führt die Marke `TerminalId` und `kind` ein und legt `shell.*` in `terminal.*` zusammen: ein `write`, `resize`, `ack`, `data`, `exit`, `close`; Einträge nur für Sessions oder nur für Shells bleiben eigene Einträge über dieselbe Kennung.

**Type:** task

**Blocked by:** 76

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] `TerminalId` in `src/shared/brands.ts` mit Schema; vergeben nur vom Kern.
- [ ] Die alten Kanäle `shell.write`, `shell.resize`, `shell.ack`, `shell.data`, `shell.exit`, `shell.close` sind entfernt; die Oberfläche nutzt nur `terminal.*`.
- [ ] `checkOutgoing` und Fake-API decken die neuen Einträge; E2E-Kern grün.
- [ ] `docs/architecture.md` und Glossar (*Terminal-Kennung*) nachgeführt.

## Comments

Risiko: breiter Umbau in Oberfläche und Routen; in einem Zug je Seite (erst Hauptprozess mit beiden Kanälen, dann Oberfläche, dann alte Kanäle entfernen).

2026-12-16: Gebaut in Welle 2, Prüfung am Ende (Commits ad2f81c17, 41546943b, 98e591746, 41395729c). check:fast gegen origin/main grün (11904 bestanden, 25 übersprungen). E2E-Kern, volles ESLint und fallow stehen aus (Ende des Laufs). Entscheidungen: neues Ereignis `terminal.opened {connection, terminalId, kind}`, die Oberfläche wählt die Verbindung als UUID, `new-session.start` hat dafür `connection`; vor der Kennung verwerfen `shell.forget` (beendet jetzt auch eine offene Shell) und `new-session.close-terminal`; `terminal.detach` nur für Sessions; `ack` vorerst nur bei Shells (terminal/78); `ShellKept` trägt `terminalId`; die Fläche des Session-Terminals trägt `data-session` und `data-terminal`. Offen: Das Lebenszyklus-Ereignis `shell-forget` ruft der Hauptprozess nicht mehr auf, es steht noch in `fixtures/terminal-lifecycle/cases.json`. Berührte E2E: 05b, 25 bis 28, `messen/eingabe-latenz`, inhaltlich alle mit Start-Terminal oder Shell.
