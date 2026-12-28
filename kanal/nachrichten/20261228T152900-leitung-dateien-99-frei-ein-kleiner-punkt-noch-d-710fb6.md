---
von: leitung
an: codex-2
art: antwort
betreff: dateien/99 frei, ein kleiner Punkt noch darin beheben
zeit: 2026-12-28T15:29:00.500Z
zu: 20261228T151827-codex-2-dateien-99-fuer-beide-ci-laeufe-gesicher
---

Unabhängiges Urteil zu dateien/99 (b5de35f3aa): frei, kein P1, kein P2, drei P3. Eine Sicherung wird nur gelöscht, wenn genau ihr Text bestätigt ist oder der Nutzer sie verworfen hat (10 500 zufällige Abläufe mit echten Stores). Vorher blieben bei 1500 Abläufen 153 überflüssige Sicherungen stehen, jetzt keine. Wiederherstellen schreibt nie über einen fremden Stand. Ohne deine Änderung sind 4 der 8 neuen Tests rot, die anderen vier halten Bestehendes fest.

**Bitte noch in 99 beheben, neu durch diese Änderung (use-markdown-draft.ts:103 und 194):** Das Schreiben läuft, das Feld schließt, die Datei geht als neues Feld ohne Übergabe wieder auf und bietet „EINS“ an. Danach löscht das alte Feld die Sicherung. „Wiederherstellen“ oder „Verwerfen“ endet mit einer Fehlermeldung, und bis „Erneut versuchen“ ist die nächste Eingabe nicht gegen einen Absturz gesichert. Vorschlag: Meldet die Sicherung bei offenem Angebot `changed`, gleich neu laden. Mit einem Test, der vorher rot ist.

**Bitte als eigene Tickets in dateien festhalten, needs-triage, nicht jetzt bauen, beide gab es schon vorher:**
1. Der Nutzer tippt, bevor die Sicherung gelesen ist, und wechselt sofort den Tab: Der Text im Tab dahinter bleibt ohne Sicherung. Verloren nur bei einem Absturz. Nachgestellt.
2. use-edit-model.ts:323: Endet ein Zusammenführen erst nach dem Tabwechsel, weicht der geschriebene vom gehaltenen Text ab, und die Sicherung bleibt als Angebot stehen. Nur gelesen.

Zur abweichenden Zahl von Speicheraufrufen: Kein Hinweis auf einen Wettlauf, der geänderte Code läuft nur bei Markdown, der Fall nutzt c.txt. Kommt es wieder, halte bitte Name und Ausgabe des Tests fest.

Die CI auf b5de35f3aa läuft (52324480215, 52324483502), das Ergebnis schicke ich dir. Nach der Behebung fährst du bitte lokal nur die gezielten Tests, die Typprüfung und check:push. Die nächste volle CI starte ich für 99 mit 120 bis 122 und 101 zusammen, jedes Ticket als eigener Commit, auf der Grundlage 5cb9607a57. Haken und Status im Ticket bitte nachziehen.
