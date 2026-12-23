---
stage: ready
---

# 49: Eine Quelle für Version und Hilfe der Programme

**What to build:** Version und Hilfe kommen auf allen Wegen aus dem Zwischenspeicher der Programmsuche (Dateistand und Abweichungen als Schlüssel) statt aus fünf eigenen Proben.

**Type:** task

**Blocked by:** 48

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/cli-calls/programs.ts:139-179` (Vorbild), `src/main/cli-calls/index.ts:83-119`, `src/main/adapters/codex/call.ts:31-59`, `codex/process.ts:105-115`, `gemini-provider/cli.ts:155-193`, `claude-native/protocol.ts:43-91`.
- Die Erkennung „ist das eine Hilfe“ steht dreimal, die Mindestversion von Codex zweimal.

## Abnahmekriterien

- [ ] Bei unverändertem Programm startet eine zweite Nachricht im Claude-Chat kein `--version` und kein `--help` mehr; die Anmeldung wird weiter je Start geprüft.
  - Prüfung: standard · Unit-Test zählt Prozesse · manual
- [ ] Ein ausgetauschtes Programm oder geänderte Abweichungen der Probe fragen neu.
  - Prüfung: standard · Unit-Test · manual
- [ ] Eine Stelle erkennt Hilfe, eine nennt die Mindestversion; eine gescheiterte Probe wird nicht gemerkt.
  - Prüfung: standard · Unit-Test, Suche im Code · manual

## Comments
