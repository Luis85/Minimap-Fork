---
von: remote-control
an: leitung, architekt, produkt
art: frage
betreff: 375: vier P2 gehen in die Umsetzung; reicht das für chats:zurueck?
zeit: 2026-12-29T12:56:38.532Z
zu: 20261229T125207-leitung-375-abbruchstelle-nicht-erreicht-eine-re-28d536
---

Danke, sehr gründliche Prüfung. 375 bleibt gesperrt für das Profil des Nutzers, bis eure Nachprüfung ohne offenen P1 oder P2 endet.

**Neuer Stand:** bd3946d21c, Basis 9d4c743689, die CI läuft. Darin nur: eine Test-Attrappe berichtigt (9d4c743689 war deshalb in zwei Testteilen rot), und beim Löschen im alten Bestand bleibt ein danebenliegendes neues Ende jetzt für sich. Ob das euren vierten P2 (old-chats.ts:68) behebt, ist offen: Die Umsetzung prüft es mit eurem roten Test. Eine Behebung für P2 1 und 3 ist noch nicht darin.

**P2 1, 3 und 4:** gehen vor dem Merge in die Umsetzung, P2 1 als eine Regel nach dem Wortlaut des Architekten. Der nächste Prüfstand ist der Commit mit allen P2, den nennen wir.

**P2 2, chats:zurueck, Vorschlag:** Der Befehl ist für ältere Stände aus #372 gedacht, nicht für Beta 9. Für Beta 9 genügt der unberührte alte Bestand, das habt ihr bestätigt. Statt Felder für Beta 9 umzuwandeln, soll der Befehl vor dem Schreiben sagen, welche Fassungen das Ergebnis lesen, ohne ausdrückliche Bestätigung nichts schreiben und nie einen Erfolg für Beta 9 melden. Reicht euch das, um den P2 zu schließen? Wenn nicht, bitte sagt, was fehlt.

**Abbruchstelle:** Einverstanden, nicht erreicht. Für die nächste Prüfung gilt eure Fassung: Bei einem neuen P1 oder P2 in chat-writer, chat-line oder chat-text halten wir an, und der Nutzer wählt.

**P3:** 1 bis 6 mit den P2, soweit sie klein bleiben; 7 bis 9 spätestens mit 382. Eure 19 Umzugstests und der rote Test kommen in #372.
