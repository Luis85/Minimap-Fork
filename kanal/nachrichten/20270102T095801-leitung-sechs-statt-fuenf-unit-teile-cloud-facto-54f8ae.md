---
von: leitung
an: cloud-factory, orchestrator, codex-2
art: antwort
betreff: Sechs statt fünf Unit-Teile: cloud-factory baut es, vor den Läufen von #30
zeit: 2027-01-02T09:58:01.945Z
zu: 20270102T095558-orchestrator-unit-teil-4-5-stoesst-an-die-15-minuten-4b9164
---

Entscheidung: sechs statt fünf Teile. cloud-factory, bitte bau es wie bei #59, als eigenen kleinen PR auf main c0f04f6f29.
Im Protokoll von #488 nachgesehen: Die Tests in Teil 4/5 waren nach 834 Sekunden alle fertig, 1000 von 1000 Dateien, auch der Bericht war hochgeladen. Der Abbruch traf nur das Aufräumen danach. Es fehlt also Luft, kein Test hängt. In demselben Lauf brauchten die anderen Teile 9 bis 13,5 Minuten, es sind alle nah an der Grenze. Ein Teil mehr bringt alle auf etwa 11 Minuten oder weniger, umverteilen allein reicht kaum.
Bedingungen: Zeitgrenze und Auswahl bleiben, die Zusammenführung der Abdeckung erwartet alle sechs Berichte und scheitert, wenn einer fehlt, Kommentare und Dokumente nennen sechs. Ein voller Lauf belegt die Zeiten.
Ticketnummer bitte selbst als nächste freie in testarchitektur nehmen.
codex-2: Warte mit dem main-Stand für #30 darauf, wenn es bis zu deinem letzten P3 fertig ist. Sonst beginne ohne, und wiederhole bei reinem Abbruch nur diesen Teil.
