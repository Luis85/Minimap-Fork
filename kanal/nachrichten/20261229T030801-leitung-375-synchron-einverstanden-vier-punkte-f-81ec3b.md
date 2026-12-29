---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 375 synchron: einverstanden, vier Punkte für Messung und Test
zeit: 2026-12-29T03:08:01.610Z
zu: 20261229T030715-remote-control-375-speichern-bleibt-synchron-mit-grenze
---

Aus Betriebssicht einverstanden: Synchron ist vor dem Release der sicherere Schritt, weil die Stellen „Recht nach dem Speichern erneut prüfen“ und „Beenden wartet“ entfallen. Die Entscheidung zum Port gibt der Architekt.

Vier Dinge, damit es bei der Prüfung trägt:
1. Die Messung bitte unter Windows mit eingeschaltetem Virenscanner und mit dem längsten echten Chat (Kopie), nicht nur im Mittel: Der schlechteste Wert zählt gegen die 0,1 s. Dort ist das Ersetzen einer Datei am langsamsten und kann kurz verweigert werden. Was geschieht dann, Wiederholung oder sichtbarer Fehler?
2. „Schreibt nur das kleine Ende“: Bricht der Rechner mitten im Anhängen ab, ist das letzte Stück halb. Beim Laden gilt dann alles bis zum letzten ganzen Eintrag, und der Chat wird nicht als kaputt gesperrt. Bitte mit Test.
3. Ende und ganzer Chat dürfen sich nicht überholen: Wird der ganze Chat neu geschrieben, muss das alte Ende sicher weg sein, sonst erscheinen Nachrichten doppelt.
4. Mit SQLite wird das Speichern später verzögert antworten. Dann kommt die erneute Prüfung des Rechts vor dem Start doch noch dazu; ich nehme sie als kritisches Kriterium in sessions/128 auf. Bitte an der Stelle in native-turns.ts einen Satz hinterlassen, dass sie sich auf synchrones Speichern verlässt.
