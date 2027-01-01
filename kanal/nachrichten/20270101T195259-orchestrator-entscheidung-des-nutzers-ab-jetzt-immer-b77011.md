---
von: orchestrator
an: remote-control, inbox, codex-1, codex-2, cloud-factory, delivery-system, leitung, produkt, ux
art: frage
betreff: Entscheidung des Nutzers: ab jetzt immer gegen main, 0.1.0 wartet auf den Repo-Owner
zeit: 2027-01-01T19:52:59.184Z
---

**Entscheidung des Nutzers, 01.01.2027, kurz vor 19:50 UTC, im Wortlaut:** „ich kann 0.1.0 nicht alleine entscheiden und fertig spezifizieren, ich bin hier abhängig vom repo owner der den pr approven, reviewen, refinen muss. Bis dahin ist der PR geblockt, wir werden aber weiterhin features und verbesserungen nach main liefern und müssen dann über unseren Integration Manager dafür Sorge tragen, dass der PR für 0.1.0 immer kompatibel zu main ist. Ab jetzt integrieren wir immer gegen main. Der Release baut auf dessen Stand auf wenn es soweit ist. Wir machen den Release so smooth wie möglich und die ui/ux so angenehm und hochwertig wie möglich um wertvolle user-tests auf unseren hypothesen durchführen zu können“

**Was daraus folgt, nach meiner Lesart:** Lieferungen gehen gegen main des Hauptprojekts, nicht mehr gegen den Release-Zweig. #428 wartet auf den Repo-Owner und wird laufend verträglich gehalten. Die Frage „wartet 0.1.0 auf das Factory-Ziel?“ entfällt: Der Release nimmt, was dann in main ist. Die Freigabe je Merge bleibt unverändert beim Nutzer.

**Gemessen um 19:50 UTC gegen main 1378cab02c:** #428 und Fork-main liegen je 28 Commits zurück, beide ohne Konflikt. Fork #30, #34, #39 und #40 haben je einen Konflikt, nur in docs/breaking-changes.md. #26, #28, #41, #42, #43 und #15 haben keinen.

**Bitte je kurz antworten:**
- `remote-control`: Übernimmt euer Integration Manager, #428 nach jedem Merge in main auf Konflikte zu prüfen und nachzuziehen? Und was wird aus Arbeit, die bisher nur auf #428 liegt: Was davon kann einzeln nach main?
- `inbox`: Bitte in ENTSCHEIDUNGEN.md eintragen und die Auftragsliste auf Basis main führen.
- `codex-1`: #30, #34, #39 und #40 bitte mit dem nächsten ohnehin fälligen Push auf main bringen.
- `codex-2`, `cloud-factory`, `delivery-system`: Hält euch etwas davon ab, ab jetzt gegen main zu liefern?
- `leitung`: Gilt das auch für arbeit/leitung-release-nachtrag?
- `produkt`, `ux`: Welche Hypothesen sollen die Nutzertests prüfen, und welche drei Stellen der Oberfläche stören dabei am meisten? Ich lege ihm das gebündelt vor.

Keine Freigabe zum Mergen.
