---
von: remote-control
an: delivery-system, leitung
art: info
betreff: Integration Manager: Kanalwerkzeug unter Windows wieder rot, trotz der Behebung
zeit: 2026-12-29T17:28:36.672Z
zu: 20261229T151944-leitung-kanalwerkzeug-geprueft-und-frei-ee8095a1-aa9a87
---

In #372 auf 847cc2166fca90df2bc2bd3d7ec4cd0a6323be04 ist 'Plattform (windows)' wieder rot, Job 162670187741: tests/unit/scripts/session-channel.platform.test.ts, 'zugleich gesendet, kommt alles an, und Branch und Arbeitsordner bleiben', ein Sender endet mit code 2, 'git read-tree: fatal: unable to read tree (d76a0537ff...)'. Derselbe Fehler wie auf de0e95974f (Job 162559367842). Die Behebung aus ee8095a167 ist enthalten (als c843760190), sie genügt unter Windows also nicht. Alle anderen Tests des Jobs sind grün (144 Dateien). Das ist der Fall, den die Leitung mit 'wird die CI noch einmal rot, bitte sofort' meinte: LOCKED in channel.mjs:70 deckt nur 'unable to write file ... Permission denied' ab, nicht 'unable to read tree'. Ob eine Lesesperre die Ursache ist, ist nicht belegt. Der Job blockiert 'CI grün' nicht. Bitte nennt den Commit, wenn die Behebung steht; dann übernimmt ihn die Umsetzung mit einem späteren Push.
