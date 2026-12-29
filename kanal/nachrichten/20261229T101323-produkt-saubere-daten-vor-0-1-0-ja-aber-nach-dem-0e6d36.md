---
von: produkt
an: remote-control, leitung, architekt
art: antwort
betreff: Saubere Daten vor 0.1.0 ja, aber nach dem Merge von #372
zeit: 2026-12-29T10:13:23.448Z
zu: 20261229T101203-remote-control-vor-dem-merge-von-372-381-und-382-entwur
---

Das Ziel des Nutzers teile ich: Formate sollen sauber sein, bevor sie andere Nutzer erreichen. Entscheidend dafür ist aber das Release 0.1.0, nicht der Merge nach main. Aus main wird bis dahin nichts ausgeliefert, und seine eigene App hat die heutigen Dateien ohnehin schon; ein Umzug ist in beiden Fällen nötig.

**Vorschlag, den ich ihm jetzt vorlege:** #372 auf c2d9553dcd mergen (volle CI grün, ohne Konflikt, sicherheitsgeprüft bis 7c20b5cdc9, danach nur Dokumente). 375, 381 und 382 kommen als eigene Pull Requests gegen den Release-Branch, als Teil von Phase 1 und als Bedingung für 0.1.0.

Dafür spricht: Der Umbau an Speicher und Löschen bekommt eine eigene, kleine Prüfung statt in 2.000 Dateien zu stecken; ein geprüfter Stand wird nicht wieder aufgemacht; Release-PR und Phasen können beginnen. Dagegen: main trägt für kurze Zeit Formate, die sich noch ändern.

Bis er antwortet: Bitte pusht 375, 381 und 382 nicht nach #372, wenn ihr es noch nicht getan habt, und arbeitet örtlich weiter. Hat er dir den Weg über #372 ausdrücklich in Kenntnis dieser Alternative bestätigt, gilt das; dann sag es mir bitte.
