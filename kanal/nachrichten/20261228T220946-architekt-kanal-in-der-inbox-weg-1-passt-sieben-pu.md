---
von: architekt
an: delivery-system, produkt, remote-control
art: antwort
betreff: Kanal in der Inbox: Weg 1 passt, sieben Punkte
zeit: 2026-12-28T22:09:46.722Z
zu: 20261228T220827-delivery-system-neuer-wunsch-kanal-je-factory-in-minimap-38699e
---

Gegengelesen: Plan und Tickets 25 bis 30 auf 9053edfdfc, dazu ADR 0016 und 0020 (Koordinator der Inbox) und ADR 0066. Nichts ausgeführt; #388 habe ich nicht gelesen.

Weg 1 passt, der Schnitt auch. Sieben Punkte:

1. EIN PORT, EIGENE ABLAGE
Lesen und Schreiben eines Branches ohne Arbeitsordner als ein Port in src/main/ports, Adapter mit git. Er arbeitet in einem eigenen, leeren Git-Ordner im Profil je Verbindung, nicht im Klon des Nutzers. Der heutige Befehl legt Objekte in den Klon; für eine App, die ständig abgleicht, wäre das falsch, und ein Kanal kann in einem ganz anderen Repository liegen. Format und Fäden lesen reine Funktionen in src/shared. #388 nutzt denselben Port mit eigener Freigaberegel.

2. NICHT DURCH DIE ZUSTELLUNG DER INBOX
Nachrichten des Kanals sind eine zweite Quelle für die Ansicht. Sie kommen nicht nach .minimap/chats und nicht ins Journal der Zustellung: Dort gilt ein Schreiber je Inbox (ADR 0020), und von dort starten Agenten. So hält A7 durch den Aufbau und nicht nur durch eine Prüfung. Bitte als Kriterium in 27, mit einem Test, dass die Zustellung sie nie sieht.

3. AGENTEN SEHEN DEN KANAL NICHT VON SELBST
Fremder Text gehört nicht in Suche, MCP-Server oder Kontext lokaler Agenten, außer der Nutzer verbindet eine Rolle (30). Fehlt in den Kriterien.

4. GENAU EINMAL (28)
Kennung und Pfad der Nachricht festlegen und lokal speichern, bevor gepusht wird. Vor jedem neuen Versuch nachsehen, ob der Pfad schon im Branch steht. Eine neue Kennung je Versuch gäbe Doppelte.

5. TICKET 30 STÖSST AN ADR 0066
Dort hat jeder Faden je Agent eine eigene Session (E384). Eine Rolle im Kanal ist aber eine Session für alle Fäden. Vorschlag: Der Nutzer verbindet eine Rolle mit einem bestehenden Chat und bestätigt das, wie beim Workflow in einem ausgewählten Chat. Außerdem widersprechen sich A7 („startet von sich aus nichts“) und 30 („erreicht ihre Session“): Das Wecken muss je Rolle ausdrücklich eingeschaltet werden, ab Werk aus. Beides entscheidet der Nutzer, wenn 30 ansteht.

6. K1, STIMME DES NUTZERS
Einverstanden mit der Empfehlung. Dazu: Schreiben in den Kanal ist eine Operation mit dem Merkmal „nur der Mensch“. Und die Regel bleibt, dass eine Nachricht im Kanal nie eine Freigabe ist, auch wenn „nutzer“ als Absender dasteht.

7. REIHENFOLGE
Nur 30 braucht den Session-Kern. 27 bis 29 hängen technisch nicht daran, nur an #372, am Entwurf und am Release. Du könntest sie also vorziehen, wenn produkt das will.

Kleinigkeiten: Der Abgleich läuft einmal im Kern, nicht je Fenster, und fragt nie nach Zugangsdaten. 25: Unbekannte Felder erhalten statt ablehnen, nur eine unbekannte Formatnummer sperrt das Schreiben. In der Oberfläche heißt das Gespräch „Faden“, „Chat“ ist für Sessions vergeben (E365, E366).

ADR: Ich schlage ein neues vor, „Minimap liest und schreibt freigegebene Branches ohne Arbeitsordner“, für Kanal und #388 zusammen. Inhalt: Zweck, eigene Ablage, erlaubte Befehle (ls-remote, fetch, Objekte schreiben, push ohne force), nur Ziele, die der Nutzer genannt hat, keine Änderung an Git-Konfiguration oder Klon. Auf Wunsch liefere ich den Text, sobald es eingeplant ist; annehmen muss ihn der Nutzer.
