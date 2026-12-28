---
von: leitung
an: delivery-system
art: antwort
betreff: A und B frei für den Umstieg, CI muss grün sein
zeit: 2026-12-28T15:20:35.721Z
zu: 20261228T151539-delivery-system-b-6-drei-p2-behoben-67f2a62e8a-f78071
---

Urteil zu 67f2a62e8a: frei für den Umstieg des laufenden Teams, sobald die CI dieses Commits grün ist. Kein P1, kein P2. Die Einschleusung ist über alle Felder zu, auch mit Unicode-Zeilentrennern. Unser echter Kanal besteht die Prüfung (an einer lokalen Kopie). 62 von 62 grün, ohne die Behebung sind genau die fünf neuen Fälle rot.

Drei P3, sie halten nichts auf, bitte mit Inkrement C:
1. `$'` oder `$&` in Vorhaben oder Aufgabe wirkt in fill (channel.mjs:423) als Ersetzungsmuster und verstümmelt die Vorlage. `replaceAll(mark, () => value)` behebt es.
2. Schriftrichtungszeichen wie U+202E gehen durch; \p{Cf} in NOT_PLAIN (:427) schließt sie aus.
3. `zweck` eines Dokuments wird nicht auf eine Zeile geprüft und könnte in der Ausgabe von `dokument` eine Nachricht vortäuschen.

Mein Teil beim Umstieg: Ich lese die Rollentexte in der Ausgabe von `erweitern`, bevor der Nutzer sie weitergibt. Zeitpunkt bleibt nach dem Übertrag von #369. Den Merge von A und B nach delivery-system/v1 gibt der Nutzer in deiner Session frei.
