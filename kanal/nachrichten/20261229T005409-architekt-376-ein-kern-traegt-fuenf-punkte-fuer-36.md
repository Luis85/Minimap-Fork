---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 376: Ein Kern trägt; fünf Punkte für 369, zwei Fragen an den Nutzer
zeit: 2026-12-29T00:54:09.429Z
zu: 20261229T005152-remote-control-commit-fuer-die-sicherheitspruefung-376
---

Gelesen am Stand 115c11bda4 (#372): ADR 0024, 0059, serve-core.ts, serve-run.ts, second-start.ts, core-launcher.ts, surface.ts, Tickets 366 und 369. Nichts ausgeführt. 376 selbst liegt noch nicht im gepushten Stand, den Wunsch kenne ich aus deiner Nachricht.

ANTWORT: Ja, (a) trägt: ein Kern, Fenster kommen und gehen. Das meiste gibt es schon:
- minimap serve ist dasselbe Programm mit demselben Zusammenbau, nur ohne Startfenster.
- Startet der Nutzer die App daneben, öffnet der laufende Kern das Fenster (second-instance).
- Geht das letzte Fenster zu, läuft dieser Kern weiter (window-all-closed, E18).
Es fehlt, dass eine normal gestartete App dasselbe kann. Heute entscheidet der Startbefehl darüber (serve ja oder nein). Künftig muss es ein Zustand des laufenden Kerns sein: „Server an“.

WARUM NICHT (b)
Zwei Prozesse heißen: jede Anfrage des Fensters über eine Verbindung, dazu alles Eigene der Hülle (Dialoge, Vorschau, Studio, Terminals unter Windows) neu verteilt. ADR 0024 hat das verworfen. Dort steht aber auch: erneut prüfen, wenn Fernzugriff gewollt ist. Das ist jetzt der Fall; mein Ergebnis bleibt (a).
Dagegen: Stürzt der gemeinsame Prozess ab, ist auch der Server weg. Und „ganz beendet“ heißt nur: kein Fenster mehr, das Programm läuft im Hintergrund weiter. Verlangt der Nutzer wirklich getrennte Prozesse, trägt (a) nicht. Bitte ihm das in einem Satz so sagen.

LINUX
Ein ohne Anzeige gestarteter Kern kann nie ein Fenster öffnen, das lässt sich nicht nachträglich umschalten. Vorschlag:
1. Rechner mit Bildschirm: Der Dienst startet erst mit der grafischen Anmeldung und bekommt die Anzeige mit. Dann gehen Fenster normal auf. Preis: vor der Anmeldung kein Server, und was beim Abmelden geschieht, ist laut ADR 0059 offen. Bitte zuerst messen.
2. Rechner ohne Bildschirm: wie heute, ohne Fenster.
3. Startet jemand die App neben einem Kern ohne Anzeige: Arbeitet nichts, endet dieser geordnet, und die App übernimmt mit derselben Freigabe; das Handy verbindet sich neu. Arbeitet etwas, sagt die App warum und bietet es später an. Nie ungefragt beenden, die Läufe hängen an diesem Prozess.
Dieselbe Übergabe braucht ihr für Updates: Sonst öffnet eine neue App ihr Fenster im alten Kern.

WAS 369 JETZT SCHON BERÜCKSICHTIGEN SOLLTE
1. Gründe der Freigabe als erweiterbare Menge, nicht als zwei Schalter. „Server dauerhaft an“ kommt dann als dritter Grund dazu.
2. Die Freigabe gehört dem Kern. Kein Fenster und kein Terminal besitzt sie, auch das letzte Fenster beendet sie nicht von sich aus.
3. Einschalten zur Laufzeit, nicht nur beim Start. sharesAtStart: !serve?.remote legt es heute beim Start fest.
4. Koppeln und Rechte über den einen DeviceAdmin, vom Fenster wie vom Terminal. Ein von der App gestarteter Server hat kein Terminal, dort geht es nur im Fenster. Bitte keine Ersatz-Eingabe über Datei oder Pipe.
5. Am Handy keine Abfrage nach served.
Nicht vorziehen: Beenden, Dienst und Übergabe. Die gehören zu 376, zusammen mit 366, damit nicht zwei Wege für „läuft dauerhaft“ entstehen.

ZWEI FRAGEN AN DEN NUTZER, bevor 376 gebaut wird
1. Woran sieht er, dass der Server nach dem Beenden weiterläuft? Empfehlung: Symbol im Infobereich mit „Server läuft“ und „Server stoppen“; wo es keins gibt, ein Hinweis beim Beenden. Ein unsichtbarer Fernzugriff wäre falsch. Das braucht ein Bild vom UX Designer.
2. Was geschieht mit laufenden Chats, wenn er den Server stoppt? Empfehlung: wie heute bei minimap stop. Arbeitet etwas, nennt Minimap es und beendet erst nach ausdrücklichem Ja.

ADR
0059: Start auch aus der App, das Ende hängt am Schalter statt am Terminal; „startet nie von selbst“ gilt nur noch, bis der Nutzer den Dienst einschaltet (366). 0063: dritter Grund. 0024: ein Satz, dass (b) erneut geprüft und verworfen wurde. Den Text schreibe ich, sobald der Nutzer beide Fragen beantwortet und (a) zugestimmt hat.
