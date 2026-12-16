---
stage: backlog
---

# 233: Plattformfälle aus den Journeys in Unit-, Komponenten- und PTY-Tests

**What to build:** Die Journeys unter `tests/e2e/jobs/` und `tests/e2e/eigenschaften/` haben keine Weichen nach dem System mehr (`isMac`, `isWindows`, `process.platform`). Was nur unter einem System gilt, prüft ein Unit-, Komponenten- oder PTY-Test, der im Job „Plattform“ (technik/232) unter macOS und Windows läuft:

- Nur Windows: Kürzel aus dem Terminal, der Windows-Fall in „Session öffnen und tippen“ und in „Wenn das Anhängen scheitert“, Einfügen aus der Zwischenablage, die Beenden-Frage, das Quoting von Pfaden für die Shell.
- Nur macOS: WebGL in 20 Kacheln, F1 über das Menü, Cmd+C.
- Tastenbelegung je System (Cmd oder Strg): ein Unit-Test der Kürzeltabelle.
- ConPTY-Start (`real/start`) und die Pixelprüfungen der Browser-Ansicht bleiben in der Stufe `real` und laufen im nächtlichen Lauf unter Windows.

Blockiert durch: technik/205–224 auf `main` (Pull Request MichaelKayos/Minimap#73). Spec: `.scratch/technik/specs/ci-plattformen.md` (Entscheidung 2), ADR 0023.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Unter `tests/e2e/jobs/` und `tests/e2e/eigenschaften/` prüft kein Fall mehr das System; die Journeys laufen unter Linux ohne übersprungene Fälle.
- [ ] Jeder entfernte Plattformfall hat einen Unit-, Komponenten- oder PTY-Test, der unter seinem System im Job „Plattform“ läuft; das Ticket nennt je Fall den neuen Test.
- [ ] `docs/e2e-teststrategie.md` und `.claude/skills/testing/SKILL.md` sagen, wo Plattformverhalten geprüft wird.
- [ ] Die Mindestzahlen in `tests/e2e/run.mjs` passen zu den Linux-Zahlen.

## Comments
