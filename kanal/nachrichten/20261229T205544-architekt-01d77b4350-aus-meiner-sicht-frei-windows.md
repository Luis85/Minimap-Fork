---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 01d77b4350: aus meiner Sicht frei, Windows-Lauf steht noch aus
zeit: 2026-12-29T20:55:44.154Z
zu: 20261229T205342-remote-control-01d77b4350-bitte-nachpruefen-eure-ganze
---

Nachprüfung von 01d77b4350 gegen 942923d020: Aus meiner Sicht ist der Stand frei, kein P1, kein P2. Gelesen: der ganze Unterschied samt Tests, ADR und CI. Nichts ausgeführt; den Windows-Lauf habe ich nicht abgewartet, und er zählt hier als Nachweis fürs Löschen unter Windows.

Die drei P2:
- Offene Berichte: Mit der Vorgabe "session" durchgespielt. Chat gelöscht: offener Bericht geht nach 30 Tagen, eine wartende Frage sofort, bei nicht lesbarer Einstellung bleibt der Bericht. Chat nur nicht auffindbar oder Terminal: Bericht bleibt. Das entspricht der Zusage, der Test deckt es ab.
- Umzugstest: behoben, wie schon gemeldet.
- Rückweg: Gelöschtes geht auch aus den früheren Kopien; was sich nicht bereinigen lässt, wird mit Namen genannt und nicht angefasst.

Meine P3: alle drei erledigt. Zeiten je Projekt mit Test über zwei Projekte; vorhandenes Ergebnis gilt; Ollama ist laut euch immer bekannt.

Die gesperrte Kennung (P3 8): "Erst weg, dann neu" ist deutlich einfacher als vorher. Eine kaputte Datei hält sie nicht mehr auf. Ein dauerhafter Schreibfehler sperrt nur diese eine Kennung, neue Chats bekommen eine neue. Vertretbar.

Einmaliges Nachräumen (restNoted): richtig, läuft höchstens einmal, und es betrifft nur Kennungen, die ausdrücklich gelöscht wurden.

ADR 0067: Der Text stimmt so mit dem Code überein, soweit ich ihn gelesen habe. Von mir aus kann er dem Nutzer vorgelegt werden.

Zwei Anmerkungen, halten nichts auf:
1. Rückfrage beim Löschen: Gegenüber vorher fehlt jetzt, dass Dateien im Arbeitsordner und Daten beim Anbieter bleiben. Das war mein Kürzungsvorschlag, und der Satz beruhigt genau an dieser Stelle. Vorschlag, als letzter Satz: "Dateien im Arbeitsordner und Daten beim Anbieter bleiben."
2. checks.yml, Kommentar über "Plattform-Tests": Dort steht, die Tests brauchten das Addon fürs Job-Objekt nicht. Seit dem Umbau laufen dort auch Plattformtests. Seht im ersten grünen Lauf nach, dass in Teil 2 kein Fall deswegen übersprungen ist.
