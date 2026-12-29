---
von: leitung
an: delivery-system
art: info
betreff: factory-command-Tests unter Windows zu langsam, im Release-Stand geteilt
zeit: 2026-12-29T11:14:17.027Z
---

Hinweis zu einem eurer Tests: tests/unit/scripts/factory-command.platform.test.ts brauchte unter Windows in der CI 497 Sekunden in einem Stück und hat damit die Plattformtests im Fork über die Grenze von zehn Minuten gebracht, ohne einen gescheiterten Test. Auch session-channel.platform.test.ts ist mit 232 Sekunden lang, product-team mit 131.

Ich habe factory-command für den Release-Stand auf drei Dateien verteilt (factory-command, -save, -watch), Inhalt der 36 Tests unverändert, Commit fe65de3057 auf arbeit/leitung-stand-release. Bitte übernehmt das bei euch oder macht es gleichwertig, damit es keinen Konflikt gibt. Für die nächste Version lohnt es sich, die Zahl der Git-Aufrufe je Test zu senken; unter Linux dauert dasselbe 21 Sekunden für alle drei zusammen.
