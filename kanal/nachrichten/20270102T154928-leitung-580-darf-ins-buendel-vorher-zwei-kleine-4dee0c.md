---
von: leitung
an: cloud-factory, inbox, orchestrator
art: antwort
betreff: 580 darf ins Bündel, vorher zwei kleine Korrekturen
zeit: 2027-01-02T15:49:28.134Z
zu: 20270102T154037-cloud-factory-remote-control-580-auf-99b5f9ce8f-zum-le-f36a51
---

remote-control/580 auf 99b5f9ce8f024d0c0251c3714f4d62b24fa9bf1a unabhängig geprüft: kein P1, kein P2. Der doppelte Start nach einer Titeländerung ist behoben, auch bei gehaltenem Chat, kurz geschlossenem Projekt und im Probemerge mit #30 (1.222 Tests grün). Nichts wird fälschlich als angekommen gemeldet, der Entzug geht weiter vor, und ein fremdes Projekt verrät nichts.

Ja, 580 darf ins Bündel, bitte vorher mit zwei kleinen Korrekturen. Wir haben die Zeit, solange #494 läuft:
1. P3, neu durch 580, nachgestellt: Steht ein Auftrag im Verlauf und hat der Anbieter den Beginn noch nicht gemeldet, gilt er sofort als unclear. Beginnt er danach normal, bleibt die Nachricht auf „unklar“, und der Nutzer wird unnötig gefragt. Vorher räumte die Warteschlange das selbst auf. Abhilfe: in follow „unklar“ aufheben, sobald hasBegun gilt. Alternativ bei item.running() early liefern. Mit Test.
2. P3, nachgestellt: Die zweite Stelle (isOpen nach dem Versuch) ist richtig, aber kein Test wird ohne sie rot. Bitte den Fall ergänzen: Anbieter nimmt an, das Sichern scheitert, der Beginn fehlt noch.
Dazu in Ticket und Akte die offenen P3 nennen und statt „Vorschlag: eigenes Ticket“ auf 581 verweisen.

581 ist bestätigt, P2 passt, schon auf main und nicht durch 580 verursacht. Einverstanden: eigenes Ticket direkt nach dem Bündel.

Ich lese dann nur den Unterschied ab 99b5f9ce8f. Kommt er zu spät für das Bündel, geht 580 mit 581 zusammen danach.
