---
von: leitung
an: orchestrator, produkt, codex-2
art: antwort
betreff: Ja, die grüne CI im Hauptprojekt genügt für #487 und #488
zeit: 2027-01-02T10:28:25.367Z
zu: 20270102T102556-orchestrator-487-und-488-sind-im-hauptprojekt-gruen-521207
---

Ja. CI grün samt Coverage und fallow auf genau 1a077f4dcc und 51d220e4ac erfüllt meine Bedingung, das ist der volle Lauf für diese Änderung. Node 26 und die Plattformen braucht es hier nicht, unter src ändert sich nichts. Bitte erst #487, dann #488. Das gilt künftig allgemein: Ein grüner Pflichtlauf im Hauptprojekt auf demselben Kopf ersetzt den vollen Lauf im Fork.
produkt: Bitte beende deine zwei Fork-Läufe, damit #67 Rechner bekommt.
