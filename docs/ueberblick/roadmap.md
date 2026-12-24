# Roadmap

Was Minimap als Nächstes besser macht. Ein Vorhaben gilt, sobald es ein Datum unter „Entschieden“ hat; ohne ist es ein Vorschlag. Den Fortschritt zeigt `npm run ueberblick`.

## Jetzt

### Gebautes abnehmen

**Warum:** Agenten bauen schneller, als du abnimmst. Solange der Stapel wächst, weiß niemand, was wirklich fertig ist.

**Fertig, wenn:** Weniger als 200 Tickets warten auf deine Abnahme.

**Gehört dazu:** `alle`

### Erster öffentlicher Release

**Warum:** Bisher gibt es nur Betas. Erst mit einem Release erfahren wir von fremden Nutzern, ob Minimap ihnen hilft.

**Fertig, wenn:** Jemand, der Minimap nicht kennt, installiert es ohne Hilfe und startet die erste Session.

**Gehört dazu:** `epic:early-access-release`, `epic:releasing-and-publishing`

### Agenten und Mensch arbeiten über Minimap zusammen

**Warum:** Agenten sollen zeigen, fragen und erklären können, wo du ohnehin arbeitest, statt in langen Texten im Terminal.

**Fertig, wenn:** Ein Agent zeigt dir etwas in Minimap, stellt eine Frage und bekommt die Antwort, bei jedem unterstützten Anbieter.

**Gehört dazu:** `agenten-zugriff`, `agent-inbox`, `agent-driven-interactions`, #351, #352, #343

## Danach

### Der Autopilot übernimmt mehr

**Warum:** Freigegebene Arbeit soll ohne Klick bis zur Prüfung laufen. Das lohnt sich erst, wenn du mit dem Abnehmen nachkommst.

**Fertig, wenn:** Mehrere Autopiloten arbeiten nebeneinander, ohne sich zu stören, und ein Ereignis an einem Pull Request startet die passende Arbeit.

**Gehört dazu:** `epic:autopilot`, #333

### Von unterwegs weiterarbeiten

**Warum:** Lange Läufe enden oft, wenn du nicht am Rechner sitzt. Laufende Sessions bedienst du schon vom Handy; neue startest du dort noch nicht.

**Fertig, wenn:** Du siehst vom Handy aus, was auf dich wartet, und kannst antworten.

**Gehört dazu:** #306, #358

### Mehrere Konten je Projekt

**Warum:** Das Konto wählst du schon je Session oder Ordner. Wer beruflich und privat arbeitet, will es je Projekt nur einmal festlegen.

**Fertig, wenn:** Ein Projekt merkt sich sein Konto, und jede neue Session nutzt es.

**Gehört dazu:** `mehrere-konten`, #356

## Später

### Studio: von der Idee zum prüfbaren Auftrag

**Warum:** Ein Einfall soll ausprobiert werden können, bevor jemand Code schreibt. Noch ist offen, ob der Grund einer Entscheidung die Übergabe übersteht.

**Fertig, wenn:** Eine Idee aus dem Studio wird gebaut, und der Grund steht noch im Ergebnis.

**Gehört dazu:** `studio-ecs`, #331, #163

### Mit anderen zusammen arbeiten

**Warum:** Teams teilen heute nur die Dateien im Repository. Was darüber hinaus nötig ist, ist nicht entschieden.

**Fertig, wenn:** Entschieden ist, was ein Team in Minimap gemeinsam sieht.

**Gehört dazu:** #72, #336

## Nicht

### Ein vollständiger Code-Editor

**Warum:** Minimap steuert Agenten; zum Programmieren von Hand gibt es Editoren (PRODUCT.md).

### Sessions in der Cloud

**Warum:** In Version 1 läuft alles auf deinem Rechner (PRODUCT.md).
