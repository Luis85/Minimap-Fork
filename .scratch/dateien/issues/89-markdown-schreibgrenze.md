---
stage: build
---

# 89: Schreibgrenze für große Markdown-Dateien prüfen

**What to build:** Eine gemessene Entscheidung bestimmt, ob Markdown bis 5 MiB bearbeitbar wird.

**Type:** task

**Blocked by:** 44, 76

**Status:** ready-for-agent

M5 · Dokumentänderungen · [Spezifikation, Q77, Q78](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Speicherbedarf, Latenz und Konfliktverhalten bis 5 MiB dokumentieren. Nur bei bestandener Prüfung die Grenze für Markdown in Vorschau, Vertrag und Speicherweg gemeinsam erhöhen.
- [ ] Grenzfälle in UTF-8 und Abbruch beim Speichern prüfen. Bei ungenügenden Ergebnissen bleibt 1 MiB mit begründetem Hinweis bestehen.

## Comments

- c9b3c05b3 gebaut in Welle 10, Prüfung am Ende.
- [Messbericht](../../../docs/markdown-schreibgrenze.md). 83 ausgeführte Tests bestanden, drei Windows-Skips. Bei 5 MiB lag der Median für Eingaben bei 116 ms, für die Live-Vorschau bei 762 ms. Schreibgrenze unverändert.
