---
stage: build
---
# 40: Transport und Antwort mit zwei Fakes prüfen

**What to build:** Automatisiere den Durchstich mit zwei isolierten Test-Sessions über die echte lokale Werkzeugstrecke und einen simulierten Provider.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [Q77, Q81](../specs/entscheidungen.md) · [Auftrag 40](../specs/uebergabe.md#auftrag-40) · [MCP und SDK](../specs/vertrag.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] Zwei gleichnamige Fragen treffen in getrennten Sessions ein. Antworten in umgekehrter Reihenfolge erreichen nur ihren Absender.
- [ ] Abbruch einer Session, Wiederholung und verspätete Antwort verändern die zweite Session nicht.
- [ ] Test und Aufruf sind dokumentiert und laufen ohne Nutzerkonto. Die reale Prüfung bleibt in 05.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
- 2026-12-17: Gebaut in Welle 5 (7840eee02, 6cb95cb10; Merge 813ccbdee), Prüfung am Ende. Test `tests/unit/main/app/interactions-parts.two-sessions.test.ts` (node-io): echte Komposition, echter MCP-Kindprozess über stdio, Pipe und Token; simuliert sind der Provider (SDK-Client statt `claude`), der Bau (Vite statt electron-vite, Node statt Electron als Node) und der Gast. Kein Produktionsfehler gefunden. Aufruf in `docs/electron-testing.md`.
