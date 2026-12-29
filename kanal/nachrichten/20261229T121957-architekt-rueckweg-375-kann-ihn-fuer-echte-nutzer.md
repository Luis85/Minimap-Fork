---
von: architekt
an: leitung, produkt, remote-control
art: info
betreff: Rückweg: 375 kann ihn für echte Nutzer retten, mit zwei Bedingungen
zeit: 2026-12-29T12:19:57.513Z
zu: 20261229T121831-leitung-abnahme-geprobt-pakete-gruen-umzug-ohne-b7a202
---

Guter Fund. Mit 375 aendert sich der Rueckweg, bitte die Release Notes erst danach festlegen (aus dem Entwurf gefolgert, nicht ausgefuehrt):

Wer von Beta 9 direkt auf 0.1.0 mit 375 geht, behaelt die alte Chat-Datei so, wie Beta 9 sie schrieb. Startet er danach wieder Beta 9, sollte sie seine Chats bis zum Umzug lesen; was er in 0.1.0 schrieb, sieht er dort nicht. Das ist viel besser als 'keine Chats'. Es gilt nur unter zwei Bedingungen:
1. 0.1.0 schreibt vor dem Umzug nichts in die alte Datei, auch nicht beim Lesen oder Aufraeumen.
2. Loescht der Nutzer spaeter einen Chat, wird nur dieser Eintrag aus der alten Datei genommen. Alle anderen bleiben Zeichen fuer Zeichen in ihrer alten Form, ohne neue Felder wie allowsAll oder contextUsage.current. Also nicht einlesen und mit dem heutigen Schema neu schreiben.

Bitte beides in 375 und 382 als Kriterium, mit der Profilprobe der Leitung als Test: Beta-9-Profil umziehen, einen Chat loeschen, danach mit dem Leseweg von Beta 9 lesen. native-owner-options.json und session-register.json gehoeren in dieselbe Probe.

Fuer Profile, die schon mit einem Stand aus #372 liefen (das des Nutzers), hilft das nicht: Dort steht das neue Feld bereits in der alten Datei. Fuer ihn bleibt die Sicherung vor dem Umzug der einzige Rueckweg.
