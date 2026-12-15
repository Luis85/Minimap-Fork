# 09: Verschachtelte Rahmen bearbeiten

**What to build:** Vorhandene Canvas-Gruppen um verschachtelbare Rahmen mit Größenänderung, Ein- und Ausklappen und automatischer Anordnung erweitern.

**Type:** task

**Blocked by:** 03, 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Rahmen hat eine Titelzeile mit einem zentrierten SVG-Pfeil. Ein- und Ausklappen bleiben bei kleinem Zoom erreichbar. Verbindungspunkte blockieren den Pfeil nicht.
- [ ] Vollständig enthaltene Elemente und Freihandlinien bewegen sich mit dem Rahmen. Verschachtelte Inhalte werden genau einmal verschoben oder skaliert.
- [ ] Reihe, Spalte und Raster ordnen direkte Kinder an und erhalten die Struktur der Unterrahmen.
- [ ] Einklappen verbirgt Inhalte und zugehörige Verbindungen. Aufklappen erhält den vorherigen Zustand der Unterrahmen.
- [ ] Rahmen und Unterrahmen entstehen ohne Pflichtdialog. Beim Entfernen ist „Nur Rahmen entfernen“ vorausgewählt. Löschen mit Inhalt erfordert eine bewusste Auswahl. Rückgängig und Wiederholen stellen den jeweiligen Zustand wieder her.
- [ ] Der Sprung zu einem verdeckten Element öffnet seine übergeordneten Rahmen. Die Minimap folgt dem sichtbaren Zustand.

## Comments

[Beispiel](../../whiteboards/prototype/bibliothek/clickdummy.html#frames) · [Bestehende Gruppengeometrie](../../../src/shared/canvas/geometry.ts) und [Verschieben](../../../src/renderer/src/canvas/drag.ts).
