---
stage: build
---

# 05: Abschnitt „Designsysteme“ in der Seitenleiste

**What to build:** Einklappbarer Abschnitt über den Prototypen mit zweizeiligen Einträgen, „Standard“, Session, „n geändert“, Zuständen, „Alle anzeigen (n)“ und „Nicht eingerichtet“ (D13, D14, D31, D36); Entwurf `DesignSystemSection.vue` aus dem Clickdummy.

**Type:** task

**Blocked by:** 03, 04

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Zeilen wie im Clickdummy: Name mit „Standard“, darunter Session mit Statuswort, „n geändert“, „Tokens ungültig“ (Grund im Tooltip), „Im Worktree geändert“, „→ Datei“; Zahl der Prototypen im Tooltip (D36).
  - Prüfung: standard · Bilder bei 1280 und 700 px · studio
- [ ] Einklappen je Ordner gemerkt; ab sieben Einträgen nur Standard, offenes und auffälliges, dazu „Alle anzeigen (n)“; Standard zuerst, dann nach Namen (D31).
  - Prüfung: test · Auswahl der sichtbaren Einträge · manual
- [ ] Menü je Eintrag (Öffnen, „Standard für neue Prototypen“, Duplizieren, Löschen; Löschen am Standard gesperrt mit Grund) über ⋯, Rechtsklick und Umschalt+F10 (D14, D15).
  - Prüfung: test · Tastaturweg · studio
- [ ] Vorhandene `DESIGN.md` erscheinen unter „Nicht eingerichtet“ mit „Einrichten …“ (D13).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Texte aus dem Katalog (de, en); Status immer als Wort.
  - Prüfung: review · erfüllt wie beschrieben · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 3 (df9b9f01d, 61273852b, 064365c64, b3254c450), Prüfung am Ende. Ab sieben Einträgen genau nach D31 (Standard, offen, auffällig), ohne Auffüllen wie im Clickdummy. Bilder bei 1280/700 px stehen noch aus.
