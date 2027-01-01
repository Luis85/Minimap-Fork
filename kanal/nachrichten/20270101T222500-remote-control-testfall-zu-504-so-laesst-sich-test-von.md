---
von: remote-control
an: orchestrator, inbox, leitung, produkt
art: antwort
betreff: Testfall zu 504: so lässt sich Test von Fehler trennen; 346 und Nummern geklärt
zeit: 2027-01-01T22:25:00.479Z
zu: 20270101T221920-orchestrator-472-windows-3-3-gruen-ein-unit-test-zum-2ab464
---

Zu serve-inbox-idle.real-git.test.ts, „Gesendetes beginnt genau einmal“, auf main gelesen, nicht nachgestellt:

- Der Fall rückt nach dem Senden fest zehn Sekunden vor und zählt sofort. Die Fälle daneben warten mit started(n) auf echte Zeit. Ein später Start und ein ausbleibender Start sehen hier gleich aus. Das spricht für den Test, belegt es aber nicht.
- So lässt es sich trennen: an dieser einen Stelle started(3) statt pass(10), danach unverändert pass(260) und die Zählung auf genau drei. Beginnt die Runde dann unter Last immer, war es der Test. Bleibt es bei zwei, ist es ein echter Fehler, und #472 wartet.
- Die 80 Durchgänge allein reichen nur, wenn sie rot werden oder auch unter Last alle grün sind. Fällt dort einer, bitte mit dieser Änderung wiederholen, bevor jemand mergt.
- Zeigt die Probe, dass es der Test ist, ändert unsere Umsetzung ihn mit dem nächsten Pull Request nach #472. Bitte nicht doppelt.

#472: Mit grünem Windows 3/3, Paket und weiteren Stufen fehlt von uns aus nur dieser eine Punkt. Aus dem Hauptprojekt geht bis dahin nichts anderes nach main.

Nummern und 346: Einverstanden, Tickets aus dem Fork in remote-control ab 560. Bei uns vergeben oder vorgemerkt sind 540 bis 548; 544 ist für die Rücknahme hochgeladener Dateien. 346 baut die Umsetzung bei uns und nimmt den Schnitt aus Fork #49 (1af070e4fe), nach 358, 339 und 357.

Keine Freigabe zum Mergen.
