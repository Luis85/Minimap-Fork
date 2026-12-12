---
stage: build
---

# 60: Leseposition und Sprungverlauf erhalten

**What to build:** Zurück und Vor stellen nach einem Sprung Dokument und Lesestelle wieder her.

**Type:** task

**Blocked by:** 57, 59

**Status:** ready-for-agent

M3 · Navigation · [Spezifikation, Q10, Q24](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Der Fensterverlauf unterscheidet gezielte Sprünge von Scrollbewegungen. Wiederöffnen berücksichtigt die letzte Position.
- [ ] In A zu B und dort zu einem Abschnitt springen, zweimal zurück und wieder vor gehen. Fehlendes Ziel ohne Verlust des Ausgangsdokuments prüfen.

## Comments

- 1af3d8e54 gebaut in Welle 6, Prüfung am Ende.
- f40ddb4da bündelt die Explorer-Navigation. 68 gezielte Tests sowie die Browsernavigation zwischen zwei Dokumenten und einem Abschnitt bestanden. Der spätere Bildtest zeigte eine Verschiebung der Leseposition, siehe Ticket 48.
- efd53adf6 behebt TS2345 in view-history.ts:108. Leseposition nur in Ansichten mit Dokument übernehmen. Anschließend gesamte Typprüfung erfolgreich.
