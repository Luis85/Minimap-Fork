# 02: Lokalen MCP-Server an Claude anbinden

**What to build:** Registriere den stdio-Server in der isolierten Testumgebung mit einem Fake für den Controller. Prüfe Start und Initialisierung im nativen Claude-Adapter gemeinsam. Fremde Server bleiben gesperrt.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Q6, Q22, Q71, Q75, Q81](../specs/entscheidungen.md) · [Auftrag 02](../specs/uebergabe.md#auftrag-02) · [MCP und SDK](../specs/vertrag.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Prüfe den Start gegen src/main/adapters/claude-native/request.ts und activities.ts mit protokollierten Testnachrichten. Kein echter Account.

## Abnahmekriterien

- [ ] Acht Kernwerkzeuge sind über stdio auffindbar und mit einem Test-Controller aufrufbar. Fremde Principals werden abgewiesen.
- [ ] Explizite Aktivierung in der Testumgebung erhält Studio, Inbox und Benutzerkonfiguration. Deaktivierte Umgebungen starten keinen Server.
- [ ] Ein Abbruch beendet den Warteaufruf ohne Ablehnung oder zweite Sessioninstanz.
- [ ] Im Test für claude-native stimmen leere oder erlaubte Serverliste und Werkzeugprüfung überein. Unerwartete Server bleiben verboten. Bei nicht unterstützter Laufzeit gibt es keine stillschweigende Erweiterung des Profils.
- [ ] Die Schnittstelle zwischen stdio und Hauptprozess ist durch Tests mit derselben Nachrichtenform für Fake und echten Controller belegt. Ein fremder Lauf kann mit einer bekannten interactionId weder lesen noch antworten.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
