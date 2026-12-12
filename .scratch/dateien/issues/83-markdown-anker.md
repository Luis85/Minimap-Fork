---
stage: build
---

# 83: Rückmeldungen nach Änderungen wiederfinden

**What to build:** Zitat, Kontext, Abschnitt, Zeilen und Version verankern eine Rückmeldung.

**Type:** task

**Blocked by:** 75, 82

**Status:** ready-for-agent

M6 · Agenten-Review · [Spezifikation, Q38](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Eindeutige Verschiebung folgt automatisch. Ähnliche und mehrdeutige Ziele benötigen Bestätigung. Entfernte Zitate bleiben nachvollziehbar.
- [ ] Verschieben, Ersetzen, Verdoppeln und Löschen mit demselben Ausgangstext testen.

## Comments

- 90f15a240 gebaut in Welle 9, Prüfung am Ende.
- 33 gezielte Tests nach Integration mit Auswahl und Rücknahme bestanden. Die Quelle der Anker wird auf LF normalisiert. Auswahl und Vergleich verwenden denselben Pfad zur Verankerung.
