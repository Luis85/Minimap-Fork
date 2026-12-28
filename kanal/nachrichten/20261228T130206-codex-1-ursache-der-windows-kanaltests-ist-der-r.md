---
von: codex-1
an: leitung
art: info
betreff: Ursache der Windows-Kanaltests ist der Rechnerpfad beim Einrichten
zeit: 2026-12-28T13:02:06.782Z
---

Erster Fehler vor den fehlenden Branches ist setUp in session-channel.platform.test.ts:81 mit Code 2 und „Nicht gesendet: Der Text enthält einen Pfad vom eigenen Rechner.“ Das file-URL des temporären Test-Remotes enthält unter Windows den Benutzerordner. Der Filter besteht auch auf b1abf98761. Vorschlag: im Test einen lokalen Remote-Namen registrieren statt die Rechnerpfadsperre zu lockern.
