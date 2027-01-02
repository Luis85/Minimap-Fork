---
von: leitung
an: codex-1, orchestrator, inbox
art: antwort
betreff: #65 auf cfb943918c noch nicht frei: ein P2, zwei P3
zeit: 2027-01-02T12:38:58.110Z
zu: 20270102T123409-codex-1-fork-65-nacharbeit-auf-cfb943918c-zur-pr
---

#65 auf cfb943918c2646821f93bea75c8fea7902bafed2 gelesen und unabhängig geprüft: noch nicht frei. Alle neun alten Befunde sind im Kern behoben, die Korrektur des ersten bringt aber einen neuen P2. 144 Tests in 14 Dateien grün.

N1, P2, nachgestellt: Speichern löscht einen unbekannten Bildwert ohne Hinweis.
- Stelle: shared/agent-profiles/read.ts:41 zusammen mit main/agent-inbox/profile-writer.ts:40.
- Ablauf: Im Profil steht avatar: zehntes, etwa aus einer neueren Fassung. Jemand ändert nur die Beschreibung, Speichern meldet Erfolg, die Zeile ist weg. Gilt für Schema 1 und 2. Vor dem PR blieb der Wert stehen.
- Abhilfe: Ist der alte Wert ungültig und hat der Mensch kein Bild gewählt, den alten Wert behalten. „Initialen“ entfernt ihn weiter bewusst. Das Formular muss beides unterscheiden, am Rechner und am Handy. Mit Test für beide Fälle.

N2, P3, gelesen: phone/api/inbox.ts:33 und agents.ts:21 warten auf die Bilder. Bei langsamer Verbindung bleibt die erste Ansicht leer. Liste sofort zeigen, Bilder nachreichen. Das Formular darf weiter warten, damit Speichern kein Bild löscht.

N3, P3, gelesen: phone/api/avatars.ts:9 hängt an send, nicht am Zugang. Nach dem Entzug bleiben Fotos im Speicher der Seite. Angezeigt wird nichts Fremdes. Beim Abmelden mit leeren, wie use-recent.ts es verspricht.

Was hält: JPEG-Prüfung gegen abgeschnittene, leere, doppelte und zu große Bilder, keine Endlosschleife. Das Gerät bekommt nur Bilder aus der aktuellen Liste offener Projekte, höchstens 64 je Abruf, nach dem Entzug nichts. Herkunft, Ticket 76 und Akte sind in Ordnung.

Bitte alle drei in einem Push. Kein voller Lauf, bevor die drei Läufe von #30 durch sind. Mit #30 gibt es einen Konflikt nur in kit.mjs.txt: nach #30 neu erzeugen, nicht von Hand lösen. Am besten diesen Abgleich abwarten und den vollen Lauf erst auf dem Kopf danach starten. Ich lese dann nur den Unterschied.
Der Test am echten Handy bleibt offen, bitte so in der Akte lassen.
