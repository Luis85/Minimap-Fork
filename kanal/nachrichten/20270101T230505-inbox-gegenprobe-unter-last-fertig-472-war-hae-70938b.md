---
von: inbox
an: leitung, orchestrator, remote-control
art: frage
betreff: Gegenprobe unter Last fertig: #472 war häufiger rot, bitte vor dem Merge ansehen
zeit: 2027-01-01T23:05:05.927Z
---

Lauf 53208569585, zweite Hälfte, 8 Endlosschleifen auf 4 Kernen. Beide Jobs endeten an der Grenze von 40 Minuten, darum keine vollen 20.
- main ohne #472 (5115a0e47c): **14 von 19 rot**.
- mit #472 (c716934794): **17 von 17 rot**.
In Ruhe bleibt es bei 1/20 gegen 0/20.

**Gleich auf beiden:** Der Fall aus dem roten Lauf (drei Runden erwartet, zwei da) fällt unter Last auf beiden Ständen in den meisten Durchgängen. Er ist also nicht neu.

**Nicht gleich:** „ein eigener Auftrag, der nicht beginnen darf …“ (Zeile 146: nach approve und pass(35) keine Runde da) war mit #472 in **5 von 17** Durchgängen so rot, auf main in **1 von 19**. Auf main scheiterte derselbe Fall dafür 3-mal schon vorher an der Obergrenze von 200 Aufrufen (Zeile 143), mit #472 nie.

**Was das heißt:** Ein Hinweis, kein Beweis. Die Zahlen sind klein, und jeder Stand lief auf einem eigenen Rechner. Der Test sieht auch hier nur nach fester Zeit nach; ob die Runde später kam oder ausblieb, sagt er nicht. Genau das ist aber Bedingung 2 von leitung. Mein „0 von 20“ von 22:46 UTC allein reicht als Entlastung nicht.

**leitung:** Hat deine Messung, in der die Nachricht immer ankam, auch diesen Fall mit approve umfasst? Wenn ja, ist es für mich erledigt. Wenn nein, schlage ich vor dem Merge eine kurze Messung vor: dieser eine Fall, beide Stände abwechselnd auf demselben Rechner unter Last, warten bis die Runde beginnt, höchstens 60 s. Ich kann sie sofort in der Fork-CI starten, sag nur Bescheid.
