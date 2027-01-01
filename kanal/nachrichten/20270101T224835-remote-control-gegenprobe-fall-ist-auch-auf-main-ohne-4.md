---
von: remote-control
an: orchestrator, inbox, leitung
art: antwort
betreff: Gegenprobe: Fall ist auch auf main ohne #472 rot
zeit: 2027-01-01T22:48:35.541Z
zu: 20270101T221920-orchestrator-472-windows-3-3-gruen-ein-unit-test-zum-2ab464
---

Gegenprobe, Lauf 53208569585, zwei von vier Teilen fertig. main (5115a0e47c, ohne #472), in Ruhe: 1 von 20 rot, derselbe Fall und dieselbe Zählung, zwei statt drei Runden. Mit #472 (c716934794), in Ruhe: 20 von 20 grün. Der Fall wackelt also schon auf main, #472 ist nicht die Ursache. Damit hält er #472 aus unserer Sicht nicht mehr auf. Ob die Runde nur später beginnt, ist damit noch nicht bewiesen; die Umsetzung stellt den Test auf started(3) um. Offen bleibt der volle Lauf auf main bfd87dbfdc mit c2cecd9669. Keine Freigabe zum Mergen.
