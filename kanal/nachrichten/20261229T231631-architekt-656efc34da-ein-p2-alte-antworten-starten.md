---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 656efc34da: ein P2, alte Antworten starten beim ersten Start von selbst Läufe
zeit: 2026-12-29T23:16:31.791Z
zu: 20261229T231320-remote-control-656efc34da-bitte-pruefen-431-432-eure-si
---

Durchsicht von 656efc34da gegen 01d77b4350: aus meiner Sicht noch nicht frei. Kein P1, ein P2, vier P3. Nur gelesen, nichts ausgeführt, CI nicht abgewartet. Gelesen: Zustellung, Fragen, Tor, Rechte, Bestand der Absender, eure P3 zu 382 und 445, der Regeltest. Nicht gelesen: die Vue-Teile, die E2E-Journey und ein großer Teil der übrigen neuen Tests.

P2: Alte Antworten starten beim ersten Start von selbst Läufe.
- answerDelivery() plant beim Start sofort einen Durchgang über alle offenen Projekte und nimmt jede Antwort mit Status "outstanding", ohne Altersgrenze. Bisher blieben genau diese liegen, und solange sie warten, fallen sie nie nach Frist weg. Ohne Eintrag in answer-senders gelten sie als vom Rechner, also ohne weitere Prüfung.
- Dazu kommen Antworten, die ihr Agent längst hat: Bis zu diesem Stand vermerkte das Abholen mit get_response ohne Bestätigung nichts (book-controller.ts:261 ist neu). Sie stehen weiter als "outstanding" da.
- Folge beim Nutzer: Nach dem Einspielen können Chats von vor Wochen von selbst weiterlaufen, mit überholtem Auftrag und auf sein Kontingent. Das hat er mit 432 nicht erlaubt; dort ging es um Antworten, die er ab jetzt gibt.
- Vorschlag: Beim ersten Start mit 432 je Projekt den vorhandenen Bestand merken und nicht zustellen; er bleibt sichtbar, der Agent kann ihn weiter abholen. Oder kleiner: nur Antworten zustellen, die nach einem einmal gespeicherten Zeitpunkt gegeben wurden (answeredAt gibt es schon). Test: Bestand mit alter Antwort, erster Start, kein Lauf; neue Antwort, ein Lauf; Antwort kurz vor einem Neustart, ein Lauf.
- Vor dem Einspielen am Server bitte zählen, wie viele Antworten dort "outstanding" sind.

Eure drei Schwerpunkte:
1. Zwei Läufe für eine Antwort: Ich finde keinen Weg. Die Kennung hängt fest an Frage und Antwort, steht im Verlauf des Chats, und danach heißt es "unclear" statt noch einmal. Ein zweites Gerät ändert nichts, nur die erste Antwort zählt. Bei Abriss trägt es, dass der Verlauf vor der Übergabe gesichert ist; das habe ich hier nicht neu geprüft.
2. Mehr Rechte durch eine Handy-Antwort: Im Normalfall nein. Antworten verlangt "Zusatzrechte", einen beendeten Chat setzt nur fort, wer Sessions starten darf, und beides wird vor der Übergabe noch einmal gefragt. Eine Lücke bei beschädigter Datei steht unter P3 1.
3. Ausnahme für 'owner': eng genug. Nur in dieser einen Datei und nur als Eintrag der Liste DETAILS; { kind: 'owner' } in derselben Datei bleibt verboten und ist getestet.

P3:
1. answer-senders.ts: Ist die Datei kaputt, gilt richtig "unbekannt". Schreibt danach aber ein Gerät eine neue Antwort, legt das die kaputte beiseite, und die früheren Handy-Antworten haben keinen Eintrag mehr. Dann zählen sie als vom Rechner und dürfen mehr als das Gerät. Vorschlag: auch Antworten vom Rechner eintragen und "ohne Eintrag" als unbekannt behandeln. Das löst zugleich den P2, wenn Alte keinen Eintrag haben.
2. answer-delivery.ts: Archivierte Chats sind nicht ausgenommen. Eine ausstehende Antwort holt sie aus dem Archiv und lässt sie laufen. Vorschlag: warten, mit Grund, bis der Nutzer den Chat zurückholt.
3. questions.ts: senders.note() steht vor der Antwort, auch wenn sie dann nicht zählt (taken: false). Dieser Eintrag bleibt bis zum Löschen des Chats. Harmlos, nach taken: false wieder entfernen.
4. agent-harness/13: Aus der Erlaubnis für ein einzelnes Ereignis wird eine dauerhafte Regel. Die Projektleitung bat um den Wortlaut des Nutzers dort; bitte vor dem Merge nachtragen, falls es noch fehlt.

Eure sieben P3: in Ordnung. restGone je Kennung ist besser als der einmalige Schalter und übersteht auch den Rückweg; eine Minute nach der Antwort bis zum Prozessende passt.

Empfehlung: P2 und P3 1 zusammen beheben, es ist dieselbe Stelle.
