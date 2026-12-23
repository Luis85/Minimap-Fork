# Clickdummy: Präsentations-Whiteboard

Entwurf zu [app-whiteboards/01](../../issues/01-clickdummy.md), Plan: [praesentation.md](../../specs/praesentation.md).

- Mit Neuladen: `npm run clickdummy -- app-whiteboards/praesentation`
- Als eine Datei: `npm run clickdummy:build -- app-whiteboards/praesentation --app`

## Durchklicken

1. In der Titelzeile, links neben der Lupe: „Auf der App zeichnen“ schaltet das Whiteboard über der App ein und aus.
2. Laserpointer (L), Stift (P) und Pfeil (A) in der Leiste unten. Ein Doppelklick auf die Fläche legt eine Notiz an.
3. Notiz ziehen verschiebt sie, Doppelklick ändert sie, das Kreuz oder Entf löscht sie.
4. Daneben „Neues Whiteboard“: leere Fläche mit denselben Werkzeugen, dazu „Speichern“ (Strg+S).
5. Esc schließt. Mit ungespeicherter Zeichnung fragt das leere Whiteboard nach.

## Zustände

`#app`, `#ueber-app`, `#laser`, `#leer`, `#skizze`, `#speichern`, `#verlassen`. Mit `&last` 60 Striche und 24 Notizen, mit `&startseite` das Fenster ohne Ordner, mit `&lang=en` Englisch.

## Echt und erfunden

- Echt: das Fenster der App mit den Beispieldaten, Dialograhmen, Rückfrage, Knöpfe, Stapel der Overlays.
- Neu: beide Knöpfe, Fläche, Leiste, Notiz, Laserpointer, Dialog zum Speichern, vier Symbole und vier Farbtokens.
- „Speichern“ schreibt nichts. Das Panel „Prototyp“ zeigt im Protokoll Pfad und Inhalt der `.canvas`.
- Fehlt noch: ein gespeichertes Whiteboard wieder öffnen (A8), Fehler beim Speichern, ein Name, den es schon gibt.
