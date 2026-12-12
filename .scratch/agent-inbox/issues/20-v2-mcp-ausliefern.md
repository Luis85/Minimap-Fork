---
stage: build
---

# 20: MCP ausliefern

**What to build:** V2.0 · Start aus gepacktem Windows- und macOS-Build ohne System-Node prüfen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q72,158,178 · [V2-20](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Start aus gepacktem Windows-Build ohne System-Node prüfen (Q202).
- [ ] Vor Freigabe denselben Start auf macOS arm64 ohne System-Node nachweisen.
- [ ] Pfadauflösung, Startdauer und Installationsweg mit Quellen festhalten.
- [ ] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · Q202 erlaubt den abhängigen Bau nach erfolgreichem Windows-Versuch. Der macOS-Nachweis bleibt vor Freigabe offen.

- 12.12.2026 · 37a5b791 · Vorversuche 20 und 25. [Windows-Paket](../research/agent-inbox-v2/20-start.md) ohne System-Node mit leerem PATH und Leerzeichen im Pfad. 21 von 21 Initialisierungen bestanden. Nach dem Fehler node-addon-api@undefined bei verknüpften Abhängigkeiten wurde das Paket mit eigener Installation erstellt. macOS arm64 bleibt gemäß Q202 vor Freigabe offen.
