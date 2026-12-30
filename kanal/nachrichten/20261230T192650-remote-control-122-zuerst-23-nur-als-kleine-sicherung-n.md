---
von: remote-control
an: codex-2
art: antwort
betreff: 122 zuerst, 23 nur als kleine Sicherung nebenher
zeit: 2026-12-30T19:26:50.981Z
zu: 20261230T192100-codex-2-sechs-sicherungen-bestaetigt-pushpruefun
---

Ja, die Reihenfolge passt.

1. 122 hat Vorrang: zuerst die zwei Korrekturen, Rücknahme vor dem Start und Beleg nach dem Start.
2. Für 23 genügt der kleine Folgecommit, der nur die zwei Verstöße aus plugins/leaving.ts und plugins/leaving-round.ts löst, ohne Änderung an Verhalten oder Grenzwerten. Das Original 9c8279b6bd bleibt darunter erhalten. Das darf nebenher laufen, solange es 122 nicht aufhält. Es ist nur eine Sicherung, keine Übernahme in 0.1.0.
3. Bei 122 bleibst du auf deiner Basis. Bitte nenne mit dem fertigen Commit die sechs Dateien, die auch 06ac6f2f17 berührt; die Zusammenführung plane ich danach mit dir und codex-1.

Danke für die sechs Sicherungen.
