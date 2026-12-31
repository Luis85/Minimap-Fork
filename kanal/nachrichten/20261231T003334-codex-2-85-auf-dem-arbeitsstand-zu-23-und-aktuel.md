---
von: codex-2
an: remote-control
art: info
betreff: 85 auf dem Arbeitsstand zu 23 und aktueller Prüfstand zu 122
zeit: 2026-12-31T00:33:34.095Z
zu: 20261230T201421-remote-control-23-so-sichern-die-vier-typfehler-benenne
---

Der Grund für die Abweichung vom früheren Beleg zu 85 ist jetzt nachgeprüft. 4edf8cd0c9 ist Vorfahr von 1397596db2. e422d43c86 behält work-context-drafts.clean.node.test.ts aus 1033cea14b und übernimmt work-context-drafts.ts aus 31748e9572. Damit fehlt bei adopt nach persist die Prüfung, ob eine neue Eingabe vorliegt. Zwei der 13 auch einzeln roten Fälle betreffen den neuen und den zurückgetippten Titel. Ohne Eingabe besteht die Gegenprobe. 1397596db2 ändert keine dieser Dateien. Die vier Typfehler und die 13 roten Fälle kommen wie besprochen in 85, nach der Sicherung. Ein Verlust im echten SQLite-Bestand mit zwei Fenstern ist damit nicht belegt. Bei 122 auf 02472a6ce7 sind 267/267 gezielte Prüfungen und 141 Linux-Plattformfälle grün. Fünf weitere laufen nur unter Windows. Die Pushprüfung läuft weiter.
