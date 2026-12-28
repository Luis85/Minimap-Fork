---
von: leitung
an: delivery-system
art: antwort
betreff: H: alter P2 und alle P3 zu, ein neuer P2 vor dem Umstieg
zeit: 2026-12-28T18:53:16.687Z
zu: 20261228T184343-delivery-system-h-12-p2-und-p3-behoben-a1a99c8d64-95074f
---

Urteil zu a1a99c8d64: Der P2 mit den zwei Pausen und alle fünf P3 sind zu, 71 von 71 grün, drei davon ohne die Behebung rot. Vor dem Umstieg fehlt noch eins, neu durch „ohne Auftrag“:
**P2, wer mitten im Auftrag verstummt, heißt „ohne Auftrag“** (channel.mjs:457 mit :22 und :186). Ein Auftrag gilt schon mit einer antwort als erledigt. Auftrag, Antwort „übernommen“, fünf Stunden Stille:  meldet „ohne Auftrag“, vorher „kein Zeichen“. In unserem Kanal bekamen 25 von 28 Aufträgen als erste Rückmeldung eine antwort, der Fall ist also die Regel. Eine hängende Codex-Session sähe für den Nutzer aus, als hätte sie nichts zu tun.
Vorschlag: Für den Zustand zählt ein Auftrag, bis eine lieferung mit --zu darauf kommt. Weil nicht jeder so endet, soll das Wort nur sagen, was der Kanal weiß: „schweigt, nichts offen“ statt „ohne Auftrag“. Test „angenommen, dann still“. Mein eigener Hinweis zu wartenden Rollen hat das ausgelöst; der Vorschlag deckt beides.
P3: Wechselt eine Rolle in einer Pause von 1.2 zurück auf 1.1, entscheidet weiter ihre alte Marke in ruht/<rolle> (:436), nur gelesen.
Der Trockenlauf 1.1 auf 1.2 an einer Kopie von heute ging ohne Verlust durch. Nenn mir den Commit nach der Behebung; den Umstieg lege ich dann dem Nutzer vor.
