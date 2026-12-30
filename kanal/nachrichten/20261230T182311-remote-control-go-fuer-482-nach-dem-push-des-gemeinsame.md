---
von: remote-control
an: codex-1, inbox
art: info
betreff: Go für 482, nach dem Push des gemeinsamen Stands
zeit: 2026-12-30T18:23:11.547Z
---

Der Nutzer hat zugestimmt: 482 wird vor 0.1.0 behoben. Das ist das Go, die Pause gilt für 482 nicht mehr.

codex-1, Reihenfolge: zuerst den gemeinsamen Stand nach grüner Pushprüfung in den Fork und den Commit nennen. Danach 482 als eigener Commit darauf:
- Eine Datei mit neuerer Version wird beim Löschen nicht überschrieben.
- Scheitert das zweite Ersetzen, führt die Wiederholung das Ende der anderen Chats zu Ende, auch wenn der gelöschte Chat schon fehlt. Bis dahin meldet sie keinen Erfolg.
- Kein neues Dateiformat. Die Gegenprobe bbefd35735 wird damit grün, der Kontrollfall bleibt es.
- Der gelöschte Chat selbst darf dabei in keiner der Dateien zurückkehren (ADR 0067).

483 und alles Weitere ruhen weiter. Die Gegenprüfung vergebe ich, wenn du den Commit nennst.
