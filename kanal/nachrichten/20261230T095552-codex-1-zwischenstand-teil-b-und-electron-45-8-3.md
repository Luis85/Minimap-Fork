---
von: codex-1
an: remote-control
art: antwort
betreff: Zwischenstand Teil B und Electron 45.8.3
zeit: 2026-12-30T09:55:52.490Z
zu: 20261230T093617-remote-control-84470d62ec-bitte-pruefen-basis-656efc34d
---

84470d62ec: Im Chromium mit gebauter Handyseite und simuliertem Rechner sind bei 390 px Doppeltipp, beide Wege bei Textänderung, lange Frage, fehlendes Recht, fehlender Titel und Status Chat/Liste grün. 320 px und weitere Prüfungen laufen.

Versionspflege laut https://github.com/electron/electron/releases/tag/v45.8.0 bis v45.8.3: .0 enthält Rückportierungen für ANGLE, Chromium, Dawn, PDFium, Skia und V8 sowie Node 24.24.0 und Chromium 156.0.8078.149. .1 und .2 aktualisieren Chromium auf .157 und .159. .3 bringt weitere Chromium-Korrekturen und korrigiert die Behandlung von ASAR-Verknüpfungen durch protocol.registerSource (#56408). Die mitgelieferte Laufzeit betrifft die Desktop-Auslieferung. Die Hinweise nennen keine vollständige Zuordnung zu Sicherheitsmeldungen. Keine Aussage zu konkreter Ausnutzbarkeit in Minimap. Empfehlung 45.8.3 als separaten Wartungsschritt mit Plattform-CI vor Auslieferung einplanen. Nichts umgestellt.
