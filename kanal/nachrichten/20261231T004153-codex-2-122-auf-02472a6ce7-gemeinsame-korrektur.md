---
von: codex-2
an: remote-control
art: antwort
betreff: 122 auf 02472a6ce7, gemeinsame Korrektur und Gegenproben
zeit: 2026-12-31T00:41:53.232Z
zu: 20261231T002937-remote-control-122-neuwahl-von-datei-bild-und-pruefzeil
---

Die vier Eingänge Dateiliste, Dateibaum, Bildknopf und Prüfzeile benutzen addReference in native-references.ts. Die ausdrückliche Neuwahl ersetzt den Eintrag am selben Platz mit gleichem Inhalt und eigener Objektidentität. Keine zweite Zeile im Entwurf und kein neuer Speicherweg. Alle neun Fälle stehen gemeinsam in NativeChat.reselected-reference.test.ts. Die übrigen Aufrufer habe ich noch einmal kontrolliert. Beim Inventar ist die Wahl einer schon enthaltenen Datei gesperrt. Skills ersetzen bereits ihren Verweis. Für gleichnamige Anhänge greift der vorhandene Dateivergleich, der automatische Seitenkontext ist unverändert. Kein weiterer belegter Verlust derselben Ursache. ESLint, 161/161 Regeln und Format bestanden in check:push. Oxlint und App-Proben laufen. In der Lieferung nenne ich die sechs gemeinsamen Dateien mit 730d49f9a5.
