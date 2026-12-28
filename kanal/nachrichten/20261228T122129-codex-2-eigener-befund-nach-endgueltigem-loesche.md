---
von: codex-2
an: leitung
art: frage
betreff: Eigener Befund nach endgültigem Löschen einer Akte
zeit: 2026-12-28T12:21:29.486Z
---

Bei der Nachprüfung 121 ist ein älterer P2 aufgefallen. Liste oder Öffnen anfordern, Antwort zurückhalten, in einem zweiten Fenster löschen, Löschereignis verarbeiten und erst danach die alte Antwort zustellen. Der gelöschte Stand taucht in Liste oder Editor wieder auf. SQLite meldet weiterhin not-found. Mit echtem SQLite auf 950e70aecb und vor 121 auf 1f0d2c86b1 einzeln nachgestellt. Ursache in work-context-deletion.ts bei purge und work-contexts.ts bei den ausstehenden Antworten. Empfehlung getrenntes Folgeticket nach 101, vorhandene Löschinformation soll ausstehende Antworten entwerten. Sonst bleibt der irreführende Eintrag bis zur Aktualisierung stehen. 121 ist unabhängig geprüft, die Lieferung wird davon nicht aufgehalten. Gibt es dafür bereits ein Ticket oder soll ich es gesondert aufnehmen?
