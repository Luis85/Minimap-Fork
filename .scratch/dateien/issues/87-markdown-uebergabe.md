---
stage: build
---

# 87: Rückmeldungen bewusst an Claude übergeben

**What to build:** Die Übergabe unterstützt bestehende oder neue Session, Prompt-Kopie und direkte Frage zum Absatz.

**Type:** task

**Blocked by:** 78, 86

**Status:** ready-for-agent

M6 · Agenten-Review · [Spezifikation, Q26, Q40, Q46, Q85](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Ziel und Auftrag vor der Aktion prüfen. Nur bestätigte Übergabe merkt den Vergleichsstand. Kontext aus Überschrift oder Auswahl übernehmen.
- [ ] Abbruch, blockierte Session und Doppelklick testen. Keine konkurrierenden Schreibprozesse, keine Nachricht bei reiner Kopie.

## Comments

- b8c5c5af0 gebaut in Welle 13, Prüfung am Ende.
- 54 gezielte Tests und weitere neun nach dem Abgleich erfolgreich. Nur simulierte Sessions. Bei bestehenden Sessions wird der Text eingefügt und das Senden bleibt manuell. Eine Kopie allein erzeugt keinen Prüfstand. Keine echte Nachricht versendet.
- bf9e36760 prüft ausgewählte IDs und Fassungen erneut vor der Übergabe. Nach einem externen Wechsel bleibt die Frage erhalten und gesperrt. Einzelne Fragen ersetzen keine Übergabe mit Rückmeldungsbezug. 25 Tests grün.
