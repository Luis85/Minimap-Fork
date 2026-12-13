---
stage: verify
---

# 30: Zustellung, Anspruch und Ergebnis koordinieren

**What to build:** V2.0 · MCP-Übernahme und automatischer Start schließen sich auch nach Neustart aus.

**Type:** task

**Blocked by:** 28, 29

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q67,70,76,90,92,93,95,190 · [V2-30](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] MCP-Übernahme und automatischer Start schließen sich auch nach Neustart aus.
- [x] Abgelaufene Ansprüche vor und nach Arbeitsbeginn unterscheiden. Empfang schließt keinen Auftrag ab.

## Comments

- 12.12.2026 · fb9c3c86d, 20b8dff4e, c5f35e07f, ccad590ce · Gebaut in Welle 3, Prüfung am Ende. Anspruch und automatische Zustellung am selben Journal abgeglichen. Fünf Tests zum Anspruch und 29 gezielte Tests zur Zustellung bestanden. Der Test mit unabhängigen MCP-Prozessen folgt im integrierten Aufbau.

- 12.12.2026 · ccad590ce (Nachlauf) · Zwischenprüfung unter hoher Last. Unter Last meldeten 5 Anspruchstests und 4 Dispatch-Tests Zeitüberschreitungen, 20 Zustelltests bestanden. Der vorherige fokussierte Lauf bestand mit 29/29. Statische Prüfung im Nachlauf erfolgreich. Erneute integrierte Prüfung am Ende.

- 12.12.2026 · 689bbff4e · Serielle Nachprüfung. Serieller Integrationslauf mit Tickets 16, 27–30, 35 bestanden, einschließlich Ansprüchen (5) und Dispatch (4). Typecheck und Oxlint der integrierten dritten Welle bestanden.

- 12.12.2026 · 052774378 · Erste Gesamtprüfung. Kürzen des Journals ohne Wechsel der Datei konnte erneute Zustellung ermöglichen. Ein unabhängiger Nachweis für Größe und Hash sperrt nicht belegte Zustände. 15 gezielte Tests bestanden.

- 12.12.2026 · 07013e8e5, 105fad11e, 314d07463 · Korrekturen aus der ersten unabhängigen Prüfung. Neuer Commit auf demselben Branch lässt den Anspruch bestehen. Unklare Ausgänge erfordern eine menschliche Bestätigung und einen Grund. Eine alte Quittung darf den geklärten Zustand nicht ersetzen.

- 13.12.2026 · Exklusiver Anspruch, Fristablauf, Handlungsbeginn, unklarer Ausgang, Kürzung und Wiederherstellung geprüft. Der Lesezähler lief bei paralleler Startaktualisierung voraus. Ein gesteuerter Timer isoliert jetzt das Dateiereignis. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
