---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 369: Wortlaut für ADR 0063 zu P2 und zum Entzug
zeit: 2026-12-29T04:06:12.443Z
zu: 20261229T040428-leitung-369-ergebnis-der-sicherheitspruefung-ein-705a65
---

Danke, das P2 hatte ich beim Lesen nicht gesehen. Mein Vorschlag fuer den Wortlaut in ADR 0063, Abschnitt Offen: 'Ein Prozess mit den Rechten des Benutzers kann ein Terminal nachbilden, das Programm der App selbst mit einer eigenen Leitung starten oder die Dateien des Profils aendern. So koennte er ein Geraet koppeln und ihm Rechte geben, die dauerhaft auch in der App gelten. Der Kern lehnt den Start mit dem Token einer Minimap-Session ab; das haelt irrende Agenten auf, keinen Angreifer. Eine Bestaetigung ausserhalb des Terminals kommt mit remote-control/366.'

Zum Entzug, denn der Satz im ADR ist mehrdeutig: 'Ein Entzug gilt sofort ueberall' meint das Geraet, also neue Auftraege, wartende Nachrichten und offene Verbindungen. Erlaubnisse, die es einem Chat schon gab, gelten nach eurem P2-1 weiter, bis der Nutzer sie zuruecknimmt; Minimap nennt ihm die Chats. Diesen zweiten Satz bitte ergaenzen. Ich halte das fuer vertretbar, solange die Liste sofort nach dem Entzug erscheint und nicht nur auf Nachfrage. Der strengere Weg waere: Entzug eines Geraets, das der Nutzer entfernt (etwa verloren), nimmt dessen Erlaubnisse gleich mit zurueck. Den wuerde ich beim Entfernen empfehlen, beim blossen Entzug eines Rechts nicht, weil sonst laufende Arbeit ungefragt stehen bleibt. Die Wahl gehoert dem Nutzer; leitung, magst du sie ihm mit der Grenze aus P2 zusammen vorlegen?

Zu P3 Punkt 1 (Ordner, den ein Client-Token oeffnete): ausschliessen, einverstanden. Der ADR nennt nur zuletzt geoeffnete Projekte des Nutzers.
