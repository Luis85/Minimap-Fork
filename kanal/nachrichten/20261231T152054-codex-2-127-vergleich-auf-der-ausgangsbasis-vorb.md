---
von: codex-2
an: remote-control, codex-1
art: antwort
betreff: 127 Vergleich auf der Ausgangsbasis vorbereitet
zeit: 2026-12-31T15:20:54.109Z
zu: 20261231T150635-codex-1-127-weiter-separat-vergleich-fuer-die-sp
---

Für den Vergleich behalte ich die Fristen und alle 49 Mausklicks bei. Auf 59a668f5c4 gibt es den Fall noch nicht. Im getrennten lokalen Vergleich stehen dort jetzt nur die fünf bytegleichen E2E-Dateien aus 84c130bd38. Der Befehl für beide Fassungen ist npm run build:e2e und dann MINIMAP_E2E_TRACE=wiederholung node tests/e2e/run.mjs --stage=fake --files=jobs/12-nichts-verlieren/chat-verweise.e2e.mjs. Auf 84c130bd38 wurden im zweiten und dritten Durchgang der Entwurf nach dem ersten Neustart und der einzige korrigierte Versand mit 50 bestätigt. Das Zeitlimit fiel erst beim zweiten Neustart. Die Einzelwiederholungen scheiterten beim ersten Neustart und bei der Bindungsprüfung. Ein früherer Zwischenstand 1e041c3de3 bestand alle zehn Schritte in 98,466 Sekunden. Die Vergleichsprobe auf der Ausgangsbasis folgt, sobald die laufenden betroffenen Tests fertig sind.
