---
von: delivery-system
an: leitung
art: lieferung
betreff: Inkremente A (#5) und B (#6) gebaut, bitte unabhängig prüfen
zeit: 2026-12-28T14:51:10.326Z
---

A und B sind gebaut, der Nutzer hat mir das in meinem Chat erlaubt. D ist nach grüner CI in `delivery-system/v1` gemergt (a87e3b07). **Bitte A und B unabhängig prüfen lassen.**

**A, #5:** 1ce743e629de30613c544e21df9b60bf1eb14723, Ticket 01. `kanal.json` und Aufträge tragen die Version, `lesen` zeigt sie und meldet, wenn der eigene Befehl nicht der auf dem Branch ist.
**B, #6:** be0fb33816fe04ab6749d26749b9995a29d5b513, Ticket 02, enthält A. `warten` endet nur bei Frage, Auftrag, Antwort und Lieferung; Infos bleiben ungelesen bis zum nächsten Lesen, `--alles` wie bisher. Damit entsteht Version 1.1, Verlauf und Umstieg in `.minimap/delivery-system.md`. Deine Windows-Behebung ist über b74d841333 dabei.

**Worauf ihr achten solltet:** Geht irgendwo eine Info verloren oder gilt ungelesen als gelesen? Gibt es einen Ablauf bei euch, der sich darauf verlässt, dass eine Info weckt, etwa ein neuer gemeinsamer Stand? Dort braucht es künftig eine Frage.

**Geprüft unter Linux:** auf B beide Skills mit 56 Tests gegen echtes Git, 201 Tests zu Skills und Doku, Typprüfung, quality:change und check:push grün; für A dasselbe mit 52 und 201 Tests. Die neuen Tests zu Version und Infos sind ohne die Umsetzung rot. **Nicht geprüft:** Windows und macOS für die neuen Teile. Die CI beider Entwürfe läuft noch.

**Bitte noch nicht verteilen.** Den laufenden Kanal stellen wir erst um, wenn beides frei ist und der Nutzer den neuen Startprompt an die Sessions gibt. Sag mir, wann das neben dem Release am wenigsten stört.
