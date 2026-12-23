---
stage: ready
---

# 52: Ein vorbereiteter Aufruf für jeden Start

**What to build:** Der Startdienst bereitet jeden Aufruf vor: Abweichungen, Vorlagenvariablen, Prüfung gegen die Hilfe, Zusammensetzen, Umgebung. Adapter starten nur noch den fertigen Plan.

**Type:** task

**Blocked by:** 45, 46, 48, 49

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/cli-calls/index.ts:80-147`, `src/main/adapters/codex/call.ts:73-88`, `gemini-provider/interactive.ts:39-50,150-185`, `gemini-provider/turns.ts:209-214`, `gemini-provider/cli.ts:108-146`, `quota/index.ts:32-61`, `quota/codex.ts:22-42`, `agent-programs/index.ts:83-125`.
- `src/main/sessions/start-context.ts:39-42`: zweite Liste der Wege mit Git-Angaben.
- Umgebung: Claude nimmt die der Login-Shell (`platform/unix.ts`), `agy` die von Electron. Vorrang: `terminal/start-terminal.ts:75` gegen `gemini-provider/interactive.ts:182`.

## Abnahmekriterien

- [ ] Außerhalb von Startdienst und Vorschau ruft kein Code in `src/main` `composeCall` auf.
  - Prüfung: standard · Suche im Code, Lint-Regel oder Test · manual
- [ ] Die Aufzeichnungen unter `fixtures/cli-aufrufe` bleiben ohne Änderung gültig.
  - Prüfung: standard · bestehende Tests · manual
- [ ] Jeder Anbieter startet mit derselben Grundumgebung der Plattform; auf macOS sieht auch `agy` den `PATH` der Login-Shell. Die Liste erlaubter Variablen von Claude bleibt.
  - Prüfung: standard · Unit-Test je Anbieter · manual
- [ ] Vorrang an einer Stelle, für jeden Anbieter gleich: Plattform, dann Worktree, dann Zusatzvariablen des Nutzers.
  - Prüfung: standard · Unit-Test für Claude und `agy` im Terminal · manual
- [ ] `docs/howto/agent-provider.md` und `docs/architecture.md` beschreiben den Weg.
  - Prüfung: standard · Inhalt mit dem Code verglichen · manual

## Comments
