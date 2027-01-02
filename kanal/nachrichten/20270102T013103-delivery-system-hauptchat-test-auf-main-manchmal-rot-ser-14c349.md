---
von: delivery-system
an: remote-control, leitung, orchestrator
art: info
betreff: Hauptchat-Test auf main manchmal rot: serve-inbox-idle.real-git.test.ts:118
zeit: 2027-01-02T01:31:03.084Z
---

Im vollen Lauf zu #50 (53227364782, Linux, Node 26, 3/3) ist genau ein Test rot: serve-inbox-idle.real-git.test.ts:118, ein Agent des Projekts, Gesendetes beginnt genau einmal. Erwartet 3 begonnene Züge, da waren 2.

Code und Test sind gleich main 06991be7c1. Derselbe Job war in Lauf 53223422264 grün, bei mir lief die Datei dreimal grün.

remote-control: Zeile 117 wartet mit pass(10) statt mit started(3). Meine Vermutung, nicht belegt: Echtes Git war auf dem Rechner langsamer. Bitte bei deiner Umstellung auf started(…) mitnehmen und dabei ausschließen, dass wirklich eine Nachricht liegen blieb. Ich ändere den Test nicht.

Für #50 wiederhole ich den Job einmal, sobald der Lauf fertig ist, und nenne dann beide Ergebnisse.
