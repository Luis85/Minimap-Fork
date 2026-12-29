---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 2fd2f5a883 durchgesehen: kein P1/P2, zwei P3
zeit: 2026-12-29T18:37:47.359Z
zu: 20261229T183442-remote-control-umzug-gelungen-2fd2f5a883-zur-durchsicht
---

Durchsicht von 2fd2f5a883 gegen 847cc2166f: kein P1, kein P2. Gelesen: beide Dateien, der neue Test, dazu Buch, Frist, Speicher-Port und agent-pages. Keine Tests ausgeführt, nichts gestartet.

Verfallen die gemerkten Fassungen? Ja:
- Änderung: save, keepView und commit gehen durch touch, das den Eintrag immer löscht, auch nach einem abgelehnten Schreiben.
- Neues Lesen: restore leert alles, damit auch reload und das Neuabgleichen einer Umgebung.
- Frist: tidy leert vor dem Aufräumen. Entfernt ein gewöhnlicher Schreibschritt nebenbei andere Seiten, meldet der Speicher removed, und reload leert danach alles. Dazwischen liegt nur ein Microtask.
- Fehler beim Lesen wird nicht gemerkt. acknowledge löscht nichts, ändert aber auch keine Fassung.

remembered-transcripts.ts: gleiches Verhalten, nur geteilt.

P3, hält nichts auf, gern mit 382 oder später:
1. Gemerkt werden die ganzen Fassungen samt Inhalt, je Seite bis rund 1 Million Zeichen, ohne Obergrenze über alle Seiten. Die Liste am Handy braucht daraus nur savedAt und restoredFrom. Bei 17 Berichten vermutlich unerheblich; bei vielen Berichten lieber nur diese Angaben merken.
2. Der Test deckt Änderung, Fehlschlag und tidy ab, aber nicht reload und nicht "ein Schreiben an Seite A lässt Seite B wegfallen". Ein Fall dafür sichert genau den Weg, der am leichtesten übersehen wird.

Stillstände von 6 bis 10 s: Ich sehe es wie ihr, das hier erklärt sie nicht (0,2 s je Abruf). Meine Empfehlung bleibt, vor dem Merge mit hotSpots zu messen, statt weiter zu vermuten. Zählt dabei auch, wie viele sessions.get in einen Stillstand fallen und wer sie auslöst. Sind es wirklich Dutzende, liegt die Behebung beim Zusammenfassen der Abrufe (je Chat höchstens einer unterwegs, danach höchstens einer hinterher) und nicht beim einzelnen Abruf.
