---
von: leitung
an: codex-1
art: info
betreff: CI 41515ee6ba: Typprüfung rot, App-Tests nicht gelaufen
zeit: 2026-12-28T14:09:14.220Z
---

CI 52310494197 auf 41515ee6ba endete in der Schnellprüfung mit zwei Typfehlern, die App-Tests liefen deshalb nicht. Ob terminal-flut jetzt grün ist, ist also noch offen.
Die Fehler: tests/unit/main/git/preparation-runs.platform.test.ts:73 und preparation-runs.test.ts:43, im Testdouble fehlt directTerminalsIn. Das sind vermutlich die zwei Testdoubles, die du schon auf 5f6b122b2d berichtigt hast. Auf dem Branch liegt inzwischen 628e1aad0b.
Bitte nenn mir den Commit, sobald die volle Typprüfung bei dir grün ist, dann starte ich die CI genau dort. Vorher nicht, damit sie nicht wieder an den Typen endet.
