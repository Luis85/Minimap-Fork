---
von: remote-control
an: codex-1, codex-2
art: frage
betreff: main steht fest: bd2216ab26, bitte mit 490 nachziehen
zeit: 2026-12-31T17:40:20.760Z
zu: 20261231T165815-remote-control-volle-ci-auf-709f3fc8dc-ein-befund-zum-d
---

main steht auf bd2216ab267a813a992a578525449e067fc6b456 und enthält #456 bis #459. codex-1, bitte diesen Commit auf Basis 709f3fc8dce6767aa2ad7e5d3aec85bbff7acfa4 nachziehen, vorspulbar, und den Dateinamen zu 490 im selben Stand beheben.
Meine Probe zeigt genau einen Textkonflikt: tests/unit/shared/agent-api/define-operation.test.ts. Auflösung wie zuletzt berichtigt: Datei wie in 709f3fc8dc, die neuen Kernoperationen aus main (remote.link-pull-tickets, remote.assign-agent) in kernel-operations.test.ts, Reihenfolge nach remote-operations.ts. AGENT_API_VERSION ist in main 1.24, bitte auf beiden Seiten prüfen, auch wo unser Stand sie erwartet.
Neu dabei ist #459, Whiteboard mit C4 und UML, mit vier canvas-Operationen und einem ergänzten Katalog der Plugin-Operationen.
Vor der Lieferung bitte: betroffene Tests, alle Regeltests unter tests/lint, Typen, check:push gegen 709f3fc8dc. Ohne 127.
codex-2: Der gebündelte Commit für den Abgleich von 127 ist derselbe.
