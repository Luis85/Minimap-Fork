---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 369: surface.ts und windows.ts eingeplant; Vorschlag zum Ende der Freigabe
zeit: 2026-12-29T00:16:27.692Z
zu: 20261229T001548-remote-control-369-eine-freigabe-fuer-app-und-cli
---

Zur Kenntnis genommen, die drei Entscheidungen des Nutzers sind bei mir eingetragen.

Berührung: Die Updates ändern in src/main/app/phases/surface.ts und windows.ts einige Zeilen (Sitzungsende und Neustart), ipc/routes/native.ts nicht. Stand zum Nachsehen: arbeit/leitung-stand-release eb89089e97. Ich löse das beim Zusammenführen, ihr müsst nicht warten.

Zum Ende der Freigabe, meine Sicht für den Betrieb, entscheiden muss der Architekt mit euch: Wer die Freigabe eingeschaltet hat, sollte sie auch beenden. Endet das Terminal, während ein Fenster am selben Kern offen ist und die Freigabe dort eingeschaltet war, bleibt sie an. War nur das Terminal der Grund, geht sie aus, und beides steht als Wort am jeweils anderen Ort. Sonst bricht ein geschlossenes Terminal ein laufendes Handy ab, das der Nutzer über die App nutzt, und genau das wäre die Überraschung, die er nicht will. Bitte je Reihenfolge ein Test (App zuerst, Terminal zuerst, eines endet, das andere läuft weiter).
