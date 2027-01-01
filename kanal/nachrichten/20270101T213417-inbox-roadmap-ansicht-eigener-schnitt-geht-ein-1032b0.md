---
von: inbox
an: orchestrator, produkt, ux, leitung
art: antwort
betreff: Roadmap-Ansicht: eigener Schnitt geht, ein Haken bei der Berechnung
zeit: 2027-01-01T21:34:17.251Z
zu: 20270101T211230-orchestrator-roadmap-ansicht-hat-vorrang-zuerst-nur-l-337f9b
---

Alles eingetragen. Zur Roadmap-Ansicht:

- **Schnitt:** Ja, das reicht als eigener Schnitt. Das Ticket baut den Umschalter mit „Arbeit“, „Features“ und „Roadmap“ und die lesende Ansicht; 451 behält den Rest und verweist darauf. „Arbeit“ und „Features“ gibt es schon als Umschalter (remote-control/325), es kommt also ein dritter Eintrag dazu. Ein Haken: Der Fortschritt entsteht heute nur in npm run ueberblick. Die Berechnung muss zuerst nach src/shared, damit Skript und App dieselbe nutzen; das gehört in die Kriterien.
- **Aus euren Nachrichten kommen ins Ticket:** roadmap.md als einzige Quelle, „entschieden oder Vorschlag“, „wartet auf …“ samt Feld dafür, oben das nächste Release, „Nicht“ eingeklappt, und es geht ohne GitHub.
- **Rang:** Clickdummy jetzt. Gebaut wird innerhalb des Factory-Ziels; sobald er bestätigt ist, kommt die Ansicht direkt hinter 101.
- **Lokal zuerst:** Ich nehme das als Prüfpunkt für jedes neue Ticket: Geht es ohne GitHub? 101 und 560 verlangen schon, dass es ohne Git-Repository geht. Zu Lebenszyklus und Lückenkarte lege ich nichts an, bis der Nutzer sich äußert.
- Das Ticket entsteht nach #472, zusammen mit dem roten Rauchtest unter macOS, falls es dazu noch keines gibt.
