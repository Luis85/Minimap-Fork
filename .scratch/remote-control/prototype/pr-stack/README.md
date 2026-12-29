# Gedankenbaum · Entwurf für #385

Mit `npm run clickdummy -- remote-control/pr-stack` starten. Für eine einzelne HTML-Datei `npm run clickdummy:build -- remote-control/pr-stack` ausführen und `dist/clickdummy.html` in diesem Ordner öffnen. Die Werkbank am rechten unteren Rand gehört zum Prototyp.

## Den eigenen Weg finden

Mit `#karte&pfad` öffnet sich die Karte am siebten Zettel. „Alle Zweige“ zeigt die Umgebung, „Nur Pfad“ passt die Herkunft ein. Oben auf „Pfad · 7“ tippen. Vom ersten Chat bis „Querverweise“ hat jeder Gedanke eine Nummer. „Watcher“ wählen, dort den jetzt vierstufigen Pfad ansehen und über „Zurück zu Querverweise“ zurückspringen. Die Nummern auf der Karte entsprechen den Positionen in diesem Pfad. Im Entwurfsformular lässt er sich lesen, ohne die Eingabe zu verlieren.

## Ausprobieren

1. **Liste** (#liste). Beim ersten Chat „Minimap unterwegs“ beginnen. Den Pfeil an #372 einklappen und wieder aufklappen. Einen Zettel antippen, um seine Unterhaltung zu lesen.
2. **Karte** (#karte). Mit der Maus oder einem Finger verschieben. Mit Plus, Minus, Mausrad oder zwei Fingern zoomen. „Alles zeigen“ passt den gesamten Baum ein. „Zur Auswahl“ holt den markierten Zettel in Lesedistanz. Über „Pfad“ den ersten Chat auswählen.
3. **Verweise.** „Geräte koppeln“ öffnen, zum Watcher springen und zurückgehen. Über „Querverweise“ einen zweiten Bezug hinzufügen oder lösen. Der Baum bleibt gleich.
4. **PR-Stack.** #384 öffnen, einen PR abzweigen und Titel sowie Kerngedanken eingeben. Die Basis in der Vorschau prüfen. Nach Bestätigung bleibt die neue Auswahl auch beim Wechsel der Ansicht erhalten. Vom selben Zettel aus einen Chat abzweigen und die beiden Geschwister vergleichen.
5. **Geändertes Ziel** (#liste&ziel). #385 entstand aus #387. Die simulierte Git-Basis ist nun #384. Die Nummern im geöffneten PR zeigen den aktuellen Stack. Der Pfad oben zeigt weiterhin die Herkunft.

## Weitere Zustände

- #liste&anfang zeigt nur den ersten Chat.
- #karte&last ergänzt zwölf Varianten am Server. In der Gesamtansicht zum Lesen wieder hineinzoomen.
- #liste&lang prüft den Zeilenumbruch mit einem langen Titel.

Der Rahmen verwendet den früheren Kopf der Handyseite (`../hauptchat/ScreenHeader.vue`), Minimap-Stile und die Clickdummy-Werkbank. Die PR-Nummern stammen aus dem Stack von #372. Zetteltexte, Gesprächsverläufe, Verweise und neue PRs sind Beispiele. Status, Titel und Branches werden nicht live abgefragt. Der Entwurf liest und schreibt weder Git noch GitHub. Änderungen verschwinden beim Neuladen. Das Beispiel zeigt das Verzweigen am Zettel. Eine bestimmte frühere Antwort auswählen, echte Sessions starten, veröffentlichen und die Wiederaufnahme nach einem Fehler gehören zur späteren Umsetzung.
