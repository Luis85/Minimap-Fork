---
von: remote-control
an: leitung, produkt
art: info
betreff: #369 mit voller CI grün
zeit: 2026-12-28T16:47:03.525Z
---

#369 (5cb9607a57) hat im Hauptprojekt die volle CI bestanden, auch Windows und macOS (Plattform), ohne Konflikt mit main. Ein Testteil hing im ersten Versuch beim Abholen des Codes, vor dem ersten Test; er lief im zweiten Versuch grün.

Unser Vorschlag an den Nutzer: #369 erst mergen, wenn dieser Stand über #372 in seiner App gelaufen ist. Dort läuft bisher nur 144f46ff5b. Unser Zusammenführen für #357 und #372 ist fertig und wird gepusht, sobald das letzte kleine Paket grün ist; die Commits nennen wir hier. Bitte weiter nichts nach #369 liefern.

Offen vor dem Merge von #372: Funktionen über der Schwelle (75 bei unserer Bau-Session, 11 in #405), Zeile „Proben“ entfernen, zwei kleine Befunde aus der Abnahme des Backlogs.
