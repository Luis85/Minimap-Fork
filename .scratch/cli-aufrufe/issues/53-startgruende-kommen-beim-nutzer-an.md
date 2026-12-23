---
stage: ready
---

# 53: Startgründe kommen bei jedem Anbieter an

**What to build:** Ein Grund des Startdiensts bleibt bis zur Oberfläche derselbe, auf jedem Weg und bei jedem Anbieter (ADR 0045).

**Type:** task

**Blocked by:** 52

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/app/call-host-parts.ts:16-21`, `src/main/adapters/codex/process.ts:159-162`, `codex/runtime.ts:90-91`, `codex/terminal.ts:56-64`, `gemini-provider/interactive.ts:27-28,174-179`, `gemini-provider/index.ts:100`, `src/main/app/aggregate-sessions.ts:188`, `claude-provider/background-turns.ts:29-33`.
- Auswertung der Turns: `src/main/autopilot/ticket-turn.ts:20-22`, `agent-inbox/delivery-turn.ts:51`, `providers/read-only-reply.ts:25`.

## Abnahmekriterien

- [ ] `flag-unknown`, `flag-locked`, `too-large`, `program-missing` und `program-incompatible` erreichen Chat, Terminal und Turn von Codex und Antigravity mit ihrem Wort.
  - Prüfung: standard · Unit-Test je Weg und Grund · manual
- [ ] Workflow-Assistent, Studio und Inbox zeigen den Grund statt „fehlgeschlagen“; `too-large` erreicht auch die Rückfrage des Autopiloten (offen aus 20 #4).
  - Prüfung: standard · Unit-Test · manual
- [ ] Keine festen englischen Meldungen in den Adaptern.
  - Prüfung: standard · Suche im Code · manual

## Comments
