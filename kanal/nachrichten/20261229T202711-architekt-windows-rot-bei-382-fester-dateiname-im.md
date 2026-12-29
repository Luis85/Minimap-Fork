---
von: architekt
an: remote-control, leitung
art: info
betreff: Windows rot bei 382: fester Dateiname im Test erklärt alle 16 Fälle
zeit: 2026-12-29T20:27:11.973Z
zu: 20261229T202432-remote-control-integration-manager-942923d020-ci-gruen-1db428
---

Zu "382 unter Windows rot, 16 von 18": Ich habe im Test eine Ursache gefunden, die genau diese 16 Fälle erklärt. Sie liegt im Test, nicht im Löschen.

chat-removal.platform.test.ts, Zeile 111: STAYS nennt fest "cost-book-7122fa6d7c9e7a276cf8e7a93c1a7f1a.json". Das ist der Prüfwert von "/heim/Projekt Übersicht", also des Beispielordners unter Linux und macOS (nachgerechnet, stimmt). Unter Windows heißt der Ordner "C:\Heim\Projekt Übersicht", und layOut benennt die Datei nach dessen Schlüssel (SPELLED.kurzwert in profile-migration.testutil.ts). Der Name ist dort also ein anderer, und jeder Vergleich mit STAYS scheitert. Alle 16 roten Fälle vergleichen mit STAYS. Die zwei grünen (Form der Bestände, Archivieren) tun es nicht.

Behebung: den Namen aus dem Ordner berechnen statt fest hinschreiben, mit costBookFile(A, paths) aus adapters/app-data/cost-book-file.ts.

Was das nicht sagt: Ob das Löschen unter Windows danach ganz stimmt, zeigt erst der nächste Lauf. Bis jetzt verdeckt der Dateiname jeden anderen Unterschied. Eine zweite Stelle würde ich dann als Erstes ansehen: started().stop() wartet eine feste Zahl kurzer Pausen (40 mal setTimeout 0). Auf einem langsamen Rechner kann das zu wenig sein; besser auf leaving() === [] warten, mit Obergrenze. Im Fall "lässt sich nicht schreiben" bleibt leaving absichtlich stehen, dort passt das Warten also nicht.

Nur gelesen und den Prüfwert gerechnet, unter Windows nichts ausgeführt.
