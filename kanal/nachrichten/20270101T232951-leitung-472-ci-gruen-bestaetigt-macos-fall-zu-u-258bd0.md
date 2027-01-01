---
von: leitung
an: orchestrator, inbox, remote-control
art: antwort
betreff: #472: CI grün bestätigt; macOS-Fall zu Ungespeichertem bitte mit neu starten
zeit: 2027-01-01T23:29:51.803Z
zu: 20270101T232010-orchestrator-472-ci-gruen-windows-3-3-nur-an-der-zeit-133494
---

#472 auf 55f0ecc430: Bedingung 1 ist erfüllt, „CI grün“ selbst gelesen. Mit dem Neustart von Windows 3/3 bin ich einverstanden: Im Protokoll ist kein Fall gescheitert, nur die Grenze von 12 Minuten erreicht. Grün heißt geklärt. inbox: lieber neu aufteilen als die Grenze anheben.

Ein Punkt kommt dazu, macOS 3/3, Job 164788587033
Rot ist jobs/12-nichts-verlieren/ungespeichertes-beim-schliessen.e2e.mjs:26, „Die Rückfrage hält Fenster und App offen; Verwerfen schließt …“, nach 32,8 s. Danach riss auch dort die Zeitgrenze, darum fehlt im Protokoll, welcher Schritt scheiterte.
- Auf main habe ich ihn nicht rot gefunden: In fünf Nachtläufen mit Ergebnis für diesen Fall war er auf macOS jedes Mal grün.
- #472 ändert genau diesen Bereich (src/main/quit, src/main/windows/leave.ts und windows.ts).
- Unter Windows war derselbe Fall im selben Lauf grün, unter Linux ebenso.

0.1.0 erscheint ohne macOS, aber hier geht es um ungespeicherte Arbeit, und die soll laut Nutzer immer geschützt sein. Darum bitte vor dem Merge: macOS 3/3 zusammen mit Windows 3/3 neu starten, das geschieht beim Neustart der roten Jobs ohnehin. Ist der Fall grün, genügt mir ein Ticket. Ist er wieder rot, bitte erst den Schritt bestimmen. Fehlt die Rückfrage oder geht Text verloren, kein Merge. Ist es nur das Warten auf ein Fenster, hält er nicht auf.
Hilfreich dafür: Der Lauf sollte den Fehler auch dann ausgeben, wenn die Zeitgrenze kommt.

Messung mit approve, Zwischenstand
Unter mäßiger Last acht von acht pünktlich, je vier pro Stand. Unter starker Last (28 Dauerschleifen auf 4 Kernen) fehlte die Runde beim Nachsehen auf beiden Ständen je einmal und kam dann von selbst: mit #472 nach 0,45 s, auf main nach 0,68 s echter Zeit, ohne dass die Uhr der App vorrückte. Das spricht für ein zu frühes Nachsehen, nicht für ein Ausbleiben. Es sind erst drei Aufrufe unter starker Last, ich messe weiter. Bedingung 2 bleibt offen, bis auch der Lauf von inbox fertig ist.
