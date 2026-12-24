# Whiteboards · Ein gemeinsames System

Grundlage: [App Whiteboards](../../app-whiteboards/specs/praesentation.md) (PR 338, seit 24. Dezember 2026 in `main`) und dieses Epic (PR 79). Der Nutzer hat den Vorschlag am 24. Dezember 2026 bestätigt. Wo dieser Plan den Specs von Bibliothek, Canvas oder Vorlagen widerspricht, gilt dieser Plan.

## Leitgedanke

Ein Whiteboard ist immer eine `.canvas`. Es gibt zwei Arten, daran zu arbeiten: schnell über der App (App Whiteboards) oder gründlich im Editor (Canvas). Beide lesen und schreiben dieselben Dateien und zeigen denselben Inhalt.

## Entscheidungen

1. **Ablage:** Projekt-Boards liegen am Speicherort aus `ENVIRONMENT.md` (Feld `whiteboards`, Standard `Whiteboards/`). Unter `.minimap/whiteboards/` stehen nur der Index und die Vorlagen. Die Bibliothek findet weiter jede `.canvas` des Projekts, auch früher unter `.minimap/whiteboards/` angelegte, und verschiebt nichts. Persönliche Boards bleiben im Profil. Ersetzt in Bibliothek 7 den Ort neuer Projekt-Boards. · Nutzer
2. **Format:** ein gemeinsames Format für Striche, Haftnotizen und Seite unter `src/shared/whiteboard/`. Werkzeuge der Striche: `pen`, `arrow`, `brush`, `marker`, mit Farbe, Dicke, Deckkraft und Spitze. Beide Arten zeigen alle Werkzeuge an, auch die, mit denen sie selbst nicht zeichnen. · Nutzer
3. **Lesen und Speichern:** ein Dateimodul für das Format und die Prüfung auf fremde Änderungen, statt zwei Wegen nebeneinander. · Nutzer
4. **Öffnen:** eine gemeinsame Liste. „Whiteboard öffnen“ bleibt als Schnellzugriff, die Bibliothek zeigt dieselben Dateien mit Vorschau. · Nutzer
5. **Anlegen:** die leere Fläche aus der Titelzeile und der Erstellen-Dialog mit Gruppe und Vorlage bleiben beide. Auf der Fläche führt „Im Editor öffnen“ zum gespeicherten Board. · Nutzer
6. **Abschaltbar:** Bibliothek, Vorlagen und Editor gehören zur Kern-Erweiterung `canvas`. Das schnelle Zeichnen bleibt im Kern und funktioniert auch, wenn die Erweiterung aus ist oder fehlt; „Im Editor öffnen“ fehlt dann. · Nutzer
7. **Umfang:** PR 79 liefert zuerst die 15 gebauten Tickets (Bibliothek 02–08, Canvas 01–04 und 07, Vorlagen 01 und 02, ohne Canvas 05 und 06). Canvas 18, Vorlagen 05 und alle übrigen folgen in eigenen PRs. · Nutzer

## Folge aus 3 und 6

Weil die Bibliothek abschaltbar ist, bekommt sie einen eigenen Bereich des Vertrags in der Erweiterung (`whiteboardLibrary`). Der Bereich `whiteboards` des schnellen Zeichnens bleibt im Kern. Gemeinsam sind Format, Prüfung und Schreiben, nicht der Kanal.

## Schritte

1. `main` einmergen und die Bibliothek in die Kern-Erweiterung `canvas` legen.
2. Format, Dateimodul und Ablage vereinheitlichen (Entscheidungen 1 bis 3).
3. Übergänge zwischen beiden Arten: „Im Editor öffnen“, gemeinsame Liste (Entscheidungen 4 und 5).
4. Prüfung, Review und Abnahme der 15 Tickets.
