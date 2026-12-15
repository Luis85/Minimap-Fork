# 08: Auf großen Whiteboards navigieren

**What to build:** Die vorhandene Navigation von CanvasSurface um eine Minimap, benannte Ansichten und eine gemeinsame Suche nach Elementen, Lesezeichen und Rahmen erweitern.

**Type:** task

**Blocked by:** 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Setzen und Entfernen eines Lesezeichens zeigen eine kurze Bestätigung und aktualisieren die Liste links und die Anzahl unten. Bei eingeklappter Seitenleiste bleibt der Zugriff über die Fußzeile erhalten.
- [ ] Bei starker Verkleinerung bleiben Rahmennamen und Elementzahlen lesbar und bieten einen Sprung zu den Details.
- [ ] Das Rad zoomt ohne Zusatztaste an der Zeigerposition. Die Ansicht lässt sich mit Leertaste und Ziehen, der mittleren Maustaste oder dem Handwerkzeug verschieben. Ein scrollbarer Text im Bearbeitungsmodus behält sein eigenes Scrollverhalten.
- [ ] Einpassen zeigt alle Karten, Rahmen und Freihandlinien. Werkzeuge und offene Seitenleisten verdecken keine Ziele.
- [ ] Die ausblendbare Minimap zeigt den aktuellen Ausschnitt. Klicken und Ziehen bewegen ihn ohne Änderungen am Board.
- [ ] Benannte Ansichten lassen sich speichern, aufrufen und entfernen. Sie stellen Position und Zoom wieder her.
- [ ] Lesezeichen folgen verschobenen Elementen und springen nach dem Löschen nie auf ein anderes Element.
- [ ] Die Suche erreicht auch Rahmen und Elemente außerhalb des sichtbaren Ausschnitts per Tastatur.
- [ ] Die Navigation verändert weder die Inhalte der Canvas-Datei noch deren Bearbeitungsverlauf.

## Comments

[Großes Beispiel mit zwei Rahmen](../../whiteboards/prototype/bibliothek/clickdummy.html#navigation) · [Vorhandene Zeichenfläche](../../../src/renderer/src/components/canvas/CanvasSurface.vue)
