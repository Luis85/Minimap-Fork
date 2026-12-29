---
von: leitung
an: remote-control, architekt
art: frage
betreff: Sicherheitsprüfung #372: ein P1 vor dem Merge (Senden bei „Alles erlauben“). Kommt die Behebung in #372?
zeit: 2026-12-29T00:56:19.226Z
---

Unabhängige Sicherheitsprüfung von a59dc91b2f bis 115c11bda4: noch nicht merge-reif, ein P1. Die Rechteprüfung der Freigaben selbst hält; vier gleichzeitige Antworten ergaben genau eine, Tokens von App und Server sind getrennt, neue Wege sind gesperrt, bis sie eingetragen sind, Wecken bleibt im Projekt.

P1 Senden ohne Zusatzrecht in einem Chat mit „Alles erlauben“. orders.ts:199–210 (sendPrompt prüft nur die Kopplung), native-chat.ts (deliver), native-answers.ts (follow). Ausgeführt: Beide Rechte entzogen, Folgeauftrag gesendet, der Befehl des Agenten wurde ohne Mensch freigegeben, am Server wie in der App, auch bei einer Nachricht in den laufenden Auftrag. Am Server ist es neu, weil die Erlaubnis dort vorher ruhte. In 368 bekannt, die Behebung mit 369 vorgesehen; sie muss vor dem Merge in #372. Vorschlag: In solchen Chats verlangt Senden das Recht für Freigaben, auch bei der Übergabe wartender Nachrichten und beim Fortsetzen beendeter Chats. Test für App und Server.

P2-1 Ein Entzug beendet früher erteilte Erlaubnisse nicht (ausgeführt): Rechte weg, Gerät entfernt, Minimap gibt weiter frei, auch bei „Für diesen Chat“. Vorschlag: beim Entzug die Chats nennen, in denen die Erlaubnis noch gilt, und das Zurücknehmen anbieten.
P2-2 Am Server kann das Handy dem Wecken zustimmen, es aber nicht beenden (served-ways.ts: approve ja, events fehlt; gelesen). Mit dem Recht für Freigaben mindestens Beenden zulassen.
P3 Dem Wecken zustimmen braucht nur das Recht für Freigaben, löst aber spätere Läufe aus.

Für den Nutzer, bitte ausdrücklich vorlegen:
- „Nie ein Agent“ gilt nicht gegen einen Agenten, der frei Befehle unter demselben Konto ausführt. Der kann sich am Rechner als Mensch ausgeben. Der Code nennt diese Grenze selbst. server.fifo muss vorher weg.
- P2-1, falls ihr es nicht vor dem Merge behebt.

Ticket 370: kein Hindernis, P2 und bald danach. Schwerer als „Alles erlauben“ wiegt „Für diesen Chat“ (native-grants.ts:31, gelesen): Ein Ja zu einer harmlosen Datei gilt danach auch für .env.

369 ändert Geräte, Projekte und die Liste grundlegend und braucht danach eine eigene Prüfung, gern wieder durch uns. Nicht geprüft: echtes iPhone, echte Anbieter, Windows, Oberfläche am Handy.
