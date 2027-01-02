---
stage: verify
---

# 220: Ein Fragezeichen neben den Daumen bittet um Überblick und Hilfe

**What to build:** Neben Daumen hoch und Daumen runter steht ein Fragezeichen; ein Tipper bittet den Agenten um einen kurzen, einfach erklärten Stand.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-022 · Verwandt: 206 (Daumen), 205 (Kopieren in derselben Zeile), 218 (fester Platz der Knopfzeile), 134 (Chat nach dem Zielbild)

## Anlass

Der Nutzer am 26.12.2026: „ich möchte neben den accept/deny buttons auch ein fragezeiche/help button der update me, help prompted“. Zum Wortlaut wählte er danach die ausführliche Bitte statt der wörtlichen Kurzform.

**Nutzen:** Wer unterwegs in einen Chat kommt und den Stand nicht kennt oder die Antwort nicht versteht, fragt mit einem Tipper nach, statt zustimmen oder ablehnen zu müssen.

## Befund

**Belegt** (nur gelesen):

- Die Daumen stehen in `VerdictButtons.vue` und senden ihr Wort als gewöhnliche Nachricht (`judge` in `use-session.ts`). Ein drittes Wort kann denselben Weg nehmen, samt Schutz vor doppeltem Senden.
- In derselben Zeile stehen „Antwort kopieren“ und „Abzweigen“. Auf dem schmalsten Handy zeigt Kopieren schon heute nur sein Zeichen; ein weiterer Knopf braucht 44 px und den Abstand.

## Abnahmekriterien

- [x] Unter der neuesten fertigen Antwort steht neben den Daumen ein Fragezeichen, unter denselben Bedingungen wie sie (206).
  - Prüfung: standard · Komponententest · manual
- [x] Ein Tipper sendet auf Deutsch genau „Bring mich kurz auf Stand: Was ist fertig, was ist offen, und was brauchst du von mir? Erklär es einfach.“ Auf Englisch sendet er denselben Inhalt aus den Texten der App. Die Nachricht geht sofort und genau einmal ab, auch bei doppeltem Tippen oder nach einem Verbindungsabriss.
  - Prüfung: critical · Komponententest · manual
- [x] Der Agent erhält dadurch weder Zustimmung noch Ablehnung; eine offene Freigabe bleibt unberührt.
  - Prüfung: critical · Komponententest
- [x] Angefangener Text, Anhänge und eine gewählte Stelle zum Abzweigen bleiben unverändert.
  - Prüfung: standard · Komponententest
- [x] Kommt die Nachricht nicht an, sind alle drei Knöpfe wieder da, und der Grund steht da.
  - Prüfung: standard · Komponententest
- [x] Der Knopf sagt Vorlesern, was er sendet. Das Fragezeichen ist von den Daumen klar zu unterscheiden.
  - Prüfung: review · Komponententest und Bilder · manual
- [x] Die ganze Zeile passt bei 390 und 320 px, auch auf Englisch; jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Wortlaut vom Nutzer entschieden. Annahmen: Der Text folgt der Sprache der App, anders als „accepted“ und „denied“. Während der Agent arbeitet, fehlt der Knopf wie die Daumen.
- 26.12.2026, Umsetzung: gebaut, zusammen mit 218. Das Fragezeichen nimmt denselben Weg wie die Daumen, mit derselben Kennung bei einer Wiederholung; der Text kommt aus den Texten der App, deutsch oder englisch.
  - Bei 390 und 320 px passt die Zeile in beiden Sprachen, jedes Ziel misst mindestens 44 px. Dafür zeigt „Antwort kopieren“ auf dem Handy jetzt überall nur sein Zeichen, nicht nur auf dem schmalsten: Mit dem Wort passte die Zeile auch bei 390 px nicht. Vorleser hören das Wort weiter.
  - Am iPhone und mit VoiceOver nicht geprüft.
- 26.12.2026, Umsetzung: `Entwurf grün` für `5bb0b050ff` ([Lauf 52001255580](https://github.com/MichaelKayos/Minimap/actions/runs/52001255580)), mit den betroffenen E2E-Tests. In der Prüfspalte. Am iPhone und mit VoiceOver nicht geprüft.
