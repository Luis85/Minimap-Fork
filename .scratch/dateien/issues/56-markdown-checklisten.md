---
stage: build
---

# 56: Aufgaben in der Vorschau abhaken

**What to build:** Nutzer können einzelne Aufgaben ändern und den Fortschritt je Liste sehen.

**Type:** task

**Blocked by:** 53

**Status:** ready-for-agent

M2 · Markdown-Elemente · [Spezifikation, Q20, Q89](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Nur das betroffene Zeichen ändert sich. Rückgängig erhält Zeilenenden und übrige Entwurfsänderungen.
- [ ] Verschachtelung, doppelte Texte, veraltete Dateifassung und schreibgeschützte oder gekürzte Ansichten prüfen. In Chat und Canvas bleibt die Liste passiv.

## Comments

- dc87f6d8d gebaut in Welle 9, Prüfung am Ende.
- 46 gezielte Tests bestanden, zwei Symlink-Tests unter Windows übersprungen. Einzelne Aufgaben ändern nur das Markierungszeichen im Entwurf. Die bestehende Speicherung entscheidet über den Zeitpunkt des Schreibens.
- 7fd8dd1e8 erhält bei unveränderter Zeilenzahl die gemischten Zeilenenden einschließlich Rückgängig. Bei geänderter Zeilenzahl gilt das erste Zeilenende.
