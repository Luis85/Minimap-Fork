# 07: Zeichenfläche bis an den App-Rahmen

**What to build:** CanvasSurface im Whiteboard ohne Innenabstand über die gesamte verfügbare Fläche anzeigen.

**Type:** task

**Blocked by:** 01, whiteboards/02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Hintergrund berührt Kopfzeile, Fußzeile, linke und rechte Seitenleiste ohne Abstand. Bei geschlossener Leiste wächst die Fläche bis zur nächsten Kante.
- [ ] Werkzeuge schweben über der Fläche. Zoom und Einpassen verändern nur den Ausschnitt. Die Bibliothek behält ihre Seitenabstände.
- [ ] Die Zeichenwerkzeuge sind links vertikal angeordnet. Direkt über der Auswahl wechseln die Schnellaktionen mit dem Elementtyp. Ein Klick auf die freie Fläche hebt die Auswahl auf.
- [ ] Die rechte Leiste öffnet nur nach expliziter Wahl im Kontextmenü. Anklicken und Verbinden lassen sie geschlossen.
- [ ] Der Inspektor zeigt je nach Auswahl Board, Mehrfachauswahl, Gruppe, Element oder Verbindung. Position und Größe lassen sich numerisch bearbeiten. Farben, Typ und weitere Aktionen passen zur Auswahl. Die ausgewählte Karte bleibt sichtbar.
- [ ] Der Sparkle-Button bleibt oben rechts erreichbar und schaltet den Chat am unteren Rand ein und aus. Die Schaltfläche zeigt den Zustand an. Eine geschlossene Eingabe belegt keinen Platz auf dem Canvas.
- [ ] Bei 700, 1030 und 1280 Pixeln bleiben Werkzeuge erreichbar und der Hintergrund ist auch mit geöffneten Aufträgen durchgehend.
- [ ] Dateivorschau und Workflow-Editor bleiben bedienbar.

## Comments

[Bestand](../specs/bestand.md) · [Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#editor&jobs)
