---
stage: build
---

# 84: Rückmeldung direkt am Text schreiben

**What to build:** Eine Textauswahl öffnet die Eingabe mit Kommentar als Vorgabe.

**Type:** task

**Blocked by:** 81, 83

**Status:** ready-for-agent

M6 · Agenten-Review · [Spezifikation, Q33, Q34, Q35](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Art wählen, speichern und zwischen Randindikator, Markierung und Rückmeldung springen. Abbrechen hinterlässt keine Datei.
- [ ] Überlappende Zitate und mehrzeilige Auswahl per Tastatur testen. Die Leseposition bleibt erhalten.

## Comments

- 928b0ea4a gebaut in Welle 11, Prüfung am Ende.
- Vier Browserprüfungen in Chromium und WebKit bei 350 und 1050 px. Zwei Unit-Tests bestanden. Der Webtransport speichert nur im Speicher des Testfensters. Keine echte Session angesprochen.
