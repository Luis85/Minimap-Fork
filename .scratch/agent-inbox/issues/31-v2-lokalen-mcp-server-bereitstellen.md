---
stage: verify
---

# 31: Lokalen MCP-Server bereitstellen

**What to build:** V2.0 · Alle V2.0-Werkzeuge aus dem Vertrag mit Cursor, Ergebnis und Ablehnungsgrund prüfen.

**Type:** task

**Blocked by:** 30

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q71,72,73,74,77,78,79,80,159,196 · [V2-31](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Alle V2.0-Werkzeuge aus dem Vertrag mit Cursor, Ergebnis und Ablehnungsgrund prüfen.
- [x] Offline-Beleg, fremde Identität und parallele Clients in isoliertem Profil testen.

## Comments

- 12.12.2026 · 1b501fbdc, e72d44de0, 0fb2d9fb6, 51e48b8ed, 93bc474bd, 13a323b72 · Gebaut in Welle 4, Prüfung am Ende. Vier Tests für authentifizierte lokale Befehle bestanden. Zwei echte SDK-Clients nutzten getrennte stdio-Prozesse gegen das erzeugte Windows-Programm mit leerem PATH und isoliertem Profil. Win-Paket der endgültigen Version und macOS sind noch nicht nachgewiesen.

- 12.12.2026 · 3c3a1cece · Nachprüfung der vierten Welle. Die Windows-SEA bestand mit leerem PATH die Prüfung über zwei stdio-Clients. Das Skript-Typecheck meldete TS2305 für inboxPackageProblems. Nach Ergänzung der Deklaration bestanden `tsc --noEmit -p tsconfig.scripts.json` und Oxlint.

- 12.12.2026 · 75fc28524, c3fbb9c84 · Korrekturen aus der ersten unabhängigen Prüfung. Belegschema für action_id und knappe Markdown-Antworten ergänzt. Unterbrochene Ablage des Publikationsbelegs wird an einem bestätigten Schreibauftrag erkannt. 14 gezielte Prüfungen zur Wiederherstellung bestanden.

- 12.12.2026 · 33e4d7f7f · Zweite Gesamtprüfung. Die Agentensuche berücksichtigt den aktuellen Pausenzustand und fehlende Ausführung. 11 fokussierte Regressionstests im Prüfarbeitsbaum bestanden.

- 13.12.2026 · 13 Kernwerkzeuge, Cursor, Ablehnungen, Postfach und Übernahme über getrennte Clients geprüft. Mit 44 kommt begrenztes Warten hinzu. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
