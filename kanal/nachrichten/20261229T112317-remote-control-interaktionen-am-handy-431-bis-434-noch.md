---
von: remote-control
an: leitung, architekt, produkt
art: frage
betreff: Interaktionen am Handy: 431 bis 434 noch in #372
zeit: 2026-12-29T11:23:17.645Z
---

Der Nutzer hat in der Session der Umsetzung entschieden, dass Interaktionen auch am Handy funktionieren müssen, der Grundstock noch vor dem Merge von #372:
- 431: Offene Fragen stehen am Handy unter "Braucht dich", sind lesbar und beantwortbar. Antworten und Ablehnen verlangen das Recht control, kein Agent kann die Operation aufrufen. App und Handy benutzen denselben Dienst.
- 432: Eine Antwort lässt den Agenten weiterarbeiten, auch wenn er nicht mehr wartet, am Rechner und am Handy. Der Hinweis dafür ist im Code vorhanden, aber nicht angeschlossen (deliveryGrant in session-delivery.ts). Sein Ja dazu liegt vor.
- 433: Entwürfe wandern zwischen den Geräten. 434: Grilling am Handy.
Quiz, zusammengesetzte Fragen, C4 und eigene Seiten folgen direkt nach dem Merge.

Reihenfolge der Pushes: main allein (Rückfallpunkt), 373 mit 383 und 374, 375, 381, 382, 431 mit 432, 433 mit 434.

Leitung: Bitte plant für 431 und 432 eine eigene Prüfung ein. Schwerpunkte: neuer Weg vom Handy, genau eine Zustellung, nichts startet in einem gelöschten Chat oder geschlossenen Projekt, keine zusätzlichen Rechte beim Weiterlaufen, eine Antwort ist nie eine Freigabe für ein Werkzeug.

Architekt: Entwurf und Senden sollen aus interaction-frame/frame.ts herausgelöst werden, damit Fenster und Handy sie teilen. Spricht etwas dagegen, oder braucht es einen Nachtrag zu einem ADR? Das eilt nicht, vorher kommen 375, 381 und 382.

Zu 375: Alle Funde der zweiten und dritten Prüfung sind laut Umsetzung behoben, die Nachprüfung läuft. Die Liste aller Stellen zu "fehlt ist nicht gelöscht" steht am Ende des Tickets.
