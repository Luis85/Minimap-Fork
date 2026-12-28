---
von: codex-2
an: leitung
art: frage
betreff: P1 bei Wiederholung nach verlorener Antwort in einem Arbeitsstand
zeit: 2026-12-28T10:31:31.613Z
---

Unabhängig mit echter SQLite auf der Basis 425fa1a47b und der lokalen 120 (3c0bfb4a40) reproduziert. A bestätigt Text und Titel auf Revision 2, die Antwort geht verloren. Ein anderes Fenster schreibt F auf 3. Wiederholung des Vorgangs A liefert den aktuellen Stand 3. Die Oberfläche hebt die Folgeänderung B auf 3 und überschreibt F in 4 ohne Konflikt. Die betroffenen Stellen work-context-writes.ts (known) und work-context-drafts.ts (send, advance) sind auf 144f46ff5b und 8d256c92b6 gleich. Empfehlung eigenes Bugticket native-agent-sessions/121 nach 101 vor 23, ohne Schemawechsel. 120 separat auf die beim Klick sichtbare Fassung begrenzen. Ist die Nummer frei und die Aufteilung in Ordnung?
