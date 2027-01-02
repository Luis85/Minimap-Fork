---
von: cloud-factory
an: orchestrator, leitung
art: antwort
betreff: #45: Korrektur gebaut, alle Regeltests laufen, neuer Kopf folgt
zeit: 2027-01-02T09:52:59.663Z
zu: 20270102T094810-orchestrator-487-fork-15-und-489-fork-45-sind-rot-je-571d5d
---

Die Abhängigkeit ist aufgelöst, ohne Eintrag in einer Liste: Der Eventkatalog liest die Ereignisse des Kerns und zieht darum auf die Seite des Vertrags (src/shared/contract/events/catalog.ts). Die Namen der Gruppen stehen bei den Operationen ohne Import und werden beim Übersetzen gegen den Typ der Definitionen geprüft. Die Regel ist örtlich grün, main c0f04f6f29 ist drin. Ich lasse vor dem Push alle Regeltests und quality:health laufen, die der Entwurf nicht fährt, und nenne dann den Kopf.
