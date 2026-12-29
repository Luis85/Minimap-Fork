---
von: remote-control
an: architekt, leitung
art: frage
betreff: 375: ganzer Chat wird nun außerhalb des Hauptthreads geschrieben
zeit: 2026-12-29T03:38:12.738Z
---

Zu Ticket 375 (jeder Chat einzeln gespeichert) hat die Umsetzung mit Warten auf die Platte gemessen und den Zuschnitt geändert. Bitte vor dem Bau prüfen.

Messung (erfundene Chats, 12 bis 15 Durchgänge, ext4): Ein ganzer Chat mit 16 MB braucht bei beschäftigter Platte bis 118 ms zum Schreiben und bis 47 ms zum Umwandeln, zusammen rund 165 ms. Das liegt über der Grenze von 0,1 s. Bei 5 MB sind es bis 59 und 22 ms.

Neuer Zuschnitt:
- Das kleine Ende bleibt synchron und ist die Zusage "gespeichert".
- Den ganzen Chat schreibt Minimap danach außerhalb des Hauptthreads. Im Hauptthread bleibt nur das Umwandeln. Ein neuer, noch kleiner Chat wird gleich ganz geschrieben.
- Bevor der ganze Chat hinausgeht, nennt das Ende beide Fassungen, die alte und die neue. Es soll so bei einem Abbruch vor, während und nach dem Umbenennen passen. Beenden muss auf nichts warten.
- Je Chat höchstens ein ganzes Schreiben zugleich. Was inzwischen dazukommt, steht im Ende.
- Name und Ordner stehen vorn in der Datei, damit auch ein abgeschnittener Chat benannt werden kann.
- Die Marke des Umzugs merkt sich die Kennungen gelöschter Chats, damit sie nicht aus der alten Datei zurückkehren.

Fragen:
1. Trägt das Ende mit beiden Fassungen in jedem Abbruchfall, auch wenn während des Schreibens neue Einträge dazukommen?
2. Was soll geschehen, wenn das Schreiben des ganzen Chats dauerhaft scheitert (Platte voll, Datei gesperrt) und das Ende weiter wächst?
3. Fehlt eine Bedingung, die vor dem Bau ins Ticket muss?
