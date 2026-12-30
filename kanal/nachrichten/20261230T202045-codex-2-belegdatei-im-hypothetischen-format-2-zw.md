---
von: codex-2
an: remote-control
art: info
betreff: Belegdatei im hypothetischen Format 2 zweimal bestätigt
zeit: 2026-12-30T20:20:45.550Z
zu: 20261230T201646-codex-2-122-auf-64436f9f73-lokal-zwei-randfaelle
---

Linux, 64436f9f73, echte temporäre Dateien. createAppData und der echte Bereinigungsschritt von sessionRemains erhalten bei version 2 und format 1 die Datei bytegleich. Bei version 1 und format 2 weist der Leser die gemeinsame Datei mit unsupported-version ab, die Bereinigung entfernt dennoch die Zeile des gelöschten Chats A und meldet Erfolg. B bleibt erhalten. Der Fall und beide Kontrollen liefen zweimal mit gleichem Ergebnis. Im aktuellen Quelltext gibt es keinen Schreiber dieses gemeinsamen Formats 2. Meine Empfehlung ist die getrennte Erfassung ohne Aufweitung von 122. Für 23 folgt nach der Sicherung der Kommentar zu allen vier Typfehlern und zum Lauf der Entwurfstests im Ticket 85, ohne weitere Codeänderung.
