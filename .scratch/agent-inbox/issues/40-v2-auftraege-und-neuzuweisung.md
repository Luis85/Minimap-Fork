---
stage: verify
---

# 40: Aufträge und Neuzuweisung

**What to build:** V2.1 · Auftrag anlegen, ablehnen, blockieren, zuweisen und zum Ursprung springen.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q98,99,102,103,112,146,191 · [V2-40](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Auftrag anlegen, ablehnen, blockieren, zuweisen und zum Ursprung springen.
- [x] Keine zweite Ausführung bei unklarem Ausgang, keine automatische Ticketänderung.

## Comments

- 12.12.2026 · a34a26c80, a17f64869, 3c30bfc40, a056a925d · Gebaut in Welle 8, Prüfung am Ende. Zustellschutz, Auftragsentscheidungen, Ursprung und Neuzuweisung. Zwei UI-Tests und vier neue Domänentests bestanden. Beim alten Ablauf-Fall Zeitüberschreitung unter Last. Den Fehler im Import von messagesFor korrigiert.

- 12.12.2026 · 0f5611f00 · Korrekturen aus der ersten unabhängigen Prüfung. Die Oberfläche fordert für eine Klärung das bestätigte Arbeitsende und eine Notiz.

- 13.12.2026 · Auftragsentscheidungen, Sprung zum Ursprung, exklusive Neuzuweisung und bestätigte Klärung geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
