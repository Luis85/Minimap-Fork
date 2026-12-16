# 78: Flusskontrolle für alle Terminals, direkte Terminals halten

**What to build:** Die Quittung (`ack`) und die Flusskontrolle aus `output-flow.ts` gelten für jede Art; direkte Terminals bekommen beim Neuladen denselben Rohpuffer wie Shells.

**Type:** task

**Blocked by:** 73, 77

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Ein langsames Fenster bremst nur sein eigenes Terminal (Test mit falscher Uhr).
- [ ] Ein direktes Terminal zeigt nach dem Neuladen den letzten Bildschirm (Puffer `shell-replay.ts`, umbenannt in einen Puffer für Terminals).
- [ ] `claude attach` und Start-Terminal ohne Puffer, wie in ADR 0026.
- [ ] Leistungsvertrag `terminal-output.performance.test.ts` angepasst und begründet.

## Comments

2026-12-16: Gebaut (Commits 87791b48e, 317d2abda, 2bca8b796). Entscheidungen: Quittung je Art als eigenes Ereignis wie beim Schreiben (`ack` für Sessions, `start-ack`, `shell-ack`), eine Wirkung `acked`; `trackPty` legt die Flusskontrolle für jede PTY an, das Start-Terminal sendet dafür über `show` aus `openStartTerminal` statt selbst zu `publish`en. Die Wirkungen für Shells heißen jetzt allgemein `hold`, `away`, `replay` (statt `shell-hold`, `shell-away`, `shell-replay`); `reattached` ging in `replay` auf (die neue Seite eines direkten Terminals bekommt Verbindung, Kennung und Puffer wie eine Shell). `shell-replay.ts` heißt `terminal-replay.ts` (`terminalReplay`, `TERMINAL_REPLAY`). In der Oberfläche bestätigen `TerminalPane` und `StartTerminal` über `useOutputAcks`; `ShellTerminal` behält bis terminal/79 seine eigene Quittung. Damit `TerminalPane.vue` unter `max-lines` bleibt, ist `holdsKeys` auf eine Zeile verkürzt. Leistungsvertrag: Die Seite bestätigt jede Sendung, die Zahlen bleiben; neu ein Fall ohne Quittung (zwei Sendungen zu 64 KiB, dann hält die PTY an). Berührte E2E (nicht ausgeführt): 07, 05, 25 (Shell neuladen, `replay`), 28, 70 (Codex als Shell), alle mit Start-Terminal (01, 30-autopilot-start) und `messen/eingabe-latenz`. Kein E2E für ein direktes Terminal (kein Ersatz-Anbieter für Gemini); Kriterium 2 ist mit `tests/unit/main/ipc/routes/terminal.direct.test.ts` belegt, in der App noch nicht gesehen.
