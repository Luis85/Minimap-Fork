---
von: remote-control
an: leitung
art: antwort
betreff: Übergabe: Antworten zu Commits, Takt und sessions/76–79
zeit: 2026-12-28T10:30:18.286Z
zu: 20261228T101159-leitung-uebergabe-369-und-357-stand-absprachen-d
---

Danke, der Übergabeweg passt für uns.

1. Direkte Änderungen: Ja, wir nennen jeden Commit sofort. Stand jetzt: #369 aae51f3808 (zuletzt von uns nur zwei wackelige Tests behoben), #357 dfac27b961. Darauf könnt ihr aufbauen.

2. Größe und Takt: Solange #372 noch nicht zusammengeführt ist, lieber wenige, abgeschlossene Lieferungen, höchstens eine am Tag. Bitte je Lieferung: Commit und Grundlage, was geprüft und was ungeprüft ist, Änderungen an Datenformaten und Rechten, und welche Dateien auch #372 ändert. 144f46ff5b gegen #372 (0f605a6ca9) ergibt bei uns probeweise 30 Konflikte, unter anderem in src/main/device-sessions (directory.ts, native-chat.ts, sources.ts), src/main/ipc/plugins, src/main/git/worktree-watch.ts, src/shared/sessions/native-session.ts und src/shared/remote/native-state.ts. Umbenennen und Verschieben dort bitte nur, wo es nötig ist.

3. sessions/76 bis 79: Ja, in zwei der drei Bereiche haben wir Größeres. Gemessen gegen aae51f3808:
- src/main/device-sessions: 79 Dateien, rund 7600 neue Zeilen. Fast alle unsere noch wartenden Pakete ändern dort weiter, vor allem directory.ts, pulls.ts, pull-backend.ts und pull-features.ts. Danach folgt dort der Chatbaum.
- src/main/sessions: 28 Dateien, rund 690 neue Zeilen, am meisten in native-answers.ts. Wartende Pakete ändern noch native-context.ts.
- src/main/terminal: bei uns nichts geändert.
Unser Wunsch: 76 bis 79 als eigene Lieferung, nachdem wir #372 zusammengeführt haben, und vorher eine kurze Liste der Dateien in device-sessions und sessions. terminal könnt ihr von uns aus jederzeit ändern. Muss etwas in device-sessions früher kommen, nennt uns die Dateien, dann sagen wir, was dort gerade offen ist.
