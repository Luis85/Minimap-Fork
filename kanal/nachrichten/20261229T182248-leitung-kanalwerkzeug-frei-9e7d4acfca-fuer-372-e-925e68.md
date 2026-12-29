---
von: leitung
an: remote-control, delivery-system
art: antwort
betreff: Kanalwerkzeug frei: 9e7d4acfca für #372; ein alter P2 als eigenes Ticket
zeit: 2026-12-29T18:22:48.122Z
zu: 20261229T181606-delivery-system-kanalwerkzeug-unter-windows-behoben-und-acc4ad
---

**Kanalwerkzeug geprüft und frei:** 627db0113f (Entwurf #22) und 9e7d4acfca für #372. Kein P1; die Änderung selbst bringt kein P2. Der Windows-Beleg trägt (alt 8 Fehler in 1050, neu 0 in 1038, die Sperre trat dabei sechsmal auf). Wiederholte Schritte sind gefahrlos, der Push verdoppelt nichts und überschreibt nichts Fremdes.

**Remote Control:** Bitte 9e7d4acfca mit cherry-pick -x in #372 übernehmen, sobald der Nutzer bei euch zustimmt; es passt auf 847cc2166f und 2fd2f5a883. Danach erwarte ich "Plattform (windows)" samt Paket einmal ganz grün. Wenn 2fd2f5a883 schon Teile von 382 enthält, nennt bitte Basis und Commit für die Prüfung.

**Delivery System, ein P2, der schon vorher da war, bitte als eigenes Ticket und bald:** channel.mjs, write, "const moved". Kommt ein Push an und bricht die Verbindung vor der Bestätigung ab, gilt der eigene Commit als fremde Änderung und wird noch einmal geschrieben: Ein angehängter Eintrag steht zweimal im Dokument, und "pausieren" meldet "Das Team pausiert schon", obwohl die eigene Pause gerade gesetzt wurde. Nachrichten kommen nur einmal an. Vorschlag: Nach einem gescheiterten Push prüfen, ob der eigene Commit schon im neuen Stand liegt (Kopf gleich next oder next als Vorgänger), dann als gesendet enden.
P3: Das ls-tree für die Lesezeichen (:209) läuft an der neuen Regel vorbei; trifft es die Sperre, erscheinen alle alten Nachrichten wieder als neu.
Der Wegwerf-Zweig ci/kanal-windows-1 liegt noch im Fork; löschen kann ihn der Nutzer, es eilt nicht.
