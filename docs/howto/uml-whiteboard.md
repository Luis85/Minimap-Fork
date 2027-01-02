# UML mit Agenten im Whiteboard

Für mehrere Sichten und gemeinsame Entscheidungen gibt es das [Architekturboard](architecture-board.md).

> Zeig mir als Sequenzdiagramm, wie aus meiner Idee ein Vorhaben und ein Ergebnis werden. Zeichne auf einem neuen Projekt-Whiteboard. Markiere, wo ich entscheide.

Der Agent wählt einen Blickwinkel, benennt die Beteiligten und legt die Zeichnung unter **Whiteboards → Projekt** an. Jede Karte, jede Verbindung und der Rahmen sind Elemente der Canvas. Einen Text per Doppelklick ändern, eine Karte ziehen oder eine Kante neu verbinden. Die Zeichnung bleibt auch ohne Agent bearbeitbar.

## Welches Bild beantwortet die Frage?

| Frage | UML-Diagramm | `kind` |
| --- | --- | --- |
| Welche Begriffe und Beziehungen gibt es? | Klasse | `class` |
| Welche konkreten Instanzen gehören zusammen? | Objekt | `object` |
| Welche Komponente stellt eine Schnittstelle bereit? | Komponente | `component` |
| Wie arbeiten die Teile innerhalb eines Systems zusammen? | Kompositionsstruktur | `composite-structure` |
| Welche Module hängen voneinander ab? | Paket | `package` |
| Wo läuft welches Artefakt? | Verteilung | `deployment` |
| Welche Stereotype erweitern das Modell? | Profil | `profile` |
| Welche Schritte und Entscheidungen gibt es? | Aktivität | `activity` |
| Wann wechselt ein Vorhaben seinen Zustand? | Zustandsautomat | `state-machine` |
| Wer möchte welches Ziel erreichen? | Anwendungsfall | `use-case` |
| Wer schickt wann welche Nachricht? | Sequenz | `sequence` |
| Welche Beteiligten sprechen miteinander? | Kommunikation | `communication` |
| Welche Interaktionen folgen aufeinander? | Interaktionsübersicht | `interaction-overview` |
| Wie ändern sich Zustände an Messpunkten? | Zeitverlauf | `timing` |

## Über die Agenten-API der App

Ab API 1.24 bietet die aktive Canvas-Erweiterung über den MCP-Server `minimap` das Werkzeug `call-operation` für beide Operationen an.

1. `{"operation":"canvas.uml","input":{}}` liefert die Liste. Mit `{"kind":"sequence"}` als Eingabe kommen Rollen, Verbindungen und ein vollständiges Beispiel hinzu. Dafür genügt die Stufe `see`.
2. Das Feld `example` anpassen. Ein [Beispiel auf Deutsch](../diagramme/vorhaben.uml.json) zeigt das Zielbild für Minimap.
3. `canvas.draw-uml` mit `name` und `model` aufrufen. Dafür braucht der Agent die Stufe `control`. Der Name enthält weder Pfad noch Dateiendung. Die App verwendet den Whiteboard-Ordner der aktuellen Umgebung, meldet `canvas.saved` und gibt den relativen Pfad zurück. Bei `exists` einen neuen Namen wählen. Ein ungültiges Modell vor dem erneuten Aufruf korrigieren.

```json
{
  "operation": "canvas.draw-uml",
  "input": {
    "name": "Vom Entwurf zur Freigabe",
    "model": {
      "kind": "state-machine",
      "title": "Wer entscheidet?",
      "nodes": [
        { "id": "draft", "role": "state", "label": "Entwurf" },
        { "id": "ready", "role": "state", "label": "Freigegeben" }
      ],
      "edges": [
        { "from": "draft", "to": "ready", "relation": "transition", "label": "Mensch bestätigt" }
      ]
    }
  }
}
```

## Ohne laufende App

Im Klon genügen Node und das eingecheckte Bündel. Der letzte Befehl erzeugt eine neue Datei. Bei abweichendem Speicherort in `ENVIRONMENT.md` das Ziel anpassen.

```sh
D=.claude/skills/explain-system/diagrams.mjs
node "$D" uml
node "$D" uml sequence
node "$D" whiteboard docs/diagramme/vorhaben.uml.json
node "$D" whiteboard docs/diagramme/vorhaben.uml.json --out Whiteboards/Vorhaben.canvas
```

## Regeln und Grenzen

- Kurze Bezeichner verwenden. IDs beginnen mit einem Buchstaben und sind innerhalb des Modells eindeutig. Maximal 60 Knoten und 120 Verbindungen. `at: [Spalte, Zeile]` platziert Karten optional im Raster ab null. Für Sequenz und Zeitverlauf gilt die Reihenfolge der Eingabe.
- Klassen tragen in `details` zuerst Attribute, dann Operationen mit Klammern. Eine Zeile `---` trennt die Fächer im Editor. Komposition und Aggregation beginnen beim Ganzen. Generalisierung und Realisierung zeigen zum Obertyp beziehungsweise zur Schnittstelle.
- Sequenz und Kommunikation brauchen pro Nachricht eine Beschriftung. Die Reihenfolge bestimmt Zeile oder Nummer. Zeitdiagramme verwenden gleichmäßig verteilte Messpunkte in `ticks` und einen Zustand je Punkt in `details`. Die Zeitabstände sind schematisch.
- Die 14 Diagrammarten unterstützen eine Auswahl der UML-Notation zur Konzeptarbeit. Selbstbeziehungen, verschachtelte Interaktionsfragmente, XMI und eine vollständige UML-Semantikprüfung fehlen. Bei komplexen oder mehrfachen Verbindungen kann man die Anordnung nachbearbeiten. Eine Änderung am Board schreibt das Eingabemodell nicht zurück.
