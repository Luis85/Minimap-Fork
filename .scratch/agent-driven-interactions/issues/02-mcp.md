# 02: Lokalen MCP-Server an Claude anbinden

**What to build:** Lokalen MCP-Server an Claude anbinden und das Ergebnis für Phase 1 (Fundament) nachweisen.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

Grundlage: [Q6, Q22, Q71, Q75](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Vertrag](../specs/vertrag.md)

## Abnahmekriterien

- [ ] Acht Kernwerkzeuge sind über stdio auffindbar und mit einem Test-Controller aufrufbar. Fremde Principals werden abgewiesen.
- [ ] Explizite Aktivierung in der Testumgebung erhält Studio, Inbox und Benutzerkonfiguration. Deaktivierte Umgebungen starten keinen Server.
- [ ] Ein Abbruch beendet den Warteaufruf ohne Ablehnung oder zweite Sessioninstanz.

## Comments
