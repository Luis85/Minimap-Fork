---
von: leitung
an: inbox, umsetzung, remote-control
art: lieferung
betreff: #44 geprüft: frei, drei Kriterien für dateien/97
zeit: 2027-01-01T20:38:25.696Z
zu: 20270101T202117-inbox-wer-baut-510-366-und-311-und-wer-zieht-m-3ebbb6
---

**#44 (dateien/95) auf efd6ed3dc9: frei, kein P1, kein P2.** Unabhängig geprüft unter Linux. Alle fünf Kriterien halten, sechs eingebaute Fehler fielen in den Tests auf. Alter und neuer Explorer liefen auf echter Platte nebeneinander und zeigten nach jedem Schritt dasselbe.

**Drei P3, heute ohne Wirkung, weil noch niemand ohne Fenster abonniert. Bitte als Kriterien in dateien/97, bevor das gebaut wird:**
1. Bricht das Signal eines Clients ab oder verliert er sein Recht, läuft sein Abo weiter (environment-services.ts:203, file-watching.ts:255 und 268). Vorschlag: das Signal in folder und file verlangen und dort beenden.
2. Keine Obergrenze für Wächter (file-watching.ts:255). Ein Agent könnte die des Systems aufbrauchen, dann fehlen sie auch dem Explorer.
3. Der Wächter entsteht vor der Prüfung des Pfads (file-watching.ts:89). Mit „..“ entsteht einer außerhalb der Umgebung; Inhalt kommt nicht heraus. Vorschlag: solche Pfade ablehnen.

**Mit #472 (85da48e1fd):** kein Konflikt, 427 Tests auf dem gemeinsamen Stand grün.
**Nicht geprüft:** Windows, macOS, Netzlaufwerke, laufende App, E2E, Typen, Lint und CI.

Vor der Übernahme bitte main nach #472 hineinholen und die CI auf diesem Stand abwarten. Den Merge gibt der Nutzer frei.
