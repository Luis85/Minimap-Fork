---
stage: build
---

# 20: MCP ausliefern

**What to build:** V2.0 · Start aus gepacktem Windows- und macOS-Build ohne System-Node prüfen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q72,158,178 · [V2-20](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Start aus gepacktem Windows-Build ohne System-Node prüfen (Q202).
- [ ] Vor Freigabe denselben Start auf macOS arm64 ohne System-Node nachweisen.
- [x] Pfadauflösung, Startdauer und Installationsweg mit Quellen festhalten.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · Q202 erlaubt den abhängigen Bau nach erfolgreichem Windows-Versuch. Der macOS-Nachweis bleibt vor Freigabe offen.

- 12.12.2026 · 37a5b791 · Vorversuche 20 und 25. [Windows-Paket](../research/agent-inbox-v2/20-start.md) ohne System-Node mit leerem PATH und Leerzeichen im Pfad. 21 von 21 Initialisierungen bestanden. Nach dem Fehler node-addon-api@undefined bei verknüpften Abhängigkeiten wurde das Paket mit eigener Installation erstellt. macOS arm64 bleibt gemäß Q202 vor Freigabe offen.

- 13.12.2026 · Windows-Abschlusslauf mit npm run build:win und vier SDK-Fällen über die tatsächlich mitgelieferte minimap-inbox.exe bestanden. Das Windows-Paket ist nicht signiert. macOS weiterhin offen.
- 13.12.2026 · Windows x64 ohne System-Node geprüft. Das macOS-arm64-Paket vor Freigabe unter denselben Bedingungen starten. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
