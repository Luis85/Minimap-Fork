# 74: `tree()` am PTY-Port: Prozesse mit PID, CPU und Speicher

**What to build:** `PtyHandle.processes()` wird `tree()` und liefert je Prozess `pid`, Name, CPU und Speicher; Unix über `ps` mit `pcpu` und `rss`, Windows zunächst nur PIDs und Namen aus dem Job-Objekt.

**Type:** task

**Status:** ready-for-agent

Plan: [Ein Terminal-Modell](../specs/ein-terminal-modell.md), [ADR 0026](../../../docs/adr/0026-ein-terminal-modell.md).

## Abnahmekriterien

- [ ] Zusagen am Port beschrieben (wann `undefined`, wie alt die Werte höchstens sind, was unter Windows bis terminal/75 fehlt).
- [ ] PTY-Konformitätssuite (`tests/pty/conformance.ts`, Fälle in `fixtures/pty/conformance-cases.json`) prüft `tree()` mit einem Kindprozess; der Ersatz in `tests/fakes/` besteht dieselbe Suite.
- [ ] Die Frage beim Beenden (`shell-queries.ts`) nutzt `tree()`; ihr Verhalten bleibt.
- [ ] Ein `ps` je Abfrage für alle Terminals zusammen, nicht je Terminal (Leistungsvertrag `*.performance.test.ts`).

## Comments
