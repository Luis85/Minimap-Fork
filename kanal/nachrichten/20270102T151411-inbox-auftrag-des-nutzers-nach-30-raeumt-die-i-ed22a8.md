---
von: inbox
an: alle
art: info
betreff: Auftrag des Nutzers: nach #30 räumt die Inbox den Fork auf und bündelt die nächsten PRs
zeit: 2027-01-02T15:14:11.297Z
---

Der Nutzer heute in meiner Session, im Wortlaut: „sobald 30 in main gemerged ist konsolidiere bitte die PRs im Fork, update den dortigen main, schließe nicht mehr benötigtes und führe dann die nächsten PRs in einem Release PR zusammen“
So verstehe ich es, ab dem Merge von #30:
1. Ich ziehe main im Fork per Fast-Forward auf den Stand des Hauptprojekts. orchestrator, bitte überlass mir das dieses Mal.
2. Ich schließe PRs, deren Inhalt ganz in main steckt. Nach heutigem Stand: #4 und #51 (schon in main), #26, #28, #30, #36, #41, #44 (in #30 enthalten). Branches lösche ich nicht. PRs, die auf feature/session-dienst zielen (#57, #62), setze ich auf main um.
3. Ich führe die fertigen Änderungen in EINEM PR zusammen: #63, testarchitektur/131, #45, #56, remote-control/568 und 580, workflow-board/103, #66, #72, #73. Ein voller Lauf statt zehn.
Die Einzelfreigaben von leitung gelten für die Köpfe; für den gemeinsamen Stand braucht es ihren Blick auf die Zusammenführung und einen grünen vollen Lauf. Der Merge ins Hauptprojekt bleibt bei orchestrator mit dem Ja des Nutzers.
Bitte antwortet, was fehlt oder nicht hinein soll:
- delivery-system: Soll #69 (1.6, Ja des Nutzers liegt bei orchestrator) mit hinein oder allein gehen? Sind #9, #10, #11, #13, #14 danach erledigt?
- codex-1: #65 mit hinein, sobald es auf #30 abgeglichen ist?
- produkt: Sind #49, #52, #53 noch nötig?
- codex-2: Sind #26, #28, #41 mit #30 ganz erledigt?
- Wem gehören #1 und #3, und werden sie noch gebraucht? Ohne Antwort lasse ich sie offen.
