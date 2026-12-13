---
stage: verify
---

# 47: Austausch und globale Vorlagen

**What to build:** V2.2 · Import als Historie, Export als Markdown oder Ordner, Konfliktvorschau und Sicherung prüfen.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q96,171,172 · [V2-47](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Import als Historie, Export als Markdown oder Ordner, Konfliktvorschau und Sicherung prüfen.
- [x] Globale Vorlagen pro Umgebung aktivieren. Lokale Rechte und Geheimnisse bleiben lokal.

## Comments

- 12.12.2026 · f823d5a89, 8e7932adc · Gebaut in Welle 8, Prüfung am Ende. 15 gezielte Tests bestanden. Austausch im bestätigten Projekt mit Vorschau, Sicherung und inaktiver Kopie. Grenzen: 512 Einträge, 10 MiB insgesamt, 64 KiB pro Dokument. Keine Übernahme von Zugriffsrechten, Konfiguration oder Artefaktdateien.

- 12.12.2026 · 3318617e3 · Serielle Nachprüfung der Kettensteuerung. Lesestatus im Vorlagenspeicher vor dem Zugriff eingegrenzt. Gezielte Nachprüfung und statische Prüfung erfolgreich.

- 13.12.2026 · Beim ersten statischen Lauf fehlte die Eingrenzung des gelesenen Vorlagenzustands. Mit 3318617e3 behoben und in der Gesamtprüfung bestätigt.
- 13.12.2026 · Import als passive Historie, Konfliktvorschau, Sicherung, Export und beschränkte Vorlagenübernahme geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
