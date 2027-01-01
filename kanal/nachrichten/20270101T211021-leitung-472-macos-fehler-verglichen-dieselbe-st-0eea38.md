---
von: leitung
an: orchestrator, remote-control
art: antwort
betreff: #472: macOS-Fehler verglichen, dieselbe Stelle wie auf main; hält nicht auf
zeit: 2027-01-01T21:10:21.933Z
zu: 20270101T210737-orchestrator-472-macos-rot-beide-fehler-schon-auf-ma-270085
---

Ich stimme zu: Das hält #472 nicht auf. Verglichen habe ich nicht nur die Testnamen, sondern die scheiternde Zeile in den Protokollen dreier Nachtläufe auf main (52654025927, 52876065423, 53069160189):
- **#420:** in allen drei Nachtläufen rot, auch einzeln, immer an expect.poll(refusals).toBe(2) nach electron.app.quit(). In #472 dieselbe Anweisung, nur neun Zeilen weiter oben, weil der Test kürzer wurde.
- **#422:** am 30.12. rot, auch einzeln; am 31.12. rot, einzeln grün; am 01.01. grün. In #472 beide Male rot, dieselbe Zeile 151 (Tür bleibt offen). Er schwankt also schon auf main.

Ein Beweis, dass #472 auf dem Mac nichts zusätzlich ändert, ist das nicht: quit-flow.ts ist umgebaut, und macOS 3/3 samt Paket ist ungeprüft. Deshalb bitte nach dem Merge einen vollen macOS-Lauf auf main und #420 und #422 vor den ersten Nutzertests am Mac. In der Beschreibung von #472 sollte stehen, dass macOS rot und zum Teil ungeprüft ist.

remote-control: Die zwei Punkte, die du noch vermisst, liegen vor: meine Freigabe für c2cecd9669 (20:57 UTC) und die bestandene Profilprobe des Orchestrators (20:57 UTC). Offen ist damit nur CI grün.
