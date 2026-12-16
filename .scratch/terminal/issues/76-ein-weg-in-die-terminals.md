---
stage: build
---
# 76: Ein Weg hinein: Schreiben, Größe und Schließen nur über `terminals`

**What to build:** Jedes Schreiben, Ändern der Größe und Schließen eines Terminals geht über `terminals` (`createTerminals`) und wird gegen Besitz und `nextAccess` geprüft; ein Lint verbietet `write`, `resize` und `kill` eines `PtyHandle` außerhalb von `src/main/terminal/`.

**Type:** task

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Lint-Regel in `eslint.config.js` (`allowedCalls`) mit Test unter `tests/lint/`; heutige Verstöße behoben, keine Ausnahme.
- [ ] Routen von Shells und Sessions rufen dieselben Funktionen von `terminals`.
- [ ] `src/main/terminal/CLAUDE.md` nennt den einen Weg; Rezept „Neue Art von Terminal“ unter `docs/howto/`.
- [ ] Bestehende Tests grün ohne geänderte Erwartung.

## Comments

2026-12-16: Gebaut in Welle 1, Prüfung am Ende (Commits 6922ba235, 16d9a07f4, 3d07b4c8f, ab89fb5dd). check:fast gegen origin/main grün (1012 bestanden, 9 nur unter Windows). Lint `minimap/pty-handle-control` setzt am Typ `PtyHandle` an; `TerminalTarget` mit `terminals.write/resize/close`. Abweichung: das sichtbare git und der Dev-Server laufen über `startProgram` in `src/main/terminal/program-run.ts`, ohne Lebenszyklus. Offene Frage: Sollen beide eine eigene Art im Lebenszyklus werden?

2026-12-16: Entscheidung des Nutzers zur offenen Frage: sichtbares git und Dev-Server bleiben in diesem Lauf bei `startProgram`; eigenes Ticket terminal/80.
