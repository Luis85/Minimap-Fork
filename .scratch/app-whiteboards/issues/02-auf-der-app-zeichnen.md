---
stage: build
---

# 02: Auf der App zeichnen

**What to build:** Ein Umschalter in der Titelzeile legt ein Whiteboard über die App; mit Stift und Pfeil zeichnet man darauf, jede Seite hat ihre eigene Zeichnung.

**Type:** task

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 4, 7, 8, 9

**Anforderungen:** A1, A4, A5, A9

## Abnahmekriterien

- [ ] Der Umschalter in der Titelzeile legt das Whiteboard über die gezeigte Ansicht und nimmt es wieder weg; Esc schließt es auch.
  - Prüfung: standard · Ansicht darunter unverändert, Fokus kehrt zurück · manual
- [ ] Stift und Pfeil zeichnen in vier Farben; „Rückgängig“ und „Alles löschen“ wirken.
  - Prüfung: standard · Striche und Pfeile stehen, wo gezogen wurde; ein Klick hinterlässt nichts · manual
- [ ] Solange Stift oder Pfeil gewählt ist, nimmt die App unter der Titelzeile keine Klicks und Tasten an.
  - Prüfung: standard · App ist `inert`, danach wieder bedienbar · manual
- [ ] Jede Seite zeigt ihre eigene Zeichnung, auch nach Aus- und Einschalten und nach einem Seitenwechsel.
  - Prüfung: standard · Zwei Seiten, zwei Zeichnungen · manual
- [ ] Alle Knöpfe haben Namen für Vorleser, die Texte stehen deutsch und englisch im Katalog.
  - Prüfung: standard · Rollen und Namen im Komponententest · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Berührt: `TitleBarShell.vue`, `AppIcon.vue`, `styles/tokens.css`, Katalog, `docs/architecture.md` für den Platz der neuen Dateien.
- `GLOSSARY.md`: „Whiteboard“ als eigener Begriff. Bisher steht das Wort dort unter „Canvas“ als zu vermeiden.

## Comments

- 2026-12-23: gebaut in Welle 1 (312e64ca4, 0d06add81), Prüfung am Ende.
