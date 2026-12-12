---
stage: build
---

# 28: Koordinator und Offline-Abgleich bauen

**What to build:** V2.0 · Desktop und Clients teilen pro Stamm einen Schreiber und einen Abgleichpunkt.

**Type:** task

**Blocked by:** 27

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q64,165,166,167,168,192 · [V2-28](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Desktop und Clients teilen pro Stamm einen Schreiber und einen Abgleichpunkt.
- [ ] Zwei Fenster, zwei Worktrees, Branchwechsel, Offline-Dateien und verlorenes Journal im Integrationstest abdecken.

## Comments

- 12.12.2026 · 41842553e, 7558bc20e, fc4291a0f · Gebaut in Welle 2, Prüfung am Ende. Stammprüfung, Fensterbindung, Offline-Abgleich und Besitzwechsel. Erste drei Integrationstests mit Windows-Pipe bestanden. Typkonflikte im Git-Ersatz und bei der Checkpoint-Prüfung in fc4291a0f behoben.

- 12.12.2026 · 3fef8d19d, 40ca62576 · Korrekturen aus der ersten unabhängigen Prüfung. Die Desktop-App übernimmt eine bereits offline gestartete Inbox nach authentifizierter Übergabe. Der verbundene SDK-Prozess blieb beim Öffnen, Freigeben und Beenden der App nutzbar.

- 12.12.2026 · 8662dc068, 4fdbc2eb6 · Nachprüfung der Fake-Stufe. Fake-E2E 45 bestanden mit isolierter Pause, echter Wiederherstellung, Branchwechsel und zweiter Umgebung.
