# 05: Übersicht der Skills

**What to build:** Eine Übersicht zeigt alle Skills des Projekts und die persönlichen, zum Suchen, Filtern und Öffnen.

**Type:** task

**Blocked by:** 04

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D2, D4, D5, D10, D14, D18

## Abnahmekriterien

- [ ] „Skills“ ist ein eigener Ribbon-Bereich mit Eintrag unter „Gehe zu“ und lässt sich ausblenden und umordnen wie die anderen.
  - Prüfung: standard · öffnen, ausblenden, über „Gehe zu“ öffnen · studio
- [ ] Die Seitenleiste zeigt „Zu verbessern“ und „Zuletzt bearbeitet“ (höchstens fünf), keinen Skill doppelt; ihre Überschrift führt vom Editor zurück zur Übersicht.
  - Prüfung: standard · leer, gefüllt, Skill offen · studio
- [ ] Die Übersicht listet Skills aus `.claude/skills/` und `.agents/skills/` des Projekts und die persönlichen; ein Skill in beiden Ordnern steht einmal da.
  - Prüfung: standard · Fixtures mit einem, beiden und persönlichem Ordner · manual
- [ ] Suche und Filter nach Herkunft und „Zu verbessern“ grenzen die Liste ein; ohne Treffer lässt sich der Filter zurücksetzen.
  - Prüfung: standard · Treffer, keine Treffer, zurücksetzen · studio
- [ ] Jede Zeile nennt als Wort, was zutrifft: „abweichend“, „Verweis fehlt“, „ohne Rückfrage“, „aus Workflow“, „persönlich“.
  - Prüfung: review · je Zustand eine Zeile, auch bei 700 px sichtbar · studio
- [ ] „Ohne Rückfrage“ erscheint bei Freigaben, Hooks und eingebetteten Befehlen.
  - Prüfung: review · je ein Skill mit genau einer der drei Arten · manual
- [ ] Eine unlesbare oder fehlerhafte `SKILL.md` steht mit dem Grund in der Liste und stört die anderen nicht.
  - Prüfung: standard · Fixture mit kaputtem Kopf · manual
- [ ] Ändert ein Agent einen Skill, zeigt die Übersicht den neuen Stand ohne Zutun.
  - Prüfung: standard · Datei von außen ändern · manual

## Comments

25.12.2026 · Platz entschieden: eigener Ribbon-Bereich (D14). Zeigt eine Notizzahl erst mit 13 und Nutzung erst mit 12.
