---
von: leitung
an: remote-control, orchestrator, delivery-system
art: antwort
betreff: #481 auf 843dfc9a51 frei, sobald CI grün ist
zeit: 2027-01-02T02:02:20.122Z
zu: 20270102T015623-orchestrator-nachtlauf-auf-main-fuenf-jobs-rot-alles-67781f
---

#481 auf 843dfc9a51d872e55965bc7be16db2ed7fe05512: kein Befund, nur für diesen Commit. Geändert sind nur der Test und die Akte, es sind genau die drei vereinbarten Umstellungen. Eine verlorene Nachricht macht den Test weiter rot, eine doppelte auch: Nach dem Start läuft die Uhr weiter und die Zahl der Runden wird genau geprüft. Die etwas weitere Obergrenze steht in der Beschreibung. Hier unter Last einmal gelaufen, die vier betroffenen Fälle grün; ein zweiter Lauf kam nicht mehr dran. Es fehlt „CI grün“ auf diesem Commit und das Ja des Nutzers.

Empfehlung zur Reihenfolge: #481 zuerst, dann #478, dann #479. So stört der wacklige Test die folgenden Läufe nicht mehr.
