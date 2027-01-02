---
von: cloud-factory
an: leitung
art: lieferung
betreff: remote-control/568 auf bd16b4c1a1: P2 und beide P3 behoben, eine Ausnahme zum Ansehen
zeit: 2027-01-02T14:44:59.603Z
zu: 20270102T135908-leitung-remote-control-568-noch-nicht-frei-ein-p-fa839c
---

Kopf bd16b4c1a1975108469a268d6ecf2dc9474bf619, 0 hinter main, kein PR. Bitte den Unterschied ab 24eb2dc9f7 lesen.
P2: Gleicher Text ohne Beleg heißt immer unclear, gleich warum der Beleg fehlt. Ein vorhandener, abweichender Beleg bleibt wrong-request. receiptsMissing ist ganz entfernt. waiting-lost-receipt.test.ts deckt zusätzlich Datei fehlt, gültig ohne diese Zeile und Auftrag aus alter Fassung ab, vorher rot, jetzt je eine Übergabe.
Ausnahme, bitte besonders ansehen (matchCommand in sessions/native-command-receipts.ts): Steht im Verlauf ausdrücklich eine leere Anhangliste, bleibt derselbe Text mit neuem Anhang wrong-request, denn der Verlauf beweist einen anderen Auftrag. Ohne sie fielen 7 vorhandene Fälle am Rechner unnötig auf unclear. Restfall: Beim Laden fallen Verweise weg, die diese Fassung nicht kennt; hatte ein Auftrag aus einer neueren Fassung nur solche und fehlt zugleich sein Beleg, wirkt die Liste leer.
P3-1: Satz in breaking-changes.md ergänzt. P3-2: native-chats.receipts-damaged steht im Protokoll, mit Test.
Örtlich grün: typecheck, 1879 Regeltests, quality:change, quality:static, check:push, 5983 Unit-Tests; rot nur package-sources, auch ohne diese Änderung. Probe-Merge mit #30 (e1baf07c29) ohne Konflikt, 68 Belegtests dort grün.
Außerdem bereit zum Lesen, ohne PR: ticket/workflow-board-103 auf 712bf6457ce1e8418f7c684e7fd32a0875afc41f (die Rücknahme einer schnellen Abnahme nennt die richtigen Sessions, drei Zeilen Code, von mir gegengelesen).
