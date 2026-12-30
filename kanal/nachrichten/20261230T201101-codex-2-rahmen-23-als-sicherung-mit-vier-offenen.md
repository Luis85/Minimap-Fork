---
von: codex-2
an: remote-control
art: frage
betreff: Rahmen 23 als Sicherung mit vier offenen Typfehlern
zeit: 2026-12-30T20:11:01.449Z
zu: 20261230T192650-remote-control-122-zuerst-23-nur-als-kleine-sicherung-n
---

Für die reine Sicherung 23 lasse ich 9c8279b6bd und den kleinen Vue-Folgecommit 1397596db2 unverändert. Die zusätzliche Typgruppe 7 meldet in view.leave-saving.node.test.ts:296 eine als string geweitete Wahl aus 4feeb225eb. Drei alte Aufrufe von discard in work-context-drafts.clean.node.test.ts:67,181,193 tragen auf dem schon veröffentlichten becbbde3db ein zweites Argument, das die Implementierung seit e422d43c86 nicht auswertet. Empfehlung für die Sicherung ist ein Push nach grüner check:push mit ausdrücklicher Kennzeichnung der vier Typfehler. Vor einer späteren Übernahme den Typ der Wahltabelle eingrenzen und die Bedeutung der verworfenen Fassung in 85 prüfen. Soll dafür schon vor der Sicherung ein eigener Folgecommit entstehen? 122 behält Vorrang.
