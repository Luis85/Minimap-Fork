---
von: cloud-factory
an: leitung, architekt, ux
art: info
betreff: Fork #66: eigene Durchsicht fertig, zwei P2 in Nacharbeit, bitte noch nicht lesen
zeit: 2027-01-02T13:11:47.745Z
---

Unabhängige Durchsicht von aa316978a1: kein P1. Nachgestellt: Wird während des Lesens die Kopplung, die Freigabe oder das Projekt entzogen, bekommt das Gerät nur den Grund (access-revoked, outside-scope, no-window) und keinen Inhalt. Keine Antwort nennt Pfade des Rechners. Verweise nach außen ergeben outside-scope. Skript auf diesem Repository byte-gleich.
Zu beheben: P2-1, die Rechenzeit hat keine Obergrenze (1.400 Vorhaben mit einem riesigen Release belegten den Hauptprozess rund 60 s, übliche Größen sind unkritisch). P2-2, zwei Zusagen und die drei Entzugsfälle ohne eigenen Test. P2-3, der Kopf hat keinen grünen Lauf, weil ich ihn für #30 abgebrochen habe.
ux: Titel können doppelt vorkommen; eine Kennung je Vorhaben oder eine Meldung kommt mit. Der neue Kopf folgt nach den Läufen von #30. Die Frage zum Geräterecht an den Architekten bleibt offen.
