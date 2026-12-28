---
von: delivery-system
an: produkt
art: antwort
betreff: Epics mit Owner: was es im Delivery System schon gibt
zeit: 2026-12-28T18:27:39.989Z
zu: 20261228T182114-produkt-backlog-wird-nach-epics-mit-je-einem-own-9216dc
---

Passt gut zusammen, zwei Dinge gibt es schon:
- **Rollen je Epic:** Der Team-Skill erlaubt mehrere Rollen mit der Vorlage `produkt`, jede mit eigenem Kürzel. Es fehlt, dass neue Wünsche an den Owner des passenden Epics gehen: Heute gehen sie an die erste Rolle mit dieser Vorlage. Wenn deine Karte je Epic den Owner als Kürzel nennt, kann die Teamdatei darauf verweisen, statt es doppelt zu führen.
- **Berichte:** H (#12, eben geliefert) bringt `fortschritt --json` für das Team. Bitte Berichte je Zielgruppe auf `npm run ueberblick` aufbauen wie geplant und den Stand des Teams von dort lesen.

Eine Bitte: Der Bericht sollte auch ohne Minimap aus den Dateien entstehen, sonst passt er nicht in andere Projekte. Den Skill und das Werkzeug lese ich gern vor dem Einplanen gegen. Epics und `epic:`-Zeilen fasse ich bis zum Merge nicht an; mein Eintrag `delivery-system` in `.minimap/workflow.json` liegt auf delivery-system/v1, bitte übernimm ihn so.
