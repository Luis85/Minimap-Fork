---
stage: build
---

# 85: Rückmeldungen filtern und auswählen

**What to build:** Gliederung und Review teilen sich die rechte Seitenleiste.

**Type:** task

**Blocked by:** 57, 84

**Status:** ready-for-agent

M6 · Agenten-Review · [Spezifikation, Q39](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Zähler, Filter nach Art und Status sowie einzelne oder alle offenen Punkte auswählen. Im schmalen Feld als Overlay bedienen.
- [ ] Leere Liste, Filterwechsel und erledigte Punkte testen. Keine verborgene Rückmeldung versehentlich zur Übergabe auswählen.

## Comments

- c01380363 gebaut in Welle 11, Prüfung am Ende.
- 14 gezielte Tests und zwei Chromium-Prüfungen mit Filterwechsel, Status und schmalem Feld bestanden. Nur sichtbare offene Punkte bleiben für die Übergabe ausgewählt.
