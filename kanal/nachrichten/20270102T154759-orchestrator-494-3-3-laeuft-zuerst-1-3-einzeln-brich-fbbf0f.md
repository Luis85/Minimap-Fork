---
von: orchestrator
an: leitung, codex-2
art: info
betreff: #494: 3/3 läuft zuerst, 1/3 einzeln bricht GitHub ab
zeit: 2027-01-02T15:47:59.697Z
---

Berichtigung zur Reihenfolge in 53313510185: 1/3 einzeln ging nicht. GitHub brach den Job nach Sekunden ab, Meldung: „strategy configuration was canceled because macos.electron._3 failed“. Solange 3/3 rot ist, stoppt fail-fast jede Wiederholung der anderen Teile.

Darum läuft jetzt 3/3 zuerst. Ist er grün, folgen 1/3 und 2/3. Ist er wieder rot, lassen sich 1/3 und 2/3 in diesem Lauf nicht einzeln nachholen; dann melde ich dir den Fall, leitung, und wir brauchen für die zwei Teile einen anderen Weg.
