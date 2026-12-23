# Diagramme ohne laufende App

Wer ein unbekanntes Projekt klont, lässt es sich von seinem Agenten in Bildern erklären: vom Systemkontext bis zum einzelnen Ablauf, als Geschichte in Schritten. Minimap läuft dabei nicht, das Projekt wird weder installiert noch gebaut.

Der Agent liest das Projekt und schreibt eine Diagrammdatei. Prüfen, Anordnen und Zeichnen machen Kommandos: gleiche Datei, gleiches Bild.

## Entscheidungen

1. Eigener Weg auf dem vorhandenen C4-Kern, kein Archify (Nutzer, 23. Dezember 2026).
2. Das Layout des Systemkontexts kommt zuerst, als Clickdummy (Nutzer, 23. Dezember 2026). Mit dem Auftrag zum Bau gilt es als angenommen.
3. Das System lässt sich einfach um Diagrammtypen erweitern, zeigt ein Projekt auf vielen Detailstufen und gibt dem Agenten einfache Werkzeuge, um Zusammenhänge als Geschichte zu zeigen (Nutzer, 23. Dezember 2026).
4. Der Diagramm-Generator ist eine Kern-Erweiterung von Minimap und folgt Architektur und Mustern des Projekts (Nutzer, 23. Dezember 2026).
5. Belege dürfen überall im Projekt liegen, auch beim Baustein `architecture` in der App (Nutzer, 23. Dezember 2026).

## Festlegungen beim Bau

Vom Agenten getroffen, im Review zu bestätigen:

- Ein Typ ist eine Datei und eine Zeile in der Liste (`src/shared/diagrams/types/`). Er rechnet nur eine Szene aus; Farben, Fokus, Titel, Legende, Story und Kommandos sind für alle gleich.
- Zwei Typen zum Start: `c4` mit sieben Sichten auf ein Modell, `mermaid` für alles, was Pele zeichnet.
- Der Systemkontext hat ein eigenes Layout, der Ablauf auch (Lebenslinien). Die übrigen Sichten stehen in Zeilen nach ihrem Rang entlang der Verbindungen, mit verschachtelten Grenzen und Beschriftungen neben der Linie; so bleiben sie auf 800 Pixel lesbar.
- Der Fokus nimmt die anderen Teile zurück; die Anordnung bleibt gleich.
- Die Kern-Erweiterung `diagrams` ist abschaltbar und zeigt Dateien auf `.diagrams.json` im Feld als Story. Abgeschaltet zeigt das Feld den Text; Kommandos und Skill gehen weiter.
- Der Zeichner bleibt in `src/shared/diagrams/` außerhalb der Erweiterung, weil die Kommandos ihn ohne App brauchen. Die Erweiterung hat keinen Vertrag und kein `uses`: Den Text liefert die Vorschau, und der C4-Kern gehört nicht zu `interactions`. Ticket 73 darf keinen Kreis zwischen beiden schaffen.
- Kommandos `types`, `docs`, `check`, `render`, `story`, Ausgabe als JSON. Das Bündel liegt eingecheckt beim Skill `explain-system` und braucht nur Node; ein Unit-Test vergleicht es mit dem Quelltext.
- PNG über einen installierten Chrome, Edge oder Chromium. Ohne Browser bleibt es beim SVG, und die Ausgabe sagt es.
- Belege dürfen überall im Projekt liegen, nicht nur unter `src/`. Das gilt auch für den Baustein `architecture`; `..`, absolute Pfade und Laufwerke bleiben abgewiesen.

## Offen

- Der Skill liegt in diesem Repository. Andere Projekte bekommen ihn noch nicht über „Projekt einrichten …“ (Ticket 72).
- Die App und ihr Export zeichnen den Systemkontext weiter im alten Layout (Ticket 73).
- Kandidaten mit Datei und Zeile ohne Modell finden (`facts`) und MCP: noch keine Tickets.
