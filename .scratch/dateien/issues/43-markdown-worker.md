---
stage: build
---

# 43: Renderaufträge begrenzen und wiederverwenden

**What to build:** Unveränderte Ergebnisse bleiben begrenzt im RAM und veraltete Aufträge werden verworfen.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

M1 · Reader · [Spezifikation, Q77, Q79, Q80, Q90](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Änderungen an Inhalt, Profil oder Sprache invalidieren passende Einträge. Schließen der Umgebung gibt den Cache frei.
- [ ] Worker-Fehler, Zeitlimit und vertauschte Antwortreihenfolge testen. Aufwand vor und nach Wiederverwendung messen.

## Comments

- 232045f2 gebaut in Welle 1, Prüfung am Ende.
