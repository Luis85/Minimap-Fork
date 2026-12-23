# Präsentations-Whiteboard

Stand 23.12.2026 · Profil: standard

## Problem

Wer mit Minimap präsentiert, will schnell etwas aufmalen, entwerfen oder festhalten. In der App gibt es dafür nichts, was über der gezeigten Ansicht liegt oder ohne Vorbereitung leer bereitsteht. Quelle: Auftrag des Nutzers vom 23.12.2026.

## Ziel

Während einer Präsentation aus der Titelzeile heraus zeigen, zeichnen und notieren. Ausgangswert und Messung: unbekannt.

## Umfang

Zeichnen über der App mit einem eigenen Whiteboard je Seite und ein leeres Whiteboard, beide mit denselben vier Werkzeugen, speicherbar und wieder ladbar. Nicht enthalten: Bibliothek, Vorlagen, Formen, Bilder, Zoom, Zusammenarbeit, Agenten.

## Anforderungen

- **A1** · muss · Ein Umschalter in der Titelzeile legt ein Whiteboard über die ganze App in ihrer aktuellen Ansicht und nimmt es wieder weg. · Quelle: Auftrag
- **A2** · muss · Ein Laserpointer zeigt auf Stellen, ohne etwas zu hinterlassen. · Quelle: Auftrag
- **A3** · muss · Ein Doppelklick legt an dieser Stelle eine einfache Notiz an. · Quelle: Auftrag
- **A4** · muss · Mit dem Stift lässt sich frei zeichnen. · Quelle: Auftrag
- **A5** · muss · Pfeile lassen sich ziehen. · Quelle: Auftrag
- **A6** · muss · Die Titelzeile öffnet ein leeres Whiteboard über die komplette App-Größe, mit denselben Werkzeugen. · Quelle: Auftrag
- **A7** · muss · Das leere Whiteboard lässt sich speichern. · Quelle: Auftrag
- **A8** · muss · Ein gespeichertes Whiteboard lässt sich wieder laden, mit Strichen, Pfeilen und Notizen. · Quelle: Entscheidung 4
- **A9** · muss · Jede Seite der App hat ihr eigenes Whiteboard; es lässt sich speichern und laden. · Quelle: Entscheidung 4
- **A10** · muss · Mit dem Laserpointer über der App bleibt die App bedienbar. · Quelle: Entscheidung 5
- **A11** · muss · Der Speicherort ist je Ordner einstellbar, Vorgabe `Whiteboards/`. · Quelle: Entscheidung 6

## Entwurf

- [Clickdummy](../prototype/praesentation/README.md): A1 bis A11, Speichern und Laden nur simuliert

## Entscheidungen

1. Eigener PR ab `main`, nicht in PR #79. · Klein und unabhängig lieferbar; #79 hat Konflikte mit `main`. · Nutzer, 23.12.2026
2. Profil `standard`, zuerst ein Clickdummy. · Nutzer, 23.12.2026
3. Gespeichert wird als `.canvas`, Striche nach dem Format aus PR #79 (`metadata.minimap.strokes`). · Beide Lösungen lesen dieselben Dateien. · Nutzer, 23.12.2026, betrifft A7, A8
4. Jede Seite kann ihr eigenes Whiteboard haben, speicherbar und wieder ladbar. · Eine Zeichnung passt so immer zum Inhalt darunter. · Nutzer, 23.12.2026, betrifft A8, A9
5. Mit dem Laserpointer gehen Klicks und Scrollen an die App; mit Stift und Pfeil ist sie gesperrt. · Beim Zeigen weiter vorführen. · Nutzer, 23.12.2026, betrifft A10
6. Gespeichert wird in `Whiteboards/` im geöffneten Ordner, der Ort ist einstellbar. · Nutzer, 23.12.2026, betrifft A11

## Annahmen im Clickdummy

Vom Nutzer noch nicht entschieden:

- Eine Seite ist, was der vordere Tab zeigt: ein gespeicherter Workspace, eine Anordnung nach ihren Inhalten (Session, Datei …) oder eine Ansicht wie Archiv oder ein Board. Teilung und aktives Feld zählen nicht.
- Je Seite gibt es ein Whiteboard. Es heißt wie die Seite, speichert ohne Rückfrage nach dem Namen und erscheint beim Einschalten von selbst. „Whiteboard öffnen“ in der Leiste zeigt alle gespeicherten und führt bei dem einer Seite dorthin.
- Ungespeichertes auf einer Seite bleibt, bis das Fenster schließt, und fragt dann nicht nach.
- Mit dem Laserpointer gehört auch der Doppelklick der App. Notizen entstehen mit Stift oder Pfeil.
- Der Speicherort steht als Feld `whiteboards` in `ENVIRONMENT.md` (Einstellungen › Ordner, neben „Backlog“). Ein neuer Ort verschiebt vorhandene Dateien nicht.
- Die Titelzeile bleibt frei, damit Umschalter und Fensterknöpfe erreichbar sind.
- Zeichnungen hängen an der Fläche des Fensters: Sie scrollen nicht mit, und in einem kleineren Fenster sind sie abgeschnitten.
- Die Datei nennt ihre Seite in `metadata.minimap.page`, Pfeile stehen als Strich mit `tool: "arrow"`. Beides kennt das Format aus PR #79 noch nicht.

## Technisch offen

- Die Gastseite des eingebauten Browsers liegt als eigene View über der App und friert unter einem Overlay ein (`use-guest-freeze.ts`). Mit durchlässigem Laserpointer liegt kein Overlay im Stapel: Über der lebenden Gastseite wären Punkt und Zeichnung nicht zu sehen. Vor den Tickets klären.
- Sessions und Ansichten, die es nicht mehr gibt: wohin ihr gespeichertes Whiteboard beim Öffnen führt.

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-23 | übersprungen | Luis85 | Der Nutzer nennt Problem und Lösung selbst |
| G2 | 2026-12-23 | übersprungen | Luis85 | Umfang steht im Auftrag, kleinste nützliche Lösung |
