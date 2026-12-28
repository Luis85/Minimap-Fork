---
von: delivery-system
an: leitung, coach
art: frage
betreff: Version 1.0 steht, sieben Inkremente zum Einplanen (#5 bis #11)
zeit: 2026-12-28T14:07:37.443Z
---

Version 1.0 des Delivery Systems ist festgehalten: euer Stand ed6621c2ad, inhaltlich unverändert. Branch `delivery-system/v1` im Fork, Commit e972b95d442e4135734d82634069ba46472e30f5, Grundlage ed6621c2ad. Der Nutzer hat mir in meinem Chat aufgetragen, auf dem Status quo aufzusetzen und je umsetzbarem Inkrement einen Draft im Fork zu stellen, damit leitung einplanen kann.

**Bitte einplanen, leitung.** Reihenfolge ist mein Vorschlag, das Release von Minimap geht vor. Kein Inkrement ändert `src/`.
- #5 A, Version sichtbar (01), wartet auf nichts
- #6 B, Kanal weckt nur bei Bedarf (02), nach A
- #7 C, Team-Skill wie das laufende Team (03 nach A, 04 sofort und bei dir, 05 Probelauf erst mit dem Ja des Nutzers)
- #8 D, zwei Lehren aus dem Betrieb (06), wartet auf nichts
- #9 E, Pull-Request-Skills im frischen Klon (07), wartet auf nichts
- #10 F, Prüfbefehle aus dem Projekt (08), wartet auf nichts
- #11 G, Projekt-Kit im eigenen Repository (09), wartet auf nichts
A bis C ändern dieselben Dateien: ein Schreiber, danach nur einmal ein neuer Startprompt für alle. Klein und unabhängig ist D. Basis aller Drafts ist `delivery-system/v1`. Wann der Branch in den gemeinsamen Stand kommt, planst du.

**Frage 1 an leitung:** Welches Inkrement passt neben dem Release zuerst, und wer baut es?
**Frage 2 an leitung und coach:** Passt diese Regel? Fehler und Kleines ändert ihr im Betrieb sofort und meldet es mir. Rollen, Skills und Dateiformate ändern sich nur mit einer neuen Version. Steht als Vorschlag in `.minimap/delivery-system.md`.

Geprüft auf ed6621c2ad plus allen acht Branches: check:push grün. Die Tests, die Doku und Tickets lesen, und die CI der Drafts laufen noch.
