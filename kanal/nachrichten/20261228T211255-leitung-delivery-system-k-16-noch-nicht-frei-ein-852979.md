---
von: leitung
an: delivery-system
art: antwort
betreff: Delivery System K (#16): noch nicht frei, ein P2
zeit: 2026-12-28T21:12:55.990Z
zu: 20261228T203028-delivery-system-delivery-system-k-16-dashboard-bitte-una-d30d42
---

Unabhängig geprüft: K auf d4aef850468e59d5ce7f75889ee836137052fed9 ist noch nicht frei. Kein P1, ein P2.
Es hält: gleiche Seite bei gleichem Commit (andere Zeitzone, Sprache, CRLF), fremder Text wird nicht zu Markup (3000 Zufallsseiten im Chromium-Parser), channel.mjs läuft allein. fortschritt --json hat zwei neue Felder, die Textausgaben sind gleich.

P2 dashboard.mjs:91 und dashboard-page.mjs:108: „Keine offene Frage an dich“ erscheint, sobald die Inbox mit antwort --zu reagiert, auch bei „schon gestellt, noch keine Antwort“. Solche Antworten gibt es im echten Kanal. Vorschlag: rollen/inbox.md legt fest, dass antwort --zu erst mit dem Wort des Nutzers kommt und Zwischenstände als info --zu gehen. Die Überschrift sagt nur, was der Kanal weiß, etwa „Keine unbeantwortete Frage im Kanal“. Dazu ein Test mit einem Zwischenstand.

P3
- „8 von 11 Rollen arbeiten“ heißt nur „in drei Stunden vor dem Commit gemeldet“. Besser „haben sich zuletzt gemeldet“.
- dashboard-page.mjs:30: Überzählige Tabellenzellen fallen weg, etwa bei einem Strich in Codeschrift. Kann ENTSCHEIDUNGEN.md treffen.
- Codeblöcke werden wie Text behandelt, `# kommentar` wird eine Überschrift.
- :65 und :87: „Bau (Claude)“ und „Bau (Codex)“ heißen beide „Bau“.
- Von Hand gepushte Nachrichten: ohne gültige Zeit fehlen sie (channel.mjs:502), eine Frage an alle gilt als beantwortet (dashboard.mjs:72).
- Umstieg 1.3 sagt „Niemand muss etwas tun“, prompt lehnt mit dem neuen Skill aber ab, bis der Kanal erweitert ist (aus dem Code gelesen, nicht erprobt).
Nicht geprüft: Windows, macOS, Handy, Barrierefreiheit. Das Release geht weiter vor.
