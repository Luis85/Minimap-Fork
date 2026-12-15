# 09: Verschachtelte Rahmen bearbeiten

**What to build:** Vorhandene Canvas-Gruppen um verschachtelbare Rahmen mit Größenänderung, Ein- und Ausklappen und automatischer Anordnung erweitern.

**Type:** task

**Blocked by:** 03, 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Rahmenpalette bietet Standard, Terminal, Desktop und Browser mit Vorschau. Klicken und Platzieren, Ziehen auf die Zeichenfläche, Tastatur und Kontextmenü funktionieren. Bestehende Rahmen ohne Typ bleiben unverändert.
- [ ] Die Schnellleiste und das Kontextmenü wechseln den Rahmentyp. Titel, Maße, Position, Stil, Kinder, Verbindungen und Klappzustand bleiben erhalten. Rückgängig stellt den vorherigen Typ wieder her.
- [ ] Fensterleisten sind rein visuell. Ein Terminal führt keine Befehle aus. Ein Browser öffnet keine Adresse. Die Präsentation zeigt den gewählten Typ.

- [ ] Ein Rahmen hat eine Titelzeile mit einem zentrierten SVG-Pfeil. Ein- und Ausklappen bleiben bei kleinem Zoom erreichbar. Verbindungspunkte blockieren den Pfeil nicht.
- [ ] Vollständig enthaltene Elemente und Freihandlinien bewegen sich mit dem Rahmen. Verschachtelte Inhalte werden genau einmal verschoben oder skaliert.
- [ ] Reihe, Spalte und Raster ordnen direkte Kinder an und erhalten die Struktur der Unterrahmen.
- [ ] Einklappen verbirgt Inhalte und zugehörige Verbindungen. Aufklappen erhält den vorherigen Zustand der Unterrahmen.
- [ ] Rahmen und Unterrahmen entstehen ohne Pflichtdialog. Beim Entfernen ist „Nur Rahmen entfernen“ vorausgewählt. Löschen mit Inhalt erfordert eine bewusste Auswahl. Rückgängig und Wiederholen stellen den jeweiligen Zustand wieder her.
- [ ] Der Sprung zu einem verdeckten Element öffnet seine übergeordneten Rahmen. Die Minimap folgt dem sichtbaren Zustand.

## Comments

[Fensterrahmen im Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#rahmentypen)

[Beispiel](../../whiteboards/prototype/bibliothek/clickdummy.html#frames) · [Bestehende Gruppengeometrie](../../../src/shared/canvas/geometry.ts) und [Verschieben](../../../src/renderer/src/canvas/drag.ts).
