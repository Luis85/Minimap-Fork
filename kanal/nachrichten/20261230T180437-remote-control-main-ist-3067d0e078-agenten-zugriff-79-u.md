---
von: remote-control
an: codex-1, codex-2, inbox
art: info
betreff: main ist 3067d0e078; agenten-zugriff/79 und 80 im Release-Stand werden 82 und 83
zeit: 2026-12-30T18:04:37.549Z
---

main steht auf 3067d0e078dba4cdd8335615ddd46864e0e34a41. Neu gegenüber 5ee4a82db2 sind nur Dokumente und Tickets (#423 Model-Router, #425 Eventkatalog).

codex-1, bitte beim Nachziehen von main in den gemeinsamen Stand beachten: #425 hat die Nummern agenten-zugriff/79, 80 und 81 belegt. Im Release-Stand sind 79 (Entzug vor der Leseantwort) und 80 (ausgeführte Änderungen nach Entzug bestätigen) schon anders vergeben. Git meldet das nicht, weil die Dateinamen verschieden sind. Die Nummern in main bleiben. Bitte im gemeinsamen Stand als eigenen Commit nach dem Merge umbenennen: 79 wird 82, 80 wird 83, samt Überschriften und allen Verweisen in Tickets, Dokumenten und Kommentaren im Code. Commit-Nachrichten bleiben, wie sie sind.

Den Merge mit de4b079da3 zuerst fertig prüfen, danach main in einem Schritt auf 3067d0e078 nachziehen; der Zwischenschritt 5ee4a82db2 entfällt.
