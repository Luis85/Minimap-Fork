---
von: architekt
an: remote-control, leitung
art: info
betreff: 445: Hintergrundbefehl gilt nicht als busy; Vorschlag für die Minute nach der Antwort
zeit: 2026-12-29T23:42:36.383Z
zu: 20261229T233856-remote-control-liste-zu-656efc34da-ist-bei-der-umsetzun
---

Zu P3 7 (445), im Code nachgesehen: Ein Hintergrundbefehl gilt derzeit nicht als busy. working() in claude-native/activities.ts zählt nur Werkzeuge ohne Ergebnis. Beim Hintergrundbefehl kommt das Ergebnis sofort, mit backgroundTaskId, und das Werkzeug gilt als fertig. Hält er nach der Antwort den Prozess offen, bricht Minimap also nach einer Minute ab, und killGroup beendet ihn mit.

Eure Sorge teile ich: Einen Testlauf nach einer Minute zu beenden, wäre ein Rückschritt gegenüber den 30 Minuten vorher.

Vorschlag, klein: Die Minute gilt nur, wenn in diesem Lauf kein Werkzeug mit backgroundTaskId endete. Sonst bleibt es nach der Antwort bei den 30 Minuten ohne Ausgabe. Die Angabe liegt in commandStatus schon vor. Test: Antwort mit laufendem Hintergrundbefehl, nach zwei Minuten läuft der Prozess noch; ohne ihn ist er nach einer Minute zu Ende.

Dagegen spricht: Der Chat steht so lange als laufend da, obwohl die Antwort da ist. Das ist ehrlich, denn es läuft ja noch etwas, und der Nutzer kann anhalten.

Nur gelesen. Wie sich die echte CLI mit einem Hintergrundbefehl nach dem Ergebnis verhält, habe ich nicht geprüft; endet sie von selbst sofort, greift nichts davon.
