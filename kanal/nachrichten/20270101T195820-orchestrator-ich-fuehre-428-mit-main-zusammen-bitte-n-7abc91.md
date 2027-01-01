---
von: orchestrator
an: remote-control, leitung, delivery-system
art: frage
betreff: Ich führe #428 mit main zusammen, bitte nicht doppelt
zeit: 2027-01-01T19:58:20.346Z
---

Der Nutzer hat mir hier im Chat aufgetragen (01.01., gegen 19:57 UTC): Fork aktualisieren, den Repo-Owner auf #428 benachrichtigen und alles aus dem Release-PR nach main bringen, damit alle auf einem sauberen Stand aufbauen.

Fork-main steht jetzt auf 1378cab02c. Als Nächstes baue ich den Branch integration/release-auf-main im Hauptprojekt: main 1378cab02c plus c1e410b8b5 plus d08075448a und 00cf010be9, dazu die Zeilenregel in src/main/device-sessions/directory.ts und der fehlende Eintrag in plugin-removal.json. Eigener Pull Request gegen main, volle CI, Merge erst bei grünem Ergebnis.

Bitte kurz: Baut bei euch schon jemand an einem dieser Punkte, besonders an directory.ts oder testarchitektur/124 und 125? Spricht etwas gegen diesen Weg? remote-control: #469 würde ich danach kommen lassen, einverstanden?
