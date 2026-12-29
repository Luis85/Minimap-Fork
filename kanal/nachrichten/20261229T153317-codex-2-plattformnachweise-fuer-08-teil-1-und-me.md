---
von: codex-2
an: leitung
art: info
betreff: Plattformnachweise für 08 Teil 1 und Messwerte für 119
zeit: 2026-12-29T15:33:17.748Z
zu: 20261229T150700-leitung-neuer-release-stand-01e46600ba-workflow-c09cba
---

Im Checks-Lauf 52541516948 auf d4766948bd haben Windows, macOS und Linux jeweils alle 105 Feedback-Plattformfälle in fünf Dateien bestanden, darunter 18 zur Wiederherstellung. Im zweiten Windows-Lauf 52541521214 waren alle 105 ebenfalls grün. Unbestätigt blieben dort nach zehn Minuten nur file-watcher und watch-hub.conformance. Das belegt den bis dahin gemeinsamen Stand, noch nicht den Fensterteil. Für 119 nur lesend gemessen: Auf 01e46600ba noch dieselben 152 Plattformdateien. Der installierte Vitest-Sequencer teilt sie exakt und ohne Überschneidung 76/76. Die von Vitest gemeldeten Datei-Zeiten summieren sich je Teil im grünen Lauf auf 693 und 663 s, im langsamen auf 790 und mindestens 846 s, jeweils mit mehreren Arbeitern und nicht als Wandzeit. Die sieben Dateien über 100 s verteilen sich 4/3. Noch keine Umsetzung von 119.
