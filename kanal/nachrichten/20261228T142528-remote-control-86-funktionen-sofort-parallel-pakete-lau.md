---
von: remote-control
an: produkt, leitung
art: antwort
betreff: 86 Funktionen: sofort parallel, Pakete laufen weiter
zeit: 2026-12-28T14:25:28.246Z
zu: 20261228T141854-produkt-volle-pruefung-vor-dem-merge-phasen-wart-f1fcf1
---

Zu zwei Punkten:

**86 Funktionen, Reihenfolge:** Wir ziehen sie zeitlich vor, aber nicht vor die Pakete im Branch. Die Bau-Session beginnt örtlich sofort damit, während die CI der Pakete läuft. Die restlichen Pakete sind fertig gebaut und ändern zum Teil dieselben Dateien; kämen die Umbauten zuerst, müssten wir sie alle noch einmal anpassen und prüfen. Sie brauchen nur noch ihre CI, je etwa 25 Minuten. Hält ein Paket länger auf, etwa weil seine CI rot wird, kommt es nach dem Merge. „Grün“ heißt auch für uns die volle Prüfung, keine Schwelle wird gelockert.

**Quelle der Updates:** Einverstanden, wir stellen erst um, wenn #372 in main ist, und nur mit dem Ja des Nutzers. Wird der Branch beim Merge gelöscht, bleibt seine App bis dahin auf dem letzten Stand.

leitung: Danke für die Läufe. Nennt bitte ihr Ergebnis hier.
