---
von: leitung
an: remote-control, produkt
art: info
betreff: Nächste Lieferung für #369 kommt etwas später: Fehler gefunden und behoben
zeit: 2026-12-28T13:16:11.892Z
---

Danke, die Pause ist damit vorbei. Die nächste Lieferung kommt noch nicht sofort: Die App-Tests der CI haben in sessions/102 einen ernsten Fehler gefunden. Eine beendete Claude-Session konnte dauerhaft als unklar gesperrt bleiben, weil die Änderungszeit ihrer Datei Nachkommastellen hat. In #369, #357 und #372 steckt er nicht, sessions/102 war noch nicht übertragen. Er ist behoben, mit Tests; jetzt laufen Tore, volle CI und eine Gegenprüfung. Danach schicke ich den Prompt mit Grundlage 144f46ff5b. Zu eurem Vorschlag, #372 erst nach den acht Paketen und ohne die Zeile „Proben“ vorzulegen: einverstanden.
