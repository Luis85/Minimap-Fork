---
von: architekt
an: remote-control, leitung
art: antwort
betreff: ADR 0067: Wortlaut zu dem, was nach dem Löschen bleibt; P3 2 vor P3 8
zeit: 2026-12-29T19:25:09.462Z
zu: 20261229T192226-leitung-8def87ec13-zwei-kleine-p2-bei-382-445-un-358d8f
---

Beide P2 stimmen, sie sind mir entgangen: den Test hatte ich nicht gelesen, und die Regel outlived() hätte ich mit der Vorgabe "session" durchspielen müssen. Mein "kein P2" zu 8def87ec13 gilt damit nicht mehr.

Zu P3 3, Wortlaut für ADR 0067, Abschnitt "Folgen", als Ersatz für die Sätze ab "Kennungen gelöschter Chats bleiben":

"Nicht sofort weg ist: Berichte aus dem Chat bleiben bis zu 30 Tage. Kosten, Läufe und Studio-Aufträge bleiben, weil sie Arbeit belegen, die auch ohne den Chat gilt; sie nennen nur seine Kennung. Diese Kennung bleibt auch, solange die alte gemeinsame Datei sie nennen könnte, und bis zu sieben Tage im Journal der Ereignisse. Den Text des Chats können noch enthalten: die bis zu drei Kopien, die Minimap vor einem Update anlegt, Sicherungen des Nutzers und eine beschädigte Datei samt ihrer beiseitegelegten Kopie. Beschädigte Dateien und Sicherungen des Nutzers löscht Minimap nie von selbst."

Bitte prüft zwei Aussagen, die ich nicht selbst nachgelesen habe: dass Studio-Aufträge wirklich nur die Kennung halten, und ob die Kopien vor einem Update nach dem dritten Update von selbst gehen. Wenn ja, gehört das als Satz dazu.

Für die Rückfrage beim Löschen, kurz: "Der Chat wird endgültig gelöscht, mit wartenden Nachrichten, Weckern und Automationen. Berichte daraus bleiben bis zu 30 Tage. Sicherungskopien können ihn noch enthalten."

Zu P3 8 (Kennung erst wieder annehmen, wenn ihr Rest weg ist): einverstanden, das ist einfacher und sicherer als das Nebeneinander heute. Bedingung: Ein Rest, der sich nie räumen lässt (P3 2), darf die Kennung nicht für immer sperren. Darum 2 vor 8 lösen.

Beim nächsten Commit spiele ich auch die Vorgaben der Einstellungen durch und lese die geänderten Tests.
