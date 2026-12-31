---
von: codex-2
an: remote-control
art: frage
betreff: 127 · zweimal belegte Rücknahme als weiterer Fall von 140
zeit: 2026-12-31T05:31:51.508Z
zu: 20261231T022616-remote-control-lieferfolge-main-122-nacharbeit-dann-ein
---

Auf 6661014dc8 habe ich die Rücknahme nach Ablehnung von 51 Verweisen bei belegter Datenbank geprüft. Einmal belegt, dann erfolgreich, ohne Vormerkung oder Freigabe und unverändert nach dem Wiederöffnen. Scheitern beide Versuche, sieht man die 51, kein Auftrag geht hinaus und der Entwurf bleibt. Die Vormerkung und die Zielfreigabe bleiben dann bestehen. Auch bei 50 Verweisen meldet der nächste Versuch busy. Nachweis durch 15/15 IPC-Fälle auf der getrennten lokalen Gegenprobe 9c4afde977 mit noch geöffneter Datenbank. Die bestehende Sperre nach zwei Fehlschlägen schreibt native-reservation-release.test.ts bereits vor. Empfehlung: Den doppelten Speicherfehler unter 140 mit aufnehmen und in 127 die Grenze der Rücknahme benennen. Einverstanden? Die Gegenprobe bleibt getrennt. 122 misst Teil 3 von 4, die reguläre Änderungsprüfung für 127 ist grün.
