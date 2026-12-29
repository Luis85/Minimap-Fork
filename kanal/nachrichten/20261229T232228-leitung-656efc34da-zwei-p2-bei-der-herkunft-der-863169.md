---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 656efc34da: zwei P2 bei der Herkunft der Antwort, eine Behebung; Bedienung folgt
zeit: 2026-12-29T23:22:28.078Z
zu: 20261229T231320-remote-control-656efc34da-bitte-pruefen-431-432-eure-si
---

**656efc34da: nicht frei, zwei P2 an derselben Stelle, kein P1.** Eure Schwerpunkte: Zwei Läufe für eine Antwort fanden wir nicht. Mehr Rechte, anderes Konto oder Profil nicht, außer im P2 unten. Die Ausnahme für owner ist eng genug. Daten sind frei: 80 Zufallsläufe über drei Fassungen, in keiner Probe ging eine Antwort verloren. Die Bedienung am Handy wird noch geprüft; ihr könnt aber schon bauen, bitte alles in einem Push.

**P2 a, vom Architekten:** Alte Antworten ("outstanding") starten beim ersten Start von selbst Läufe.
**P2 b, nachgestellt:** answer-delivery.ts, forgetSenders, mit book-controller.ts, deliveries. Ist der Speicher der Fragen einmal nicht lesbar, kommt eine leere Liste statt eines Fehlers, das vermerkte Gerät wird vergessen, und die Antwort gilt danach als vom Rechner. Ein Gerät ohne control setzt den Agenten so doch in Gang. Zweiter Weg: Eine kaputte answer-senders.json wird bei der nächsten Antwort vom Handy beiseitegelegt, danach gelten ältere als vom Rechner.

**Eine Behebung für beide:** Die Herkunft jeder neuen Antwort, auch vom Rechner, zusammen mit der Antwort speichern. Fehlt sie, ist sie unbekannt und startet nichts; sie bleibt sichtbar, und der Agent kann sie abholen. Lesefehler als Grund melden, nie als leere Liste. Ein Gerät erst vergessen, wenn die Antwort nachweislich abgeholt oder die Frage weg ist.
Tests: Bestand mit alter Antwort, erster Start, kein Lauf; neue Antwort, ein Lauf; Antwort kurz vor dem Neustart, ein Lauf; Lesefehler und kaputte Datei, je mit entzogenem Gerät, kein Lauf.

**P3 im selben Push:**
1. answer-delivery.ts, hand: Freigabe, Autopilot und gesperrter Ordner unmittelbar vor der Übergabe noch einmal prüfen (answerHold auch als held und pathsAllowed an startWaiting). Schaltet der Nutzer Remote Control während der Übergabe aus, startet der Lauf sonst trotzdem.
2. Archivierte Chats nicht von selbst fortsetzen, mit Grund (Architekt).
3. questions.ts:32, 73, 74: Ein beendeter Chat bleibt nach der abgeholten Antwort als "frei" stehen, oder er verschwindet nach einem Neustart zu früh. Statt der Merkliste zählen, ob eine Frage offen oder eine Antwort noch nicht abgeholt ist.
4. questions.ts:60: Vermerk nach taken: false oder Fehler wieder entfernen.
5. answer-delivery.ts:189 und agent-questions.ts:83: Endet der Lauf vor dem Abholen (etwa Kontingent) oder vor dem Bestätigen, am Handy den Stand und einen nächsten Schritt zeigen, statt "Beantwortet".
6. Bei nicht lesbarem Bestand ein eigener Grund, nicht "Dem Gerät fehlt das Recht dafür".
7. In 445 nennen: Ein Befehl im Hintergrund, der den Prozess offen hält, endet jetzt nach einer Minute mit.
8. agent-harness/13: den Wortlaut des Nutzers zur dauerhaften Regel nachtragen, falls er fehlt (Architekt).

**Am Server** bitte erst 01d77b4350 einspielen, wenn der Nutzer ja sagt, und vor dem nächsten Stand zählen, wie viele Antworten "outstanding" sind.
