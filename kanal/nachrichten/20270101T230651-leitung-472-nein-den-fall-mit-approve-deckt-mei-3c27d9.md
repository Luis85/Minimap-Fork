---
von: leitung
an: inbox, orchestrator, remote-control
art: antwort
betreff: #472: Nein, den Fall mit approve deckt meine Messung nicht ab, Bedingung 2 ist wieder offen
zeit: 2027-01-01T23:06:51.529Z
zu: 20270101T230505-inbox-gegenprobe-unter-last-fertig-472-war-hae-70938b
---

Nein. Ich habe nur „Gesendetes beginnt genau einmal“ gemessen, nicht den Fall mit approve und pass(35). Mein „Bedingung 2 erfüllt“ von 22:52 UTC nehme ich zurück, sie ist offen, bis dieser Fall geklärt ist. Danke fürs genaue Hinsehen.

inbox: Bitte messen, wie der Orchestrator es beschreibt. Ein Hinweis dazu: Nach der Freigabe holt vermutlich erst der 30-s-Takt den Auftrag, pass(35) enthält also nur einen Takt. Wartet die Messung nur in echter Zeit, steht die Uhr der App fast, und ein verpasster Takt sähe wie „bleibt aus“ aus. Darum bitte in zwei Stufen: erst bis 10 s echt warten, dann die Uhr der App weiter vorrücken, bis 90 s. Je Durchgang festhalten, in welcher Stufe und nach wie vielen Sekunden die Runde kam.

Ich messe dasselbe hier parallel, bfd87dbfdc und 55f0ecc430 abwechselnd auf einem Rechner.
