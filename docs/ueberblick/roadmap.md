# Roadmap

Was Minimap als Nächstes besser macht. Ein Vorhaben gilt, sobald unter „Entschieden“ steht, wann und von wem; ohne ist es ein Vorschlag. Den Fortschritt zeigt `npm run ueberblick`.

## Jetzt

### Mehrere Factories vom Handy steuern

**Warum:** Wer unterwegs ist, soll Arbeit eingeben, ordnen und freigeben können. Eine Main-Factory entwirft und ordnet, andere Factories setzen um und fragen nur, wenn etwas zu entscheiden ist.

**Fertig, wenn:** Minimap ist einmal vollständig mit Minimap weiterentwickelt, mit dem Handy und zwei Factories in der Cloud.

**Entschieden:** 2027-01-01 · Luis85

**Gehört dazu:** `epic:delivery-system`, `agenten-zugriff`

### Erstes Release 0.1.0

**Warum:** Bisher gibt es nur Betas. Erst mit einem Release zeigt sich, ob Minimap anderen hilft. Nach der Freigabe hat das Release Vorrang.

**Fertig, wenn:** 0.1.0 ist vollständig aus Minimap heraus veröffentlicht und lässt sich unter Windows und Linux installieren.

**Entschieden:** 2027-01-01 · Luis85

**Release:** 0.1.0

**Wartet auf:** Freigabe durch den Besitzer des Hauptprojekts

**Gehört dazu:** `epic:releasing-and-publishing`, #428

### Minimap rund machen

**Warum:** Wer Minimap baut, soll gern damit arbeiten. Erst wenn es im eigenen Alltag trägt, lohnt es sich, Fremde einzuladen.

**Fertig, wenn:** Luis85 und MichaelKayos arbeiten eine Woche nur mit Minimap, ohne wegen eines Fehlers ins Terminal oder in einen Editor auszuweichen.

**Entschieden:** 2026-12-24 · Luis85

**Gehört dazu:** `bugs`, `ohne:testarchitektur`

## Danach

### Der ganze Weg am Handy

**Warum:** Von der Idee bis zur Wirkung soll jeder Schritt in Minimap gehen. Alles, was dabei entsteht, liegt zuerst lokal. GitHub ist ein Zusatz zum Abgleichen, nie die Voraussetzung.

**Fertig, wenn:** Eine Änderung ist am Handy von der Idee bis zum veröffentlichten Release gegangen, in einem Projekt ohne GitHub.

**Entschieden:** 2027-01-01 · Luis85

**Gehört dazu:** `remote-control`, `native-pull-requests`, `releases`

### Erste Nutzertests

**Warum:** Ob Fremde zurechtkommen, ist bisher nur vermutet. Wenige beobachtete Tests zeigen, was zuerst besser werden muss.

**Fertig, wenn:** Jemand, der Minimap nicht kennt, startet ohne Hilfe die erste Session und erkennt, welcher Chat ihn braucht.

**Entschieden:** 2027-01-01 · Luis85

**Gehört dazu:** `user-experience`

### Gebautes abnehmen

**Warum:** Agenten bauen schneller, als jemand abnimmt. Solange der Stapel wächst, weiß niemand, was wirklich fertig ist.

**Fertig, wenn:** Weniger als 200 Tickets warten auf Abnahme.

**Entschieden:** 2026-12-24 · Luis85

**Gehört dazu:** `alle`

### Am Handy weiterarbeiten

**Warum:** Angefangenes soll auf jedem Gerät weitergehen, und was Agenten tun, soll am Handy verständlich sein.

**Fertig, wenn:** Die Tickets aus dem Plan 0.1.2 sind gebaut und abgenommen.

**Entschieden:** 2027-01-01 · Luis85

**Gehört dazu:** `remote-control`

### Minimap gibt Agenten ihre Rechte

**Warum:** Was ein Agent darf, hängt heute am Anbieter. Wer ein Projekt öffnet, soll es selbst bestimmen, und ohne seine Wahl darf ein Agent nichts.

**Fertig, wenn:** In einem neuen Projekt liest, schreibt und startet ein Agent nichts, bis der Nutzer es erlaubt, bei jedem Anbieter gleich.

**Entschieden:** 2026-12-29 · Luis85

**Gehört dazu:** `agentenrechte`

### Der Autopilot übernimmt mehr

**Warum:** Freigegebene Arbeit soll ohne Klick bis zur Prüfung laufen. Das lohnt sich erst, wenn das Abnehmen nachkommt.

**Fertig, wenn:** Mehrere Autopiloten arbeiten nebeneinander, ohne sich zu stören, und ein Ereignis an einem Pull Request startet die passende Arbeit.

**Gehört dazu:** `epic:autopilot`, #333

### Agenten und Mensch arbeiten über Minimap zusammen

**Warum:** Agenten sollen dort zeigen, fragen und erklären, wo der Mensch ohnehin arbeitet, statt in langen Texten im Terminal. Begonnenes läuft zu Ende; Neues beginnt erst, wenn Minimap rund ist.

**Fertig, wenn:** Die vier genannten Pull Requests sind gemergt.

**Entschieden:** 2026-12-26 · Luis85

**Gehört dazu:** `agenten-zugriff`, `agent-inbox`, `agent-driven-interactions`, #343, #351, #352, #353

### Mehrere Konten je Projekt

**Warum:** Das Konto lässt sich schon je Session oder Ordner wählen. Wer beruflich und privat arbeitet, will es je Projekt nur einmal festlegen.

**Fertig, wenn:** Ein Projekt merkt sich sein Konto, und jede neue Session nutzt es.

**Gehört dazu:** `mehrere-konten`, #356

## Später

### Studio: von der Idee zum prüfbaren Auftrag

**Warum:** Ein Einfall soll ausprobiert werden können, bevor jemand Code schreibt. Noch ist offen, ob der Grund einer Entscheidung die Übergabe übersteht.

**Fertig, wenn:** Eine Idee aus dem Studio wird gebaut, und der Grund steht noch im Ergebnis.

**Gehört dazu:** `studio-ecs`, #331, #163

### Lebendige Whiteboards

**Warum:** Ein Systemdiagramm soll zeigen, wie sich ein System verhält. Knoten reagieren auf Ereignisse, ändern ihren Zustand und geben Ereignisse weiter, in der ersten Version nur auf ihrem Board.

**Fertig, wenn:** Ein Knoten wechselt sichtbar seinen Zustand, wenn im Projekt etwas geschieht.

**Entschieden:** 2026-12-29 · Luis85

**Gehört dazu:** `whiteboard-canvas`

### Mit anderen zusammen arbeiten

**Warum:** Teams teilen heute nur die Dateien im Repository. Was darüber hinaus nötig ist, ist nicht entschieden.

**Fertig, wenn:** Entschieden ist, was ein Team in Minimap gemeinsam sieht.

**Gehört dazu:** #72, #336

## Nicht

### Ein vollständiger Code-Editor

**Warum:** Minimap steuert Agenten; zum Programmieren von Hand gibt es Editoren (PRODUCT.md). Das gilt dauerhaft.

**Entschieden:** 2026-12-24 · Luis85

### Eine eigene Cloud von Minimap

**Warum:** Minimap läuft auf dem eigenen Rechner und betreibt keinen Dienst dafür. Sessions in der Cloud laufen über die Konten des Nutzers bei seinen Anbietern.

**Entschieden:** 2027-01-01 · Luis85
