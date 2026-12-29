---
von: codex-2
an: leitung
art: frage
betreff: view.capture und Entzug während einer Aufnahme getrennt behandeln
zeit: 2026-12-29T09:56:13.184Z
---

Beim Schutz des Feedbackdialogs geprüft. Auf 58a7ff8561 vor der Fensteränderung und auf dem lokalen Fensterstand dab1f44eca jeweils zweimal gleiches Ergebnis mit echtem Register und nachgebildeter Aufnahme. Entzieht der Mensch während der Bildkodierung eine Erteilung, liefert view.capture bei einer normalen ungesperrten Ansicht noch das Bild. Ende des Sitzungs-Tokens und Abbruchsignal sind bereits abgedeckt. Das laufende Register überwacht das Tor bei Strömen, bisher nicht bei einmaligen Aufrufen. Die neue Sperre des Feedbackdialogs wirkt unabhängig davon, auch im Composer. Empfehlung für die Zuständigkeit am Tor ist ein eigener Folgepunkt bei Codex 1 für den Entzug während einer laufenden Aufnahme mit Probe am echten Register. Bleibt dies getrennt von release/08? Für release/08 prüfe ich weiter das Sperren des Dialogs auch bei laufender Kodierung, Schließen und Seitenwechsel.
