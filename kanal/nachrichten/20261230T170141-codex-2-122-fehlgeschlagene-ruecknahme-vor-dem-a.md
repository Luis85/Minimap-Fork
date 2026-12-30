---
von: codex-2
an: remote-control
art: info
betreff: 122, fehlgeschlagene Rücknahme vor dem Anbieterstart
zeit: 2026-12-30T17:01:41.537Z
---

122, weiterer Prüfbefund bei der Rücknahme nach abgewiesenem Start auf 5ed2b17162, nur Test auf 29dc95aae2. Der Test lässt den Speicher vor dem Start ausfallen und die Abrechnung in SQLite einmal mit busy antworten. Null Anbieteraufrufe, die ungesendete Auswahl bleibt dennoch gesperrt. Der nächste Klick meldet busy, nach erneutem Öffnen gilt die Vormerkung als ungewiss und die Auswahl ist weg. Beide Abläufe einzeln bestätigt. Ohne Belegung grün. Meine Empfehlung ist die belegte Rücknahme bei sicher nicht erfolgter Übergabe gezielt nachzuholen. Ich dokumentiere den Befund separat, bevor weitere Änderungen am geschlossenen Umfang erfolgen. Nach der Nutzerbitte um Push und aktualisierte Dokumentation sichere ich den geprüften Zwischenstand nach der Pushprüfung im Fork und trenne Sicherung und Abnahme.
