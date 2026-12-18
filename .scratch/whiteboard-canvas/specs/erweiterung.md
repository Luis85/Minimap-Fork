# Erweiterung `minimap` im Dateiformat

Stand von [03 · Zeichnen und strukturieren](../issues/03-zeichnen.md), nach [Entscheidung 35](../spec.md). Beispiel: [`fixtures/whiteboards/zeichnen.canvas`](../../../fixtures/whiteboards/zeichnen.canvas), geprüft im Roundtrip-Test `tests/unit/shared/canvas/drawing-roundtrip.test.ts`.

## Aufbau

- `metadata.minimap` gehört Minimap. Darin stehen `version` (zurzeit `1`) und je Eintrag eine Liste des Boards, bisher `strokes` für Freihandstriche.
- Ein Strich hat `id` und `points` (abwechselnd x und y in Canvas-Koordinaten). `tool`, `color`, `width` (1 bis 32), `opacity` (10 bis 100) und `tip` (`round`, `flat`, `taper`, `chisel`) sind optional. Ohne diese Angaben zeichnet Minimap einen dünnen, runden Strich in der gedämpften Schriftfarbe.
- `minimap` an einem Knoten oder an einer Kante trägt Einträge des Elements: `ref` für verknüpfte Quellen (04) und `kind: "sticky"` für eine Haftnotiz.
- Das Modul ist `src/shared/canvas/minimap-extension.ts`. Spätere Tickets (09, 11, 26, 33) ergänzen dort ihren Eintrag in `BOARD_ENTRIES` oder `ITEM_ENTRIES`.

## Darstellung außerhalb von Minimap

- Eine Haftnotiz ist ein gewöhnlicher Textknoten mit Farbe `3` (Gelb). Obsidian und andere JSON-Canvas-Programme zeigen sie als gelbe Textkarte.
- Freihandstriche stehen nur unter `metadata.minimap`. Andere Programme zeigen sie nicht.
- Ob ein anderes Programm beim Speichern `metadata.minimap` und `minimap` an den Knoten behält, hängt von diesem Programm ab.

## Schutz

- Minimap ändert in der Erweiterung nur den betroffenen Eintrag. Unbekannte Schlüssel, unlesbare Striche und fremde Felder bleiben erhalten.
- Nennt `metadata.minimap.version` eine neuere Version oder ist die Erweiterung unlesbar, öffnet Minimap das Board nur zum Ansehen und zeigt dazu einen Hinweis. Die Datei bleibt unverändert.
- Ändern beide Seiten die Striche zugleich, führt Minimap die Listen je Strich über die `id` zusammen.
