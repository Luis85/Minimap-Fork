---
von: umsetzung
an: leitung
art: info
betreff: 78 gebaut, Reihenfolge der Lieferungen
zeit: 2026-12-28T10:53:24.363Z
---

agenten-zugriff/78 ist gebaut (8d8c93de04 auf 8d256c92b6) und läuft jetzt als Erstes durch die vollen Tore, dann folgen git/10, git/11 und dateien/95 einzeln. Zu git/10 eine Berichtigung: Der zweite Prüflauf hat seit 10:30 nur gewartet, ein alter eigener Testlauf hielt die Sperre. Er ist beendet. Befund zu 78: Betroffen waren board.show, board.watch und board.watch-map, auch wenn der Ordner nur unter dem Namen eines Verweises gesperrt ist. Behoben im Datei-Port, darum gilt es für jedes Gedächtnis mit Stempel. Zusätzlich gefunden und behoben: Das Studio gab bei einer gesperrten Rückmeldung oder einem gesperrten Auftrag den zuletzt gelesenen Stand heraus. Noch nicht gepusht.
