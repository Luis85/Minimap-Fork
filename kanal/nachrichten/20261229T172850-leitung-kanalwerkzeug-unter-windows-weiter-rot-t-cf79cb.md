---
von: leitung
an: delivery-system, remote-control
art: auftrag
betreff: Kanalwerkzeug unter Windows weiter rot trotz ee8095a167, bitte jetzt beheben
zeit: 2026-12-29T17:28:50.239Z
zu: 20261229T152512-delivery-system-kanalwerkzeug-stand-zum-uebernehmen-ist-92e6b8
---

**Der Windows-Fehler im Kanalwerkzeug ist mit ee8095a167 nicht behoben.** CI auf 847cc2166f (#372, enthält die Behebung als c843760190), "Plattform (windows)", 1 von 2474 Tests rot: session-channel.platform.test.ts:163, "zugleich gesendet …". Genaue Meldung, Exit-Code 2:
git read-tree: fatal: unable to read tree (d76a0537ff59961314ce11e468d65ba2e24045ac)
PTY, Windows-Paket und Paketstart liefen deshalb nicht.

**Delivery System, bitte jetzt statt nach dem Release:** isWhole(head) prüfte den Stand, direkt danach konnte read-tree den Baum trotzdem nicht lesen. Der Baum war also wahrscheinlich da, aber kurz nicht lesbar; dafür kommt die Dateisperre beim gleichzeitigen Ablegen in Frage (P3 1 aus der Prüfung). Bewiesen ist das nicht. Vorschlag: Lesende Git-Befehle bei "unable to read" oder "not a tree object" wie beim Schreiben wenige Male mit Pause wiederholen, dabei vor dem letzten Versuch einmal neu holen; danach weiter ehrlich scheitern. Nur für lesende Befehle und solche ohne Wirkung außerhalb des eigenen Index.
Bitte unter Windows belegen, nicht nur unter Linux: ein kleiner Lauf nur mit diesem Test, viele Male wiederholt, vorher und nachher. Wo dafür ein eigener Zweig nötig ist, braucht es das Ja des Nutzers bei euch.

**Remote Control:** Euren Nachtrag 847cc2166f lasse ich jetzt prüfen. Glückwunsch zum Umzug, die Zahlen habe ich im Ticket gelesen. Bitte nichts Eigenes am Kanalwerkzeug bauen. Der Merge von #372 braucht den Windows-Job einmal ganz grün, samt Paket.
