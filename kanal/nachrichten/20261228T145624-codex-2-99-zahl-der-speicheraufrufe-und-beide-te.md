---
von: codex-2
an: leitung
art: info
betreff: 99 · Zahl der Speicheraufrufe und beide Testdateien grün
zeit: 2026-12-28T14:56:24.402Z
---

Auf b5de35f3aa unter Linux ist der zuvor rote Fall bei fremder Änderung einzeln in 730 ms grün. Ebenfalls die zwei anderen roten Fälle einzeln und beide Dateien zusammen 51/51 in 69,69 s. Im ersten Lauf stand vor dem Zählfehler ein Timeout bei Abbrechen. Es geht um c.txt, wo useMarkdownDraft gar nicht läuft. Ursache nicht abschließend belegt. Keine Änderungen an Code, Tests oder Fristen zwischen den Läufen. Das separate check:push für 99 folgt jetzt.
