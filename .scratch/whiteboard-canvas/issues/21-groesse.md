# 21: Größe an acht Griffen ändern

**What to build:** Die vorhandene Größenänderung am ausgewählten Canvas-Knoten mit vier Eck- und vier Seitengriffen bedienen. Die runden Anschlüsse bleiben unterscheidbar und erreichbar.

**Type:** task

**Blocked by:** 18

**Status:** needs-triage

## Abnahmekriterien

- [ ] Oben und unten ändern nur die Höhe, links und rechts nur die Breite. An jeder Ecke ändern sich beide Maße. Die gegenüberliegende Seite oder Ecke bleibt stehen.
- [ ] Die Trefferflächen sind bei mehreren Zoomstufen erreichbar. Beim Ziehen bleiben Verbindungen am Element und Breite und Höhe erscheinen als Zahlen.
- [ ] Mindestmaße verhindern ein Umklappen. Umschalt an einer Ecke erhält das Verhältnis. Hilfslinien und Einrasten gelten auch an den Griffen. Alt erlaubt freies Ziehen.
- [ ] Escape verwirft die laufende Bewegung. Rückgängig stellt alle Maße und die Position in einem Schritt wieder her. Über „Größe ändern“ sind Zahlenwerte ohne Ziehen erreichbar.
- [ ] Die Aktion verändert keine verknüpfte Quelle. Ein- und Ausklappen, Gruppenbewegung und Skalieren von Rahmen bleiben getrennt bedienbar.

## Comments

[Bedienbeispiel](../../whiteboards/prototype/bibliothek/clickdummy.html#bedienung) · [Bestehende Komponente](../../../src/renderer/src/components/canvas/CanvasNode.vue)
