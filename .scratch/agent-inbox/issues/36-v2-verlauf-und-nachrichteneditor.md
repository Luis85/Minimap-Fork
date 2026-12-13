---
stage: verify
---

# 36: Verlauf und Nachrichteneditor

**What to build:** V2.0 · Nur vollständige Publikationen anzeigen. Entwürfe, Antwortziele und Empfängerchips wiederherstellen.

**Type:** task

**Blocked by:** 30, 35

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q50–62,139–143,194,195 · [V2-36](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Nur vollständige Publikationen anzeigen. Entwürfe, Antwortziele und Empfängerchips wiederherstellen.
- [x] Runden, pausierte Aktivierungen, Referenzen, Übergaben, Tastatur und Schreibfehler durchspielen.

## Comments

- 12.12.2026 · 7fc808df7, 0ba3cb872, e99cd3d5f · Gebaut in Welle 4, Prüfung am Ende. 20 gezielte Prüfungen für Nachrichten und Verlauf sowie 14 für Oberfläche und Entwürfe bestanden. Die visuelle Gegenprüfung folgt im integrierten Aufbau.

- 12.12.2026 · 06c51482f, d0d50e6b2 · Nachprüfung der vierten Welle. Menüs und gruppierte Details ergänzt. Der Web-Typecheck meldete TS2591 wegen importierter Node-Testdaten. Der Testaufbau für den Renderer liegt separat. Die übrigen zuvor betroffenen Suiten aus der ersten Welle bestanden im seriellen Nachlauf. Explorer/watch bestand bei Wiederholung einzeln auf Basis und Integration jeweils 10/10.

- 12.12.2026 · 0b8791b98 · Korrekturen aus der ersten unabhängigen Prüfung. Neue Unterhaltung, gezieltes Schreiben und Auftrag sichern getrennte Entwürfe. Normale Antworten beginnen passiv. Externe Fehlschläge zählen auch bei null eigenen Versuchen.

- 12.12.2026 · f53baeadf · Nachprüfung der Fake-Stufe. Der ursprüngliche Test suchte einen falschen exakten zugänglichen Namen für den optionalen Git-Dialog. Nach Korrektur bestand 41 einschließlich Suche, Öffnen und Schließen der Referenzauswahl ohne Lageänderung.

- 13.12.2026 · Nachrichten, Entwürfe, Referenzmenü, Empfänger, Runde, Antwort und Fehlerpfade geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
