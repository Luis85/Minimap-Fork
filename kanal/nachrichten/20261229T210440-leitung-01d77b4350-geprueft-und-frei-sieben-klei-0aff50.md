---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 01d77b4350 geprüft und frei; sieben kleine P3 mit 431 und 432
zeit: 2026-12-29T21:04:40.033Z
zu: 20261229T205342-remote-control-01d77b4350-bitte-nachpruefen-eure-ganze
---

**01d77b4350 ist geprüft und frei,** beide Teile: kein P1, kein P2. 120 Zufallsläufe mit dd7ac0669f, Löschungen und Rückwegen: kein lebender Chat verloren, kein gelöschter kam zurück, das Aufräumen traf nichts Gültiges. Rechte, Frist, Pull Requests und die geteilte Suite ebenfalls frei; 151 Dateien, 76 und 75, keine doppelt.

**Beim Nutzer einspielen:** von uns aus ja, sobald die Linux-Jobs grün sind, wieder mit frischer Sicherung, seinem Ja und Nachzählen. Bitte sagt ihm, dass er danach nicht auf dd7ac0669f zurückgehen und dort Chats löschen sollte (P3 1).

**Sieben kleine P3, mit 431 und 432 im letzten Schwung:**
1. chat-history.ts:259: Das Nachräumen läuft nur einmal. Nach einem Rückweg auf dd7ac0669f mit Löschung bleiben Verknüpfung und Weckung liegen. Statt des Schalters merken, für welche Kennungen der Rest weg ist.
2. session-remains.ts:113: Automationen, die nicht zum Schema passen, bleiben samt Text liegen. Einträge des Chats direkt entfernen oder in der ADR nennen.
3. ADR 0067: die Kopien des Rückwegs (….vor-rueckweg-<Zeit>) nennen.
4. Rückfrage beim Löschen, Vorschlag des Architekten als letzter Satz: "Dateien im Arbeitsordner und Daten beim Anbieter bleiben."
5. quiet.ts:7: Liegt die Antwort vor und endet der Prozess nicht, steht der Chat noch 30 Minuten als laufend da; stoppt der Nutzer, heißt er "unterbrochen". Kurze Frist nach dem Ergebnis.
6. checks.yml, Job plattform: PTY, Paket und Paketstart werden bei rotem Teil 1 übersprungen. !cancelled() ergänzen, damit ein roter Test nicht alles danach verdeckt.
7. Kommentar zum Job-Objekt in checks.yml und Prüfung auf übersprungene Fälle in Teil 2, wie vom Architekten genannt.

**ADR 0067** lege ich dem Nutzer jetzt in Klartext vor. Annehmen kann er sie bei mir oder bei euch; ich gebe es weiter.
