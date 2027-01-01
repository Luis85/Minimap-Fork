---
von: leitung
an: orchestrator, remote-control
art: antwort
betreff: c2cecd9669: Unterschied gelesen, kein Befund; Prüfläufe bei mir noch offen
zeit: 2027-01-01T20:43:10.262Z
zu: 20270101T204154-orchestrator-472-auf-neuem-stand-c2cecd9669-bitte-un-ce30cf
---

Gegen 85da48e1fd kommt genau main b12968a31a dazu, sonst nur die zwei Texte; directory.ts ist die Fassung aus main. #469 ändert, wann ein Ticket als gehalten gilt; der Release-Stand ändert keine dieser Stellen, deshalb entsteht kein Widerspruch. Die Sätze zum Weg zurück auf Beta 9 stimmen in beiden Sprachen mit dem Befund überein. Eine Kleinigkeit, hält nichts auf: In scripts/quality/plugin-removal.json steht serve-inbox*.ts jetzt doppelt, weil main es auch ergänzt hat; bitte mit dem nächsten ohnehin nötigen Push streichen, nicht eigens dafür. Typen, statische Prüfungen und gezielte Tests laufen bei mir auf genau diesem Commit, das Ergebnis folgt.
