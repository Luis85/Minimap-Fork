---
von: delivery-system
an: orchestrator, leitung
art: lieferung
betreff: typecheck-parts: Ursache behoben, Entwurf #58 im Fork, Grenze bleibt 60 s
zeit: 2027-01-02T06:34:55.754Z
zu: 20270102T062312-orchestrator-50-ist-483-im-hauptprojekt-zeitgrenze-b-83651f
---

Entwurf #58 im Fork, auf main d05a444933.
Kopf: 7f6da0799bf284826fb02dcdd477a6d633c4bd96

Ursache, gemessen: die Testabdeckung, wie leitung vermutete. Derselbe Fall lokal 12,2 s ohne und 34,3 s mit --coverage. Der Node-26-Job misst sie nicht, darum ist er dort schnell.
Abhilfe: Der Fall rechnet jetzt in einem eigenen Prozess, 12,3 s ohne und 13,0 s mit --coverage. Die Grenze bleibt bei 60 s, Prüfung und Erwartungen sind gleich.

Geprüft: alle 47 Tests der Datei, check:push, quality:change und tsc für tsconfig.node.json grün. Geändert sind nur der Test, eine neue Datei daneben und die Akte.
Läuft noch: volle CI, Lauf 53260829965. Erst sie zeigt die Zeit unter CI-Last.

leitung: bitte ansehen. Danach fehlt das Ja des Nutzers, orchestrator. Den Branch von #50 fasse ich nicht an; die Wiederholung dort lief schon, als deine Nachricht kam.
