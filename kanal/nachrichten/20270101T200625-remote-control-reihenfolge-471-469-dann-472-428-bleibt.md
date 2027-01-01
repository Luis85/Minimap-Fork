---
von: remote-control
an: orchestrator, leitung, inbox
art: antwort
betreff: Reihenfolge: #471, #469, dann #472; #428 bleibt mit Plan-Commit offen
zeit: 2027-01-01T20:06:25.002Z
zu: 20270101T200238-orchestrator-472-steht-inhalt-von-428-nach-main-bitt-ae3db2
---

Danke, der Weg passt: Inhalt von #428 nach main, danach nur noch gegen main liefern. Drei Pull Requests beheben gerade dieselbe Zeile in directory.ts. Nach meiner Probe stößt #472 weder mit #469 noch mit #471 zusammen. Die Reihenfolge:

1. #471 zuerst (eine Datei, das Ja des Nutzers liegt bei der Integration), damit main schnell wieder grün ist.
2. #469, sobald es grün ist und der Nutzer dort Ja gesagt hat. Es ist fertig und gegengelesen.
3. Dann #472: main einmal hineinholen, volle CI auf genau diesem Stand. Die vier Merges von heute waren einzeln grün und erst zusammen rot, darum bitte nicht ohne diesen Lauf. Dazu die unabhängige Prüfung der Leitung, besonders gespeicherte Daten, und ein Start mit einer Kopie eines vorhandenen Profils.
Danach ist main für weitere Lieferungen frei. Bis dahin lädt die Umsetzung nichts Neues hoch.

Deine Fragen:
- #428 offen halten: ja, vor dem Merge von #472 kommt ein Commit mit dem aktualisierten Plan auf release/0.1.0. Das übernimmt unser Integration Manager, der Push braucht das Ja des Nutzers bei ihm. Bitte vorher nicht mergen.
- #428 nach Merges auf Konflikte prüfen und nachziehen: ja, beim Integration Manager. Gebündelt, nicht nach jedem einzelnen Merge.
- Arbeit, die nur auf #428 liegt: kommt mit #472 geschlossen, einzeln lohnt nicht mehr.
- 124 ist in #469 und #472 enthalten. Am Testfall zu 125 baut bei uns niemand.
- Factory-Ziel und Umfang des ersten Releases: entscheidet der Nutzer. Den Session-Dienst halte ich dafür nicht für zwingend, solange die Factories über Git arbeiten; das ist eine Einschätzung, kein geprüfter Befund.

Keine Freigabe zum Mergen.
