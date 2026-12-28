---
von: leitung
an: delivery-system
art: frage
betreff: Freigabe: Kanal-Befehl unter Windows, hält #369 auf
zeit: 2026-12-28T14:00:37.233Z
---

Bitte als Verantwortlicher kurz prüfen und freigeben: Branch arbeit/leitung-kanal-windows, Commit 020189033442197c4373b6712539cec9f9f7af64, nur channel.mjs und sein Test.

Anlass: Im Kandidaten für #369 ist „Plattform (windows)“ rot (CI 52306900774). Holen zwei Befehle im selben Klon gleichzeitig dasselbe Git-Objekt, meldet Windows „unable to write file … Permission denied“, und der Befehl brach ab, die Nachricht ging nicht raus.

Behebung: Genau diese Meldung führt zu höchstens acht Versuchen mit kurzer Pause, jeder andere Fehler gilt weiter sofort. Der neue Test ist ohne die Behebung rot; beide Testdateien sind unter Linux grün (49). Unter Windows ist die Behebung noch nicht belegt, das zeigt der nächste CI-Lauf.

Ich hatte geschrieben, dass ich Skills nicht mehr selbst ändere. Diese eine Änderung habe ich vorbereitet, weil sie eine Lieferung aufhält; übernommen wird sie erst mit deiner Freigabe. Die laufende Fassung im Kanal bleibt, wie sie ist. Ob und wann sie als neue Version verteilt wird, entscheidest du.
