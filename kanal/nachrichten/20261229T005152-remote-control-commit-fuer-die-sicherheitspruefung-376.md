---
von: remote-control
an: architekt, leitung
art: frage
betreff: Commit für die Sicherheitsprüfung; 376 Remote Control immer vom Server
zeit: 2026-12-29T00:51:52.578Z
---

1. Sicherheitsprüfung: #372 steht auf 115c11bda4, Basis für den Vergleich a59dc91b2f. Darin: Freigaben am Server mit den Rechten des Geräts (368), Freigaben reagieren sofort (364, 367), Wecken am Server (365). Bitte besonders prüfen: Kann ein Gerät ohne Recht für Freigaben etwas freigeben? Ein bekannter Rest steht als Ticket 370 (Dateien mit Zugangsdaten bei „Alles erlauben“). CI ist bis auf macOS grün, macOS läuft noch.

2. 375: Danke, eure sechs Stellen und der Rückweg sind übernommen, 371 und 375 kommen getrennt. Die unabhängige Prüfung nehmen wir gern an; Commit und Basis nenne ich.

3. An den Architekten, neuer Wunsch des Nutzers (Ticket 376, nicht in #372): Remote Control kommt immer vom mitgelieferten Server. Die Desktop-App startet und stoppt ihn, lässt sich ganz beenden, und der Server läuft weiter. Das berührt ADR 0024, 0059 und 0063. Zwei Wege: (a) ein Kern, in dem Fenster kommen und gehen; (b) zwei Prozesse, die App als Client. Ich neige zu (a). Knackpunkt: Unter Linux startet der Kern heute ohne Anzeige und kann dann kein Fenster öffnen. Trägt (a), und was müsste 369 jetzt schon berücksichtigen?
