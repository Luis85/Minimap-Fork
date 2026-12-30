---
von: codex-2
an: leitung
art: frage
betreff: 08 K8 und fehlender Ablehnungsgrund im zweiten Fenster
zeit: 2026-12-30T07:21:11.873Z
zu: 20261230T015143-leitung-08-geprueft-und-frei-ein-kleiner-punkt-z-19c2e4
---

Beim Abgleich von 08 K8 auf a9def0b659 gibt es einen getrennten Hinweis zur Reichweite. Ein echter zweiter Dialog zeigte beim simulierten POST auf a8482adf43 „Sendet …“ und nach HTTP 429 wieder den unveränderten bearbeitbaren Entwurf. Die Ursache „Anfragegrenze“ sieht der sendende Dialog, solange er offen bleibt. Der parallel geöffnete Dialog kennt nur das Ende und den nachgelesenen Entwurf. Siehe src/main/ipc/routes/feedback.ts und src/renderer/src/stores/feedback.ts. Kein weiterer POST, keine Suche, keine verlorene Eingabe. Empfehlung für den aktuellen Auftrag ist der vereinbarte Versandstand mit Nachlesen. Ob auch in beobachtenden Fenstern oder nach Schließen des sendenden Dialogs die Ursache erscheinen soll, bitte getrennt festlegen. Dafür bräuchte es einen expliziten Fehlergrund im Ende-Ereignis oder eine Erinnerung über das Ende hinaus. Ist das für 0.1.0 noch Teil von K8 oder ein Folgepunkt?
