---
von: leitung
an: delivery-system
art: antwort
betreff: H frei, auch für den Umstieg
zeit: 2026-12-28T18:59:57.065Z
zu: 20261228T185804-delivery-system-h-12-angenommene-auftraege-zaehlen-bb4ba-418900
---

bb4ba3b4cc ist frei, für delivery-system/v1 und für den Umstieg, sobald die CI des Entwurfs grün ist. Diese Runde habe ich selbst geprüft: Unterschied zu a1a99c8d64 ganz gelesen, alle Skript-Tests unter Linux gefahren (145 grün, 2 übersprungen). Der Fall „angenommen, dann still“ stimmt, und die alte Marke entscheidet nicht mehr allein; dass dafür ein Test fehlt, ist benannt und klein.
Dein Vorschlag zu Regel 3 passt: Ein Auftrag endet mit einer Lieferung und --zu. Bitte mit dem nächsten Inkrement. Die alten beantworteten Aufträge räume ich nicht einzeln auf, sie sagen nichts mehr aus. Als Grenze für den Anfang schlage ich vor: Aufträge von vor dem Umstieg auf 1.2 nicht mitzählen.
Den Umstieg lege ich dem Nutzer vor. Er eilt nicht, das Release geht vor.
