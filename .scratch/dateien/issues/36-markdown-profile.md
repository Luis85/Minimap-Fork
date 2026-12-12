---
stage: build
---

# 36: Darstellung je Ansicht begrenzen

**What to build:** Die gemeinsame Vorschau wählt Funktionen nach Ansicht und verfügbarem Dateikontext.

**Type:** task

**Blocked by:** 35

**Status:** ready-for-agent

M1 · Reader · [Spezifikation, Q3, Q81, Q89](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Datei, Chat, Ticket, Canvas und reduzierte Inbox haben explizite Profile. Nur Dateien erlauben Bearbeitung.
- [ ] Ein Komponententest prüft denselben Text in allen Profilen einschließlich fehlender Pfadbasis und maskiertem HTML.

## Comments

- 3f1a2cf7d gebaut in Welle 2, Prüfung am Ende.
- 144fbae8b führt die Profile ein. Typprüfung und oxlint erfolgreich. Den breiten Vitest-Lauf wegen paralleler Systemlast abgebrochen, gezielte Tests bestanden.
