# Präsentations-Whiteboard

Stand 23.12.2026 · Profil: standard

## Problem

Wer mit Minimap präsentiert, will schnell etwas aufmalen, entwerfen oder festhalten. In der App gibt es dafür nichts, was über der gezeigten Ansicht liegt oder ohne Vorbereitung leer bereitsteht. Quelle: Auftrag des Nutzers vom 23.12.2026.

## Ziel

Während einer Präsentation aus der Titelzeile heraus zeigen, zeichnen und notieren. Ausgangswert und Messung: unbekannt.

## Umfang

Zeichnen über der App und ein leeres Whiteboard, beide mit denselben vier Werkzeugen. Nicht enthalten: Bibliothek, Vorlagen, Formen, Bilder, Zoom, Zusammenarbeit, Agenten.

## Anforderungen

- **A1** · muss · Ein Umschalter in der Titelzeile legt ein Whiteboard über die ganze App in ihrer aktuellen Ansicht und nimmt es wieder weg. · Quelle: Auftrag
- **A2** · muss · Ein Laserpointer zeigt auf Stellen, ohne etwas zu hinterlassen. · Quelle: Auftrag
- **A3** · muss · Ein Doppelklick legt an dieser Stelle eine einfache Notiz an. · Quelle: Auftrag
- **A4** · muss · Mit dem Stift lässt sich frei zeichnen. · Quelle: Auftrag
- **A5** · muss · Pfeile lassen sich ziehen. · Quelle: Auftrag
- **A6** · muss · Die Titelzeile öffnet ein leeres Whiteboard über die komplette App-Größe, mit denselben Werkzeugen. · Quelle: Auftrag
- **A7** · muss · Das leere Whiteboard lässt sich speichern. · Quelle: Auftrag
- **A8** · soll · Ein gespeichertes Whiteboard öffnet sich wieder mit Strichen, Pfeilen und Notizen. · Annahme, folgt aus A7

## Entwurf

- [Clickdummy](../prototype/praesentation/README.md): A1 bis A7

## Entscheidungen

1. Eigener PR ab `main`, nicht in PR #79. · Klein und unabhängig lieferbar; #79 hat Konflikte mit `main`. · Nutzer, 23.12.2026
2. Profil `standard`, zuerst ein Clickdummy. · Nutzer, 23.12.2026
3. Gespeichert wird als `.canvas`, Striche nach dem Format aus PR #79 (`metadata.minimap.strokes`). · Beide Lösungen lesen dieselben Dateien. · Nutzer, 23.12.2026, betrifft A7, A8

## Annahmen im Clickdummy

Vom Nutzer noch nicht entschieden:

- Zeichnungen über der App bleiben beim Ausschalten erhalten, bis man sie leert oder das Fenster schließt.
- Solange das Whiteboard über der App liegt, nimmt die App darunter keine Klicks an, auch nicht mit dem Laserpointer.
- Die Titelzeile bleibt frei, damit Umschalter und Fensterknöpfe erreichbar sind.
- Neue Whiteboards liegen unter `Whiteboards/` im geöffneten Ordner.
- Pfeile stehen als Strich mit `tool: "arrow"` in der Datei. Das Format aus PR #79 kennt diesen Wert noch nicht.

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-23 | übersprungen | Luis85 | Der Nutzer nennt Problem und Lösung selbst |
| G2 | 2026-12-23 | übersprungen | Luis85 | Umfang steht im Auftrag, kleinste nützliche Lösung |
