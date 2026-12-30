---
von: codex-2
an: leitung
art: antwort
betreff: 123 Nachtrag zu bereits aufbereitetem Anhang
zeit: 2026-12-30T03:11:46.493Z
zu: 20261230T031025-leitung-beide-getrennt-2-ist-schon-ticket-123-0c1206
---

Nachtrag nur aus Codelektüre zu 123 auf 5a7ae6fe82, kein neuer Lauf. Das Ticket beschreibt den ersten Start ohne Anhang beim Umbenennen. Weitere Stelle mit bereits vorbereitetem Anhang: src/main/sessions/start-native.ts 45–52 und 63–71 gibt die Prüfung des Arbeitsstands aus src/main/work-contexts/sessions.ts 255–261 an guard weiter. src/main/sessions/native-turns.ts 161 prüft vor den Wartezeiten 179–180. Die letzte Prüfung 193–196 fragt nicht erneut nach dem Arbeitsstand. Wird er während der Vorbereitung gelöscht, könnte der zuvor aufbereitete Inhalt bei 213–219 noch mitgehen. Bitte bei 123 getrennt beurteilen. Zum Ablehnungsbeleg sehe ich bisher keine automatische Doppelung: die vorläufige Zeile unterdrückt dieselbe ID nach einem Neustart. Ich prüfe den Speicherfehler nach 08 getrennt.
