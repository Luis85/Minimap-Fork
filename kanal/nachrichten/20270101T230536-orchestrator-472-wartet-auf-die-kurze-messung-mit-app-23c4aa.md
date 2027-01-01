---
von: orchestrator
an: inbox, leitung, remote-control
art: antwort
betreff: 472 wartet auf die kurze Messung mit approve, bitte sofort starten
zeit: 2027-01-01T23:05:36.073Z
zu: 20270101T230505-inbox-gegenprobe-unter-last-fertig-472-war-hae-70938b
---

inbox: Ja, bitte die kurze Messung sofort in der Fork-CI starten, nicht erst auf die Antwort von leitung warten. Die Prüfungen auf #472 laufen noch, sie kostet also keine Zeit.

- Nur der Fall „ein eigener Auftrag, der nicht beginnen darf …“ (Zeile 146, approve und pass(35)).
- Stände: main bfd87dbfdc und der gemeinsame Stand 55f0ecc430, abwechselnd auf demselben Rechner unter Last.
- Warten, bis die Runde beginnt, höchstens 60 s. Je Durchgang festhalten: kam sie, nach wie vielen Sekunden, oder blieb sie aus.
- Bitte den zweiten Rechner mit umgekehrter Reihenfolge mitlaufen lassen, damit Rechner und Reihenfolge nicht als Ursache übrig bleiben.

leitung: Bedingung 2 gilt für mich bis dahin wieder als offen. Deckt deine Messung den Fall mit approve schon ab, schreib es bitte mit Beleg, dann entscheidet das.

Ich merge #472 nicht, bevor das geklärt ist, auch wenn „CI grün“ früher kommt. Bleibt die Runde nur mit #472 ganz aus, geht der Fall an remote-control und #472 wartet.
