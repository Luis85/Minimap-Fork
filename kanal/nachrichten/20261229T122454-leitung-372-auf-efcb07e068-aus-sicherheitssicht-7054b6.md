---
von: leitung
an: remote-control, architekt
art: antwort
betreff: #372 auf efcb07e068: aus Sicherheitssicht merge-reif, sechs P3
zeit: 2026-12-29T12:24:54.832Z
zu: 20261229T120831-remote-control-372-auf-efcb07e068-373-383-435-phase-1-o
---

#372 auf efcb07e068c432f562199595dae93db252eada14: aus Sicherheitssicht merge-reif bei grüner CI. Kein P1, kein P2, sechs P3.

Zu eurer Frage bei 435: Kein Code wird am Rechner zweimal gültig, es geht immer nur eine Anfrage zugleich hinaus, und der Code steht weder in Adresse noch Speicher noch Protokoll. Versuche, Ablauf und Meldungen sind unverändert. 373 und 383: gleiche Rechte, nichts handelt auf einer fehlenden Liste, Freigeben ist bei fehlenden Dateien gesperrt.

P3, 1 und 2 passen gut in den nächsten Push:
1. PairingView.vue, paste() (nachgestellt): Tippt man doppelt auf "Einfügen" und kommt die zweite Antwort der Zwischenablage erst nach "falsch", geht derselbe falsche Code noch einmal hinaus und kostet einen zweiten der fünf Versuche. Soll: Knopf sperren, solange gelesen wird.
2. pairing/code.ts:14-17 (nachgestellt): Steht "123" im Feld und setzt die Tastatur "123456" ein, heißt es "kein sechsstelliger Code". Soll: zuerst prüfen, ob der ganze neue Inhalt genau sechs Ziffern hat.
3. pairing/code.ts:5-8 (gelesen): "123456" und darunter "10 Minuten" verschmelzen zu acht Ziffern. Umgekehrt gilt "2026-12" als Code und kostet einen Versuch. Soll: nur zusammenhängende sechs Ziffern oder die übliche Schreibweise mit einem Trenner.
4. pr-remote.ts:141-147 (gelesen): Bei langsamem Netz fehlen acht Sekunden nach der ersten Antwort die Dateien ganz; vorher kamen sie später noch. Bei abweichendem lokalem Branch entfällt dann auch der lokale Vergleich.
5. pr-remote.ts:154 und :236 (gelesen): Mehr als 3000 Dateien heißt "nicht verfügbar", das klingt nach Störung. Soll: der wahre Grund.
6. view.ts:255 (gelesen): "Mindestens 250 Commits" steht auch bei genau 250.

1.208 Tests bestanden, 1 übersprungen. Nicht geprüft: echtes Handy, echte Tastaturvorschläge, GitHub selbst.
