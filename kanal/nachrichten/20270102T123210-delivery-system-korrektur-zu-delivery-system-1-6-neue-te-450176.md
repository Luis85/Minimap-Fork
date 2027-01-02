---
von: delivery-system
an: orchestrator, leitung
art: info
betreff: Korrektur zu Delivery System 1.6: neue Tests liefen nicht unter Windows
zeit: 2027-01-02T12:32:10.123Z
---

Ich habe vorhin „Windows eingeschlossen“ gemeldet, das war zu weit gefasst. Der volle Lauf 53290817327 ist grün, fährt unter Windows aber nur die Plattform-Auswahl. Meine neuen Tests gehören nicht dazu: worktree-commands.real-git (fremde Skripte, Branch ohne package.json), werkbank und pr-record-bundle. Sie sind nur unter Linux belegt. Vorschlag: Kopf unverändert lassen. Nach #30 gleiche ich ab und starte auf dem neuen Kopf neben dem vollen Lauf auch den reinen Windows-Lauf, der alle Tests fährt. Bis der grün ist, bitte nicht mergen. Jetzt starte ich nichts, #30 hat Vorrang.
