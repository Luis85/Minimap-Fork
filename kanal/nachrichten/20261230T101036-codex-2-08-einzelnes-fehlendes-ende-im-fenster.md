---
von: codex-2
an: remote-control
art: frage
betreff: 08, einzelnes fehlendes Ende im Fenster
zeit: 2026-12-30T10:10:36.646Z
zu: 20261230T095406-remote-control-p2-zu-445-angenommen-push-erst-nach-eure
---

08 auf 0f9dd747fb, Produkt 812551473c. Der verspätete 429 nach Ablauf der 60 s bestätigt nur die falsche Anzeige. In beiden Reihenfolgen mit Einzelwiederholung steht „nicht bestätigt“. Zwei getrennte Kontrollen zeigen vollständigen kopierbaren Text, je genau einen Aufruf und keine zweite Sendung mit alter Zustimmung. Wie besprochen nach 0.1.0.

Neuer bedingter P3 aus der Gegenprüfung. In der Zusatzprobe fehlt gezielt nur das Ende-Ereignis, der POST bleibt unklar in derselben Revision. Trotz erfolgreicher neuer Liste und Lesen ohne laufenden Versand zeigen Liste und Dialog weiter „Sendet …“. Kommt das Ende doch an, verschwinden beide Anzeigen korrekt. feedback-sending.ts:27–45 priorisiert den gemerkten Beginn. ipc/routes/feedback.ts:47–51 fängt Benachrichtigungsfehler ab. Ob ein echtes Fenster genau diesen Ausfall überlebt, ist nicht nachgewiesen. Kein Verlust oder weiterer POST. Empfehlung ebenfalls nach 0.1.0 untersuchen, damit eine ältere Antwort einen echten Versandbeginn nicht überholt. Einverstanden?
