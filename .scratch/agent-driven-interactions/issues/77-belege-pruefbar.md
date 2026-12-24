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

## Comments

**24. Dezember 2026, CI rot auf `d64e5d412`:** [Unit-Tests (Linux, 2/3)](https://github.com/MichaelKayos/Minimap/actions/runs/51561770802/job/159360243652), 2 von 11.856 Tests. `quick-choice.test.ts` erwartete die Version `1.62.0` des Servers, `quick-docs.test.ts` die Fassung 25 der Doku. Beide sind mit diesem Ticket absichtlich auf `1.63.0` und 26 gestiegen; die Erwartungen sind nachgezogen.
