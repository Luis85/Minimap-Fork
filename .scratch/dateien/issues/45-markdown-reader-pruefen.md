---
stage: build
---

# 45: Workspace als ersten Meilenstein prüfen

**What to build:** Der Reader erhält eine wiederholbare visuelle und funktionale Abnahme.

**Type:** task

**Blocked by:** 40, 41, 42, 44

**Status:** ready-for-agent

M1 · Reader · [Spezifikation, Q75, Q77, Q92, Q95, Q100](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Die Galerie deckt drei Themes, schmale Felder, 200 % Zoom, Tastatur und reduzierte Bewegung ab.
- [ ] Öffnen und Moduswechsel auf dokumentierter Hardware messen. Abweichungen von Q77 und Screenshots im Prüfbericht festhalten.

## Comments

- 86ca0f9ac gebaut in Welle 7, Prüfung am Ende.
- [Messung und Screenshots](../specs/markdown-experience-reader.md). Sechs Chromium-Prüfungen und acht Unit-Tests grün. Die Öffnungszeiten lagen bei hoher Last über Q77. Die Leistungsfreigabe bleibt offen.
- Chromium am 12. Dezember auf 7edb7bfe1. Beim ersten Öffnen 959 ms für die README, 177 ms für 1000 Zeilen. Median der Runden 2–6 jeweils 97 und 144 ms. Live-Vorschau im Median 43 und 93 ms. Von 25 kombinierten Prüfungen scheiterte die Bedienung der Lesezeit im Test an einer mehrdeutigen Checkbox-Auswahl (markdown.web.mjs:61).
