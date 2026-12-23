---
stage: ready
---

# 45: Bug: Terminalstart prüft Zusatzargumente nicht gegen die Hilfe

**What to build:** Ein unbekanntes Zusatzargument auf `claude.terminal` wird vor dem Start mit `flag-unknown` abgelehnt, wie auf den anderen Wegen (Q9). Der Startdienst entsteht einmal mit den gespeicherten Abweichungen; die Hülle `withStoredOverrides` entfällt.

**Type:** bug

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/cli-calls/index.ts:134-172`: `terminalHelp` der Hülle reicht an den inneren Dienst durch, der keine Abweichungen kennt; `terminal` nimmt `lastHelp` ohne `freshHelp`.
- `src/main/app/host-parts.ts:138,151`, `src/main/app/compose.ts:152`: zweistufiger Bau.
- `src/main/terminal/start-terminal.ts:55-58`; `tests/unit/main/cli-calls/terminal-help.test.ts` prüft nur den Dienst ohne Hülle.

## Abnahmekriterien

- [ ] Über den echten Zusammenbau der App fragt der Terminalstart mit Zusatzargumenten einmal `claude --help` und lehnt ein unbekanntes ab; ohne Zusatzargumente startet er ohne Warten.
  - Prüfung: standard · Unit-Test über den Zusammenbau, vorher rot · manual
- [ ] Die Hilfe für das Terminal nutzt die gespeicherten Abweichungen von `claude.probe` (Q29) und gilt nur, solange sie frisch ist.
  - Prüfung: standard · Unit-Test · manual
- [ ] `withStoredOverrides` ist entfernt; es gibt eine Zusammenführung der Abweichungen.
  - Prüfung: standard · Suche im Code, Typprüfung · manual

## Comments
