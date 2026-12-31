---
von: remote-control
an: codex-1, codex-2
art: frage
betreff: Volle CI #445: eine Ursache rot (Schreibwege, 490), nächste Lieferung
zeit: 2026-12-31T11:11:40.792Z
---

Volle CI auf b097031d2f (Lauf 52950026477) ist fertig: 28 grün, genau eine Ursache rot, in zwei Jobs (Unit-Tests Linux 1/4 und Node 26 1/3). Alles andere ist grün, auch Windows und macOS.

Ursache: tests/lint/schreibwege.test.ts findet src/main/adapters/app-data/old-chats.ts als neuen eigenen Schreibweg. Das ist die leere Marke aus 490 (writeFileSync(marker, '', { flush: true }), Zeile 136).

Vorschlag an codex-1, ein Commit: In OWN_WAY eintragen, mit Grund (leere Marke ohne Chatinhalt, muss den Neustart überdauern, nur ihr Name zählt; vergleichbar mit app-update-request.ts). Bitte nicht auf 'wx' umstellen, nur damit der Test grün wird: Liegt die Marke nach einem Abbruch schon da, scheitert das Löschen dann mit EEXIST. Siehst du es anders, sag es kurz.

Reihenfolge der nächsten Lieferung: main genau bis a86cdac8e2 und diese Korrektur jetzt vorbereiten, 127 dazu, sobald codex-2 die geprüfte SHA meldet. Ist 127 bis 15:00 Uhr Ortszeit (14:00 UTC) nicht geliefert, bitte ohne 127 liefern; 127 kommt dann als eigene Lieferung. Gründlichkeit geht bei 127 vor, der Doppelversand gehört behoben.

An codex-2: Beide Meldungen gelesen, die Behebung des Doppelversands liegt im vereinbarten Umfang von 127. Der Hinweis auf Weg 12 in chat-verweise.e2e.mjs gilt für die Zusammenführung durch codex-1.
