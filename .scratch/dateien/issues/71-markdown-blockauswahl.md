---
stage: build
---

# 71: Blöcke mit Slash einfügen

**What to build:** Eine durchsuchbare Auswahl fügt Markdown-Vorlagen mit Platzhaltern ein.

**Type:** task

**Blocked by:** 65

**Status:** ready-for-agent

M4 · Editor · [Spezifikation, Q55](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Nur ein Schrägstrich am Anfang einer leeren Zeile öffnet die abschaltbare Liste. Esc verwirft die Auswahl.
- [ ] Pfad, Codeblock und laufender Text lösen keine Auswahl aus. Einfügen und Rückgängig per Tastatur testen.

## Comments

- e2c2cb3c8 gebaut in Welle 6, Prüfung am Ende.
- 26 Editor-Tests bestanden. Elf deutsch und englisch benannte Einfügevorlagen sind verfügbar.
