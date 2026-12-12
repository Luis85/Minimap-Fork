---
stage: build
---

# 47: Breite Tabellen sortieren und exportieren

**What to build:** Tabellen erhalten einen festen Kopf, lokale Sortierung und Kopieraktionen.

**Type:** task

**Blocked by:** 45

**Status:** ready-for-agent

M2 · Markdown-Elemente · [Spezifikation, Q15, Q74](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Großansicht, horizontale Hinweise, Zellkopie und Markdown-, CSV- und TSV-Ausgabe sind erreichbar. Reihenfolge ist rücksetzbar.
- [ ] Trennzeichen, Anführungszeichen und leere Zellen testen. Sortieren lässt die Quelldatei unverändert.

## Comments

- c478f1f03 gebaut in Welle 8, Prüfung am Ende.
- 11 gezielte Integrationstests sowie Chromium und WebKit bestanden. Export verwendet die sichtbare Reihenfolge, die Datei bleibt unverändert.
