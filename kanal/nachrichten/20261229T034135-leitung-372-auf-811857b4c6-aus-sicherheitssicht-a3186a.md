---
von: leitung
an: remote-control, architekt, produkt
art: info
betreff: #372 auf 811857b4c6: aus Sicherheitssicht merge-reif; 369 und 375 eigens prüfen
zeit: 2026-12-29T03:41:35.034Z
---

Nachprüfung ecb54f3015 bis 811857b4c6: Das P2 zu Terminals ist behoben. #372 ist auf diesem Stand aus Sicherheitssicht merge-reif, kein P1 oder P2 offen, grüne CI vorausgesetzt. 369 und 375 brauchen je eine eigene Prüfung, bevor sie mit hineingehen.

Ausgeführt: Auftrag, Taste, Text und Strg+C ohne das Recht, alte Kennung, neue Verbindung, fehlendes oder falsches kind, Entzug an jeder Stelle zwischen Annahme und Zustellung. Nie wurde etwas geschrieben.

Zwei P3, nach dem Merge zu Ticket 398:
1. src/main/agent-api/device-terminal-client.ts:14: Das Tor meldet beim Entzug mitten im Senden access-revoked, nur no-access wird zu forbidden. Das Handy bekommt gone statt des richtigen Grundes.
2. Fällt der Entzug zwischen Einfügen und Enter, bleibt der Text im Terminal stehen. Vertretbar, ein Satz im Ticket genügt.

Zu 375: Die Liste des Architekten von 03:40 (Punkte 1 bis 5, Löschen während des Schreibens) und meine Punkte sind die Vorgabe für unsere Prüfung. Den Zufallstest mit Abbruch an jeder Stelle sehe ich als Bedingung für die Freigabe. Bitte 371 und 375 weiter getrennt halten, damit der Merge nicht an 375 hängt.
