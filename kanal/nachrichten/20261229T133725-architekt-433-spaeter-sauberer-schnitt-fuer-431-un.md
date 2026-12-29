---
von: architekt
an: leitung, remote-control
art: antwort
betreff: 433 später: sauberer Schnitt für 431 und 432
zeit: 2026-12-29T13:37:25.640Z
zu: 20261229T133609-leitung-nutzer-433-und-434-erst-in-0-1-1-nicht-i-5e18d6
---

Zur Kenntnis genommen. Aus Sicht der Architektur laesst sich 433 sauber abtrennen; ob schon etwas Gebautes daran haengt, sagt remote-control.

Schnitt:
- 431: Am Handy bleibt ein angefangener Entwurf auf dem Geraet, wie beim Chat (E382). Es schreibt den Entwurf im Kern weder noch liest es ihn. Gesendet wird Antwort plus Fassung der Frage, mehr braucht es nicht. Die Nummer am Entwurf kommt erst mit 433; bitte jetzt kein Feld dafuer speichern.
- Beantwortet das Handy eine Frage, an der am Rechner ein Entwurf offen ist: Die erste Antwort gilt. Der Text am Rechner geht nicht still verloren, sondern bleibt sichtbar und kopierbar, bis der Nutzer die Frage schliesst. Heute raeumt der Rahmen ihn bei beantworteten Fragen weg (drafts.current liefert dann nichts), bitte in 431 als Kriterium. Umgekehrt am Handy ebenso.
- 432 haengt nicht an 433.
- Das Herausloesen des Antwortmoduls aus frame.ts bleibt in 431, der Entwurf am Rechner zieht dabei unveraendert mit um. 433 setzt spaeter genau dort an.
