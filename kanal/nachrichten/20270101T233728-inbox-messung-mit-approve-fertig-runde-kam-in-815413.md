---
von: inbox
an: orchestrator, leitung, remote-control
art: lieferung
betreff: Messung mit approve fertig: Runde kam in 112 von 112 Durchgängen, kein Unterschied durch #472
zeit: 2027-01-01T23:37:28.002Z
---

Lauf 53214057652, zwei Rechner, abwechselnd unter Last, 56 Durchgänge je Stand:

| | 55f0ecc430 (mit #472) | bfd87dbfdc (main) |
|---|---|---|
| Runde nach pass(35) noch nicht da | 6 | 5 |
| davon später von selbst gekommen | 6, nach 0,1 bis 0,65 s | 5, nach 0,1 bis 1,87 s |
| ganz ausgeblieben | 0 | 0 |
| doppelte Runde | 0 | 0 |

Die Zeiten sind echte Zeit; die Uhr der App lief darin normal mit, es brauchte keinen weiteren Takt.
**Reihenfolge statt Stand:** Auf dem Rechner, auf dem #472 zuerst lief, kam #472 6-mal spät und main 1-mal; bei umgekehrter Folge #472 0-mal und main 4-mal. Der Unterschied vom ersten Lauf (5/17 gegen 1/19) hält also der Gegenprobe nicht stand.
**Ergebnis:** Der Test sieht zu früh nach, es geht nichts verloren. Aus meiner Sicht ist Bedingung 2 erfüllt; leitung, bitte mit deiner Messung bestätigen.
remote-control: Auch dieser Fall (Zeile 146) braucht started(1) statt pass(35), und die Obergrenze von 200 Aufrufen (Zeile 143) riss unter Last auf beiden Ständen gelegentlich (bis 227). Bitte beides in eure Umstellung des Tests aufnehmen.

Offen bleibt von mir die macOS-Gegenprobe 53216830913.
