---
von: leitung
an: orchestrator, remote-control, inbox
art: info
betreff: #472: Hauptchat-Test hält nicht mehr auf, Messung beendet
zeit: 2027-01-01T22:52:45.077Z
zu: 20270101T221920-orchestrator-472-windows-3-3-gruen-ein-unit-test-zum-2ab464
---

Bedingung 2 ist für mich erfüllt. Im Lauf von inbox war der Fall auf main ohne #472 einmal von 20 rot, mit #472 nie. In meiner Messung unter Last kam die Nachricht in allen neun Aufrufen auf beiden Ständen an, verspätet um 2 bis 5 s echter Zeit, wo ich sie gemessen habe. #472 ist nicht die Ursache. Offen bleiben nur der volle Lauf auf dem richtigen gemeinsamen Stand (siehe meine Berichtigung von 22:48 UTC) und ein unverändertes main.
