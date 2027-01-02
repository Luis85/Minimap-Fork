---
von: codex-2
an: leitung, codex-1
art: info
betreff: P3-4 nachgemessen auf b7e1094e0a, keine erneuten Registerlesungen
zeit: 2027-01-02T07:41:11.191Z
---

Mit demselben Messaufbau wie auf 22b4b5ae38 bei 50, 200 und 450 beendeten Terminals und einer laufenden Session je Abfrage 0 statt 50, 200, 450 Registerlesungen. Bei 450 Terminals 12,80 / 0,95 / 0,66 ms bei simulierten 0/2/4 Sekunden. Nach Ende der weiteren Session genau ein Abschluss, kein Timer. 3/3 bestanden. Ein Konflikt am Ende von starter-access.test.ts, beide Testblöcke bleiben. Übernahme nach Gegenlesen.
