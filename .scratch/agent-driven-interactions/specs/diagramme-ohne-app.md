# Diagramme ohne laufende App

Wer ein unbekanntes Projekt klont, lässt sich von seinem Agenten ein Systemkontext-Diagramm als Bild zeigen. Minimap läuft dabei nicht, das Projekt wird weder installiert noch gebaut.

Der Agent liest das Projekt und schreibt das C4-Modell. Prüfen, Anordnen und Zeichnen macht der Kern aus `src/shared/interactions/c4/`: gleiches Modell, gleiches SVG.

## Entscheidungen

1. Eigener Weg auf dem vorhandenen C4-Kern, kein Archify (Nutzer, 23. Dezember 2026).
2. Das Layout des Systemkontexts kommt zuerst, als Clickdummy (Nutzer, 23. Dezember 2026).

## Vorschläge, noch nicht entschieden

- Der Systemkontext bekommt ein eigenes Layout: System in der Mitte, Personen darüber, Nachbarsysteme links und rechts, Verbindungen der Nachbarn untereinander außen herum. [Clickdummy](../prototype/systemkontext/README.md)
- Das Bild hat Titel, Stand und Legende. Hell ist die Vorgabe, dunkel eine Option.
- Drei Befehle: `diagram check` (Modell und Quellen), `diagram render` (SVG, PNG), `diagram facts` (Kandidaten mit Datei und Zeile).
- Ein Bündel ohne `node_modules` liegt beim Skill `system-context`; die CI prüft, ob es aktuell ist. Voraussetzung ist nur Node.
- PNG über einen installierten Edge oder Chrome, ohne Browser bleibt es beim SVG.
- Quellen dürfen überall im Projekt liegen, nicht nur unter `src/`.
- MCP später, mit denselben Funktionen.
