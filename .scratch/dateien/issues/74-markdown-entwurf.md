---
stage: build
---

# 74: Ungespeicherte Entwürfe wiederherstellen

**What to build:** Lokale Sicherungen erlauben die Wiederaufnahme nach einem Absturz.

**Type:** task

**Blocked by:** 65

**Status:** ready-for-agent

M5 · Dokumentänderungen · [Spezifikation, Q58, Q87](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Strg/Cmd+S und die globale Speicherautomatik bleiben erhalten. Lokale Entwürfe verändern das Projekt nicht.
- [ ] Neustart mit veränderter Datei, ausgeschalteter Automatik und fehlgeschlagener Sicherung testen. Keine stille Löschung.

## Comments

- 0e6a3f495 gebaut in Welle 6, Prüfung am Ende.
