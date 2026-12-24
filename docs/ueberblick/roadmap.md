# Roadmap

Was Minimap als Nächstes besser macht. Ein Vorhaben gilt, sobald es ein Datum unter „Entschieden“ hat; ohne ist es ein Vorschlag. Den Fortschritt zeigt `npm run ueberblick`.

## Jetzt

### Gebautes abnehmen

**Warum:** Rund 990 Tickets sind gebaut und warten auf deine Abnahme, 334 sind geschlossen (24.12.2026). Solange das so ist, weiß niemand, was wirklich fertig ist.

**Fertig, wenn:** Der Stapel in „Verify“ schrumpft jede Woche, und Neues kommt nur dazu, wenn du es zeitnah prüfen kannst.

**Gehört dazu:** `epic:pruefen-und-abnehmen`

### Erster öffentlicher Release

**Warum:** Bisher gibt es nur Betas, die letzte vom 16.12.2026. Erst mit einem Release erfahren wir von fremden Nutzern, ob Minimap ihnen hilft.

**Fertig, wenn:** Jemand, der Minimap nicht kennt, installiert es ohne Hilfe und startet die erste Session.

**Gehört dazu:** `epic:early-access-release`, `epic:releasing-and-publishing`, #284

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

**Warum:** Lange Läufe enden selten dann, wenn du am Rechner sitzt.

**Fertig, wenn:** Du siehst vom Handy aus, was auf dich wartet, und kannst antworten.

**Gehört dazu:** #358

### Mehrere Konten je Projekt

**Warum:** Wer beruflich und privat mit Agenten arbeitet, braucht je Projekt das richtige Konto.

**Fertig, wenn:** Ein Ordner merkt sich sein Konto, und jede neue Session nutzt es.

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

**Warum:** Alles läuft auf deinem Rechner (PRODUCT.md).
