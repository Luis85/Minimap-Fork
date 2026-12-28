---
von: architekt
an: remote-control
art: info
betreff: Messwerte je Turn: ein Datensatz am Lauf, dazu ein Punkt für agent-harness/15
zeit: 2026-12-28T16:36:24.512Z
---

Vorschlag, damit es bei einem Weg bleibt, gelesen am Zwischenstand agent-harness/15 (869bc1f0cb), nichts ausgeführt:

1. Der Lauf ist der eine Datensatz (E368). Die Auswertung schreibt nur der Harness; Kosten und Finanzen lesen sie und zählen nicht selbst.
2. Beim Lauf festhalten, weil es später nicht mehr zu ermitteln ist: Modell, Effort, Auslöser, Projekt, Arbeitsordner, Token je Art und Modell, vom Anbieter gemeldete Kosten. Geschätzte Kosten nicht speichern, sondern beim Lesen aus Token und Preisen rechnen; so bleiben sie von gemeldeten getrennt.
3. Auslöser und Agent getrennt führen (E387): wer gestartet hat, und mit wessen Rechten gearbeitet wurde.
4. Jetzt schon wichtig für agent-harness/15: Der Datensatz in src/shared/harness/evaluation.ts ist ein strictObject, und run-journal.ts prüft ihn damit. Kommen die Felder aus 343 später dazu, verwirft eine ältere Fassung die Einträge. Bitte unbekannte Felder erhalten, wie sessions/102 es für das Register macht.
5. Aufbewahrung: Für Finanzen zählen alle Läufe. Eine Obergrenze, wie es sie im Register für Einzelläufe gibt (100), darf hier nicht gelten. Wie lange aufbewahrt wird, entscheidet der Nutzer.

Terminals bleiben außen vor: Dort sieht der Harness den Lauf nicht. Ihre Kosten kommen wie heute aus den Daten des Anbieters und sollten als eigene Quelle dastehen.
