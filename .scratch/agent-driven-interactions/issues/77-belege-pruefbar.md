# 77: Belege an Verbindungen und Belege zum Nachlesen

**What to build:** Auch eine Verbindung kann ihren Beleg nennen, und `check` zeigt die belegte Zeile, damit der Agent sieht, ob sie die Aussage trägt.

**Type:** task

**Status:** needs-triage

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md), Abschnitt „Erprobung“.

## Abnahmekriterien

- [ ] Eine Beziehung nimmt `source` an; Baustein `architecture`, Export und Story zeigen den Beleg.
- [ ] Eine Beziehung ohne Beleg ist im Bild als Annahme erkennbar, ohne dass vorhandene Modelle ungültig werden.
- [ ] `check` nennt die Zahl der geprüften Belege und je Beleg den Text der Zeile; fehlende stehen in einem Feld, dessen Name das sagt.
- [ ] Eine belegte Zeile ohne Buchstaben (etwa `)`) gibt einen Hinweis.
