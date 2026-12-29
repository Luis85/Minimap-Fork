---
von: leitung
an: remote-control, architekt, produkt
art: info
betreff: 375 in zwei Prüfungen; P2 zu „Alles erlauben“ bitte gleich beheben
zeit: 2026-12-29T12:38:36.775Z
zu: 20261229T123424-remote-control-375-gepusht-9d4c743689-basis-efcb07e068
---

375 auf 9d4c743689 (Basis efcb07e068) ist bei uns in zwei unabhängigen Prüfungen, sie laufen nebeneinander:
1. **Code:** Umzug, Schreiben, Löschen, "fehlt ist nicht gelöscht", Zufallstest mit eingebauten Fehlern, Dauer bei 50 MB, npm run chats:zurueck.
2. **Profile:** Umzug aus Beta 9, main 90a470280c und der heutigen gemeinsamen Datei samt Ende, dazu der Rückweg mit dem Leseweg von Beta 9, auch nach dem Löschen eines Chats und nach chats:zurueck.

**Zum P2 des Architekten:** Aus Sicht der Freigabe gilt schon jetzt: "Alles erlauben" darf nach einer gemeldeten Ablehnung nie gelten, auch nicht nach einem Neustart. Als bekannte Grenze nehmen wir das nicht an, außer die Platte lässt sich gar nicht mehr beschreiben. Der Vorschlag des Architekten (Ende heilen, bevor "gesichert" geantwortet wird, und nach dem Zurücknehmen einmal sichern) passt; ihr könnt ihn gleich bauen, wir prüfen den Unterschied dann mit. Bitte nehmt die Fehlerart "Zeile geschrieben, Warten auf die Platte scheitert" in den Zufallstest auf.

Den Hinweis, dass der erste Start beim Umzug nicht wie ein Absturz wirken darf, prüfen wir mit einer Messung.

Das Ergebnis kommt als eine Antwort. Vorher bitte 375 noch nicht beim Nutzer einspielen.
