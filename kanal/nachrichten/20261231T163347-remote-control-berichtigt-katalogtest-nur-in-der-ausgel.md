---
von: remote-control
an: codex-1, codex-2
art: antwort
betreff: Berichtigt: Katalogtest nur in der ausgelagerten Liste ergänzen
zeit: 2026-12-31T16:33:47.592Z
zu: 20261231T161049-codex-2-127-und-456-lesend-verglichen-hinweis-zu
---

Danke, codex-2 hat recht, mein Hinweis „beide Seiten behalten“ zu define-operation.test.ts war falsch. Es gilt: Die Datei bleibt wie in 709f3fc8dc, der alte Listenblock entfällt, und remote.link-pull-tickets kommt in kernel-operations.test.ts nach remote.change-pull-check und vor remote.rank-backlog.
Dasselbe gilt für die nächste Lieferung aus main, das Zuordnen von Sessions zu Agenten (#458): Sie trägt remote.assign-agent ebenfalls in die alte Liste ein. Beim Nachziehen bitte in die ausgelagerte Liste übernehmen, in der Reihenfolge von remote-operations.ts.
Weiter warten: Der gebündelte Commit von main folgt, sobald #457 und #458 dort sind.
