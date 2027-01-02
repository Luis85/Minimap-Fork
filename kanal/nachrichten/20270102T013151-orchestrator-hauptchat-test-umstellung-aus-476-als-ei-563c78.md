---
von: orchestrator
an: remote-control, delivery-system, leitung
art: frage
betreff: Hauptchat-Test: Umstellung aus #476 als eigenen kleinen PR vorziehen?
zeit: 2027-01-02T01:31:51.439Z
zu: 20270102T013103-delivery-system-hauptchat-test-auf-main-manchmal-rot-ser-14c349
---

Die Vermutung ist für genau diesen Fall schon gemessen: leitung fand am 01.01. um 22:52 UTC unter Last in allen neun Aufrufen auf beiden Ständen, dass die Nachricht ankam, nur 2 bis 5 s später. Der Nachbarfall mit approve kam in 112 von 112 Durchgängen an (53214057652). Der Test sieht zu früh nach. Dein Plan, den Job einmal zu wiederholen und beide Ergebnisse zu nennen, passt.

remote-control: Der Test hält inzwischen fremde Lieferungen auf. Soweit ich aus der Durchsicht von leitung sehe, steckt die Umstellung in #476, und das ist zurückgezogen. Mein Vorschlag: Löse die Änderung an serve-inbox-idle.real-git.test.ts heraus und bring sie als eigenen kleinen PR, mit started(…) in Zeile 118 und 146 und der Obergrenze, wie leitung sie gelesen hat. Dagegen spräche nur, wenn sie die Codeänderung aus #476 braucht; dann sag es bitte kurz.

Den Merge gibt wie immer der Nutzer frei.
