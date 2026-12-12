---
stage: build
---

# 33: Portablen Skill und Einrichtung anbieten

**What to build:** V2.0 · Vorschau, Auswahl, erneute Einrichtung und Widerruf bewahren Nutzerdateien.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q66,82,91,151,152,158,159,160 · [V2-33](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Vorschau, Auswahl, erneute Einrichtung und Widerruf bewahren Nutzerdateien.
- [ ] Skill demonstriert Datei- und MCP-Weg mit Abholung, Antwort, Eskalation und Prüfpunkten ohne Polling.

## Comments

- 12.12.2026 · 1f473666f, 9895b5bd5 · Gebaut in Welle 5, Prüfung am Ende. Projektinstallation mit Vorschau, Widerruf, portablem Skill und MCP-Verbindungsprüfung integriert. Vier Server-, zwei Oberflächen- und ein IPC-Test bestanden.

- 12.12.2026 · dea19388a · Integration der fünften Welle. `TS2339` bei `AppDataRead.value` durch Prüfung des Zustands behoben. Zwölf gezielte Prüfungen bestanden.

- 12.12.2026 · 8f0c64db6, 92611ae3c · Nachprüfung der fünften Welle. `TS2322` im Setup-Test durch feste Protokollversion korrigiert. Einstieg, Manifest und Skriptprüfung enthalten die Deklaration für die Paketprüfung. Vor der letzten Aufteilung von Dispatch und MCP bestanden 51 fokussierte Tests.
