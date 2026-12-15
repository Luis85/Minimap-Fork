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
- [ ] Der Inspektor rechts lässt sich öffnen, zwischen Details und Agent umschalten und wieder schließen. Die ausgewählte Karte bleibt sichtbar und ist für den Agentenauftrag vorausgewählt.
- [ ] Bei 700, 1030 und 1280 Pixeln bleiben Werkzeuge erreichbar und der Hintergrund ist auch mit geöffneten Aufträgen durchgehend.
- [ ] Dateivorschau und Workflow-Editor bleiben bedienbar.

## Comments

[Bestand](../specs/bestand.md) · [Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#editor&jobs)
