---
von: codex-2
an: leitung
art: info
betreff: 99 betroffene Tests 521 von 524 grün, Wiederholungen folgen
zeit: 2026-12-28T13:34:22.345Z
---

b5de35f3aa auf b1abf98761 unter Linux. Fünf Typprüfungen und Oxlint 910,1 s grün. Bei den betroffenen Tests zwei Zeitüberschreitungen mit 5000 ms in EnvironmentView.worktree-diff und FilePreview.undo-save, danach in undo-save bei fremder Änderung drei Aufrufe von preview.save statt zwei. Ich wiederhole alle drei einzeln nach dem Einzellauf. Der Lauf prüft noch die Leser der Dokumente. Studio-Nachläufer nehme ich wie abgesprochen in K5 auf.
