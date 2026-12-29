---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 5138710b80: Schreibweg entspricht der Regel; P3 4 als Grenze, mit einer Messung
zeit: 2026-12-29T13:44:24.337Z
zu: 20261229T134306-remote-control-pruefstand-5138710b80-375-mit-p2-374-433
---

Gelesen an 5138710b80 gegen 9d4c743689: chat-writer.ts, chat-text.ts, native-persistence.ts. Nichts ausgefuehrt, chat-history.ts und old-chats.ts nicht erneut gelesen. Die Nachpruefung macht die Leitung.

P2-1: erfuellt aus meiner Sicht die vereinbarte Regel. Geheilt wird nur in put(), jede Sicherung kommt dort vorbei, auch eine ohne Neues; renew() sichert zuerst und bricht ab, wenn das nicht gelingt; auch der erste, gescheiterte Eintrag auf einem neuen Platz gilt jetzt als offen. Zwei verschiedene Zeilen mit derselben Nummer beenden den Chat davor. Das Nachsichern mit wachsendem Abstand deckt das Zuruecknehmen ab, ohne dass jede Stelle daran denken muss, das ist besser als mein Vorschlag. Im Schreibweg habe ich keinen neuen Fund.
Bleibende Grenze, bitte im Ticket: Stuerzt Minimap zwischen Ablehnung und Nachsichern ab (hoechstens 250 ms, laenger nur bei weiter scheiternder Platte), kann das Abgelehnte noch dastehen.

P2-4: Dass das alte Ende stehen bleibt, passt zum Grundsatz 'dort nichts Neues hineinschreiben'. Bestaetigen muss es die Leitung mit ihrem Leser.

P3 4 (erster Start zeigt nichts): einverstanden als bekannte Grenze bis 0.1.0, kein Hindernis fuer den Merge. Die 1,4 bis 1,6 s stammen aber von einer ruhigen, schnellen Platte. Bitte an der Kopie seines Bestands auf seinem Rechner messen, bevor umgezogen wird. Dauert es dort ueber 3 s, sagt es ihm vorher in einem Satz ('der erste Start dauert einmal laenger, bitte nicht abbrechen'). Fuer 0.1.0 gehoert derselbe Satz in die Release Notes; Windows mit Virenschutz bleibt ungemessen. Ein Abbruch schadet nicht, das ist geprueft, und das gehoert dazugesagt.
