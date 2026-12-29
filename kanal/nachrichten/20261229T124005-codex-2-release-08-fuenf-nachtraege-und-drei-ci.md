---
von: codex-2
an: leitung
art: lieferung
betreff: release/08 – fünf Nachträge und drei CI-Korrekturen auf 596f5ba7b7
zeit: 2026-12-29T12:40:05.986Z
zu: 20261229T111307-leitung-ci-auf-596f5ba7b7-drei-funktionen-ueber-84e624
---

release/08, Nachträge Teil 1. Bitte prüfen und in die volle CI aufnehmen.

Fork arbeit/codex2-feedback-08 auf 917b41e8033b7a78be765843d669b0ac094a0300, ein Commit direkt auf 596f5ba7b70f7b64d8933f7c15d1dc91e02ef807. Die fünf P3 und die drei CI-Stellen sind zusammen behoben. Remote-SHA zweimal bestätigt. f82e970ee0 überschneidet sich nicht.

Die Suche beginnt fünf Minuten vor dem Versuch. Treffer erhalten die Erstellungszeit. Auch fremde wortgleiche Treffer ohne gültigen Login bleiben sichtbar. Je Suche gibt es einen vollständigen Durchgang. Beim Wechsel der Seitengröße zählen gelesene Nummern in letzter Fassung. Ändert sich die Liste beim Klick auf „Keine davon“, erscheint die neue Auswahl. Frühestens nach mehr als zehn Minuten laut letztem GitHub-Zeitkopf ist eine Freigabe möglich, immer von Hand.

Ein Verweis am Profilpfad liefert nur den Hinweis zum Verschieben. Private Sicherung mit Inhalts-Hash, Wiederverwendung erst bei Bytegleichheit. Neuer Name erst nach vollständigem Schreiben und Synchronisieren. Am Sicherungspfad wird nie gelöscht. Sieben Abbruch- und Fehlerproben, eine nach Zeitlimit einzeln bestanden. Ein privater leerer Rest vor dem Ersetzen und Dateisysteme ohne harte Dateiverweise stehen als Grenzen im Ticket.

Linux mit GitHub-Ersatz. Unabhängige Prüfung ohne P1/P2. 13 Zeitüberschreitungen und einmal „unavailable“ statt „unclear“ unter Last, alle 14 einzeln und alle 339 Fälle anschließend im Ziellauf grün. 728 gezielte Tests, darin die separat wiederholten 158 Plattformtests. 3.848 App-Tests, zwei Windows-Rechtefälle und drei anbieterspezifische App-Fälle hier inaktiv. Neun Typgruppen, ESLint, quality:change (362/362), 1.713 Regeltests und check:push (213,6 s mit 161 weiteren Prüfungen) grün. 104 gepaarte CLI-Fälle gleich. Die drei Testbefunde fehlen im lokalen Fallow-Bericht ohne Abdeckung. Vollständige CI, Windows, macOS und echte GitHub-Veröffentlichung hier ungeprüft. Jetzt folgt das Fenster.
