---
stage: build
---

# 70: Formatierungsleiste und Schreibunterstützung

**What to build:** Tastatur und optionale Leiste formatieren die Markdown-Quelle.

**Type:** task

**Blocked by:** 65

**Status:** ready-for-agent

M4 · Editor · [Spezifikation, Q53, Q54](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Aktionen aus Q53 und einzeln abschaltbare Hilfen aus Q54 erhalten Auswahl und Einzug. Kürzel mit dem Befehlsregister abgleichen.
- [ ] Verschachtelte Listen, Tabellen-Tab, URL über Auswahl und Rückgängig unter den Plattformbelegungen prüfen.

## Comments

- 295619fcd gebaut in Welle 6, Prüfung am Ende.
- 34 gezielte Tests grün. Die Hilfen gelten pro Editorinstanz. Mod+I hat im Markdown-Editor Vorrang vor der CodeMirror-Syntaxauswahl.
